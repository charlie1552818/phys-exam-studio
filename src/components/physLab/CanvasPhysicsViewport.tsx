import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { FormulaAtlasKind } from '../formulaAtlas/formulaQuantityData';
import type { LabPalette } from './labCatalog';
import {
  SplitOperatorQuantumSolver,
  comptonKinematics,
  evalElectrostatic2D,
  mulberry32,
  wavelengthToHex,
} from './physicsKernels';

interface CanvasPhysicsViewportProps {
  kind: FormulaAtlasKind;
  params: Record<string, number>;
  palette: LabPalette;
}

function drawArrow2D(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2.2,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const hl = Math.min(10, len * 0.45);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export default function CanvasPhysicsViewport({
  kind,
  params,
  palette,
}: CanvasPhysicsViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [resetTick, setResetTick] = useState(0);
  const simTRef = useRef(0);
  const fftSolverRef = useRef<SplitOperatorQuantumSolver | null>(null);
  const slitHitsRef = useRef<Array<{ yNorm: number; xJitter: number }>>([]);
  const simKeyRef = useRef('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const simKey = `${kind}|${resetTick}|${JSON.stringify(params)}`;
    if (simKeyRef.current !== simKey) {
      simKeyRef.current = simKey;
      simTRef.current = 0;
      fftSolverRef.current =
        kind === 'ch16_well_tunnel_osc' && (params.wellMode ?? 0) === 0
          ? new SplitOperatorQuantumSolver(params.eRatio ?? 0.75, 4 + Math.round(params.barWidth ?? 2) * 3)
          : null;

      const hits: Array<{ yNorm: number; xJitter: number }> = [];
      if (kind === 'ch16_wave_uncertainty') {
        const a = params.slitA ?? 1.0;
        const accU = params.accVolt ?? 150;
        const lamNm = 1.2264 / Math.sqrt(Math.max(accU, 25));
        const aOverLam = a / Math.max(lamNm, 0.02);
        const rng = mulberry32(Math.round(a * 1000) + Math.round(accU) * 13 + 17);
        let tries = 0;
        while (hits.length < 280 && tries < 7500) {
          tries++;
          const sinTh = (rng() - 0.5) * 1.4;
          const arg = Math.PI * aOverLam * sinTh;
          const prob = Math.abs(arg) < 1e-4 ? 1 : (Math.sin(arg) / arg) ** 2;
          if (rng() < prob) {
            hits.push({ yNorm: sinTh / 0.7, xJitter: (rng() - 0.5) * 14 });
          }
        }
      }
      slitHitsRef.current = hits;
    }

    const fftSolver = fftSolverRef.current;
    const slitHits = slitHitsRef.current;

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (w: number, h: number, t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);
      ctx.font = '600 12px "PingFang SC", "Libre Franklin", system-ui, sans-serif';

      if (kind === 'ch11_potential_grad') {
        const q2 = params.qRatio ?? -1.0;
        const px = params.probeX ?? 0.0;
        const charges = [
          { x: -0.9, y: 0, q: 1.0 },
          { x: 0.9, y: 0, q: q2 },
        ];
        const toX = (ux: number) => w * 0.5 + ux * (w * 0.22);
        const toY = (uy: number) => h * 0.5 - uy * (h * 0.34);

        // Coarse smooth equipotential contour color map
        const cols = 54;
        const rows = 36;
        const cw = w / cols;
        const ch = h / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const ux = ((c + 0.5) / cols - 0.5) / 0.22;
            const uy = (0.5 - (r + 0.5) / rows) / 0.34;
            const { u } = evalElectrostatic2D(ux, uy, charges);
            const cl = Math.tanh(u * 0.42);
            if (cl > 0) {
              ctx.fillStyle = `rgba(184, 74, 39, ${(cl * 0.22).toFixed(3)})`;
            } else {
              ctx.fillStyle = `rgba(38, 92, 143, ${(-cl * 0.22).toFixed(3)})`;
            }
            ctx.fillRect(c * cw, r * ch, cw + 0.6, ch + 0.6);
          }
        }

        // RK4 traced field lines from every positive charge
        ctx.strokeStyle = palette.c;
        ctx.lineWidth = 1.5;
        const posCharges = charges.filter((c) => c.q > 0);
        for (const src of posCharges) {
          const lineCount = posCharges.length > 1 ? 10 : 12;
          for (let k = 0; k < lineCount; k++) {
            const ang = (k / lineCount) * Math.PI * 2 + 0.12;
            let x = src.x + 0.14 * Math.cos(ang);
            let y = src.y + 0.14 * Math.sin(ang);
            ctx.beginPath();
            ctx.moveTo(toX(x), toY(y));
            for (let step = 0; step < 90; step++) {
              const { ex, ey } = evalElectrostatic2D(x, y, charges);
              const mag = Math.hypot(ex, ey);
              if (mag < 1e-4) break;
              x += (ex / mag) * 0.06;
              y += (ey / mag) * 0.06;
              ctx.lineTo(toX(x), toY(y));
              const hitSink = charges.some((c) => c.q < 0 && Math.hypot(x - c.x, y - c.y) < 0.14);
              if (hitSink || Math.abs(x) > 2.4 || Math.abs(y) > 1.6) break;
            }
            ctx.stroke();
          }
        }

        // Charges & probe vector E = -grad U
        for (const chg of charges) {
          ctx.beginPath();
          ctx.arc(toX(chg.x), toY(chg.y), 11, 0, Math.PI * 2);
          ctx.fillStyle = chg.q >= 0 ? palette.c : palette.b;
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(chg.q >= 0 ? '+' : '−', toX(chg.x), toY(chg.y) + 4);
        }
        ctx.textAlign = 'left';

        const probeY = 0.28;
        const { ex, ey } = evalElectrostatic2D(px, probeY, charges);
        const emag = Math.hypot(ex, ey) || 1;
        const scX = toX(px);
        const scY = toY(probeY);
        ctx.beginPath();
        ctx.arc(scX, scY, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = palette.a;
        ctx.fill();
        drawArrow2D(ctx, scX, scY, scX + (ex / emag) * 44, scY - (ey / emag) * 44, palette.d, 2.8);
        ctx.fillStyle = palette.ink;
        ctx.fillText('热图红高势蓝低势，绿矢量为观测点场强 E = -∇U', 12, 20, w - 24);
      } else if (kind === 'ch15_spacetime_lorentz') {
        const beta = params.beta ?? 0.8;
        const gamma = 1 / Math.sqrt(Math.max(1e-5, 1 - beta * beta));
        // Left half: Minkowski spacetime diagram (x, ct)
        const ox = w * 0.26;
        const oy = h * 0.78;
        const axisLen = Math.min(w * 0.21, h * 0.62);
        drawArrow2D(ctx, ox - 24, oy, ox + axisLen, oy, palette.ink, 1.8);
        drawArrow2D(ctx, ox, oy + 16, ox, oy - axisLen, palette.ink, 1.8);
        ctx.fillStyle = palette.ink;
        ctx.fillText('x', ox + axisLen + 4, oy + 4);
        ctx.fillText('ct', ox - 18, oy - axisLen + 6);

        // Light cone ct = x
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = palette.a;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + axisLen * 0.92, oy - axisLen * 0.92);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = palette.a;
        ctx.fillText(w < 380 ? '光锥' : '光锥 x=ct', ox + axisLen * 0.34, oy - axisLen * 0.92);

        // Tilted ct' and x' axes by angle atan(beta)
        drawArrow2D(ctx, ox, oy, ox + axisLen * 0.9 * beta, oy - axisLen * 0.9, palette.c, 2.2);
        drawArrow2D(ctx, ox, oy, ox + axisLen * 0.9, oy - axisLen * 0.9 * beta, palette.b, 2.2);
        ctx.fillStyle = palette.c;
        ctx.fillText("ct'", ox + axisLen * 0.9 * beta - 18, oy - axisLen * 0.92);
        ctx.fillStyle = palette.b;
        ctx.fillText("x'", ox + axisLen * 0.91, Math.min(oy - 4, oy - axisLen * 0.9 * beta + 14));

        // Right half: animated light clock + contracted spacecraft bar
        const rx = w * 0.55;
        ctx.strokeStyle = palette.grid;
        ctx.beginPath();
        ctx.moveTo(w * 0.51, 16);
        ctx.lineTo(w * 0.51, h - 16);
        ctx.stroke();

        // Proper rod vs contracted rod
        const fullW = w * 0.38;
        const contW = fullW / gamma;
        ctx.fillStyle = palette.b;
        ctx.fillRect(rx, 38, fullW, 14);
        ctx.fillStyle = palette.ink;
        ctx.fillText('静止原长 l₀', rx, 31);

        ctx.fillStyle = palette.c;
        ctx.fillRect(rx, 78, contW, 14);
        ctx.fillStyle = palette.ink;
        ctx.fillText(`收缩 l = ${(1 / gamma).toFixed(2)} l₀`, rx, 71);

        // Animated bouncing photon strictly synchronized with light-clock triangular path
        const topY = 122;
        const botY = h - 32;
        ctx.strokeStyle = palette.ink;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(rx, topY);
        ctx.lineTo(rx + fullW, topY);
        ctx.moveTo(rx, botY);
        ctx.lineTo(rx + fullW, botY);
        ctx.stroke();

        const cyc = (t * 0.65) % 2; // 0..1 goes up, 1..2 goes down
        const fracY = cyc < 1 ? cyc : 2 - cyc;
        const fracX = cyc * 0.5; // 0 -> 0.5 at mirror peak -> 1.0 at bottom return
        const horizSpan = (fullW - 28) * beta;
        const startX = rx + 14 + (fullW - 28 - horizSpan) * 0.5;
        const px = startX + horizSpan * fracX;
        const py = botY - fracY * (botY - topY);
        ctx.strokeStyle = palette.a;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(startX, botY);
        ctx.lineTo(startX + horizSpan * 0.5, topY);
        ctx.lineTo(startX + horizSpan, botY);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = palette.a;
        ctx.fill();
        ctx.fillStyle = palette.muted;
        ctx.fillText(
          w < 380 ? `光钟 γ = ${gamma.toFixed(2)}` : `光钟斜行路程放大 γ = ${gamma.toFixed(2)} 倍`,
          rx,
          h - 10,
        );
      } else if (kind === 'ch15_vel_doppler') {
        const v = params.v1 ?? 0.6;
        const cx = w * 0.5;
        const cy = h * 0.52;
        // Moving emitter emitting spherical wavefronts (strictly subluminal: |emitX - sourceX| = |v|*rad < rad)
        const sourceX = cx + v * 52;
        const nWaves = 7;
        for (let i = 0; i < nWaves; i++) {
          const age = ((t * 0.9 + i / nWaves) % 1) * 1.15;
          const rad = age * Math.min(w, h) * 0.42;
          const emitX = sourceX - v * rad;
          ctx.beginPath();
          ctx.arc(emitX, cy, Math.max(2, rad), 0, Math.PI * 2);
          ctx.strokeStyle = v >= 0 ? palette.b : palette.c;
          ctx.globalAlpha = Math.max(0.15, 1 - age * 0.8);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(cx + v * 52, cy, 7, 0, Math.PI * 2);
        ctx.fillStyle = palette.a;
        ctx.fill();
        drawArrow2D(ctx, cx + v * 52, cy, cx + v * 52 + v * 65, cy, palette.a, 2.6);
        ctx.fillStyle = palette.ink;
        ctx.fillText(v >= 0 ? '右侧波前压缩发生蓝移，左侧拉伸发生红移' : '左侧波前压缩发生蓝移，右侧拉伸发生红移', 14, 22);
      } else if (kind === 'ch15_energy_momentum') {
        const beta = params.beta ?? 0.8;
        const gamma = 1 / Math.sqrt(Math.max(1e-5, 1 - beta * beta));
        const pc = gamma * beta;
        const padL = 56;
        const padB = h - 42;
        const scale = Math.min((w - 140) / 1.8, (h - 86) / Math.max(pc, 1.4));
        const baseX = padL + 1.0 * scale;
        const topY = padB - pc * scale;

        ctx.fillStyle = 'rgba(38, 92, 143, 0.10)';
        ctx.beginPath();
        ctx.moveTo(padL, padB);
        ctx.lineTo(baseX, padB);
        ctx.lineTo(baseX, topY);
        ctx.closePath();
        ctx.fill();

        // Base m0c^2
        ctx.strokeStyle = palette.b;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(padL, padB);
        ctx.lineTo(baseX, padB);
        ctx.stroke();
        // Vertical pc
        ctx.strokeStyle = palette.a;
        ctx.beginPath();
        ctx.moveTo(baseX, padB);
        ctx.lineTo(baseX, topY);
        ctx.stroke();
        // Hypotenuse E
        ctx.strokeStyle = palette.c;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(padL, padB);
        ctx.lineTo(baseX, topY);
        ctx.stroke();

        // Right angle box
        ctx.strokeStyle = palette.ink;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(baseX - 12, padB - 12, 12, 12);

        // Non-overlapping energy-momentum readout panel (top-left) + base label
        ctx.fillStyle = palette.b;
        ctx.fillText('静能 E₀ = m₀c² = 1.00', padL, padB + 22);
        const infoX = 14;
        ctx.fillStyle = palette.c;
        ctx.fillText(`总能 E = ${gamma.toFixed(2)} E₀`, infoX, 22);
        ctx.fillStyle = palette.a;
        ctx.fillText(`动量能 pc = ${pc.toFixed(2)} E₀`, infoX, 40);
        ctx.fillStyle = palette.d;
        ctx.fillText(`动能 Ek = ${(gamma - 1).toFixed(2)} E₀`, infoX, 58);
      } else if (kind === 'ch16_blackbody_photo') {
        const isBlackbody = (params.subTab ?? 0) === 1;
        if (isBlackbody) {
          const tempK = params.tempK ?? 5000;
          const lamPeak = 2.89777e6 / tempK;
          const glowHex = wavelengthToHex(Math.min(740, Math.max(390, lamPeak)));

          // Heated blackbody isothermal cavity on left
          const cavX = 28;
          const cavY = 44;
          const cavW = Math.min(130, w * 0.34);
          const cavH = h - 94;
          ctx.fillStyle = palette.ink;
          ctx.fillRect(cavX, cavY, cavW, cavH);
          const radGrad = ctx.createRadialGradient(
            cavX + cavW * 0.5,
            cavY + cavH * 0.5,
            6,
            cavX + cavW * 0.5,
            cavY + cavH * 0.5,
            cavW * 0.52,
          );
          radGrad.addColorStop(0, '#fff7ed');
          radGrad.addColorStop(0.55, glowHex);
          radGrad.addColorStop(1, 'rgba(28, 27, 24, 0.92)');
          ctx.fillStyle = radGrad;
          ctx.fillRect(cavX + 12, cavY + 12, cavW - 24, cavH - 24);
          // Small pinhole aperture on right wall
          ctx.fillStyle = '#fff7ed';
          ctx.fillRect(cavX + cavW - 12, cavY + cavH * 0.5 - 6, 13, 12);

          // Emitted thermal radiation wavepackets from pinhole
          const beamX0 = cavX + cavW + 4;
          const beamW = Math.max(60, w - beamX0 - 24);
          for (let i = 0; i < 3; i++) {
            const frac = (t * 0.75 + i / 3) % 1;
            const px = beamX0 + frac * (beamW - 28);
            const py = cavY + cavH * 0.5 + (i - 1) * 20;
            ctx.strokeStyle = glowHex;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (let dx = -14; dx <= 14; dx += 2) {
              const wy = Math.sin(dx * (0.35 + (tempK - 2000) / 8000) - t * 10) * 5;
              if (dx === -14) ctx.moveTo(px + dx, py + wy);
              else ctx.lineTo(px + dx, py + wy);
            }
            ctx.stroke();
          }

          // Visible spectrum bar + Wien peak marker at bottom right
          const spY = h - 42;
          const spH = 14;
          const barGrad = ctx.createLinearGradient(beamX0, 0, beamX0 + beamW, 0);
          barGrad.addColorStop(0, '#7C3AED');
          barGrad.addColorStop(0.22, '#2563EB');
          barGrad.addColorStop(0.42, '#16A34A');
          barGrad.addColorStop(0.62, '#EAB308');
          barGrad.addColorStop(0.82, '#DC2626');
          barGrad.addColorStop(1, '#7F1D1D');
          ctx.fillStyle = barGrad;
          ctx.fillRect(beamX0, spY, beamW, spH);
          const peakPos = Math.max(0, Math.min(1, (lamPeak - 300) / 900));
          const mx = beamX0 + peakPos * beamW;
          drawArrow2D(ctx, mx, spY - 18, mx, spY - 2, palette.ink, 2);

          ctx.fillStyle = palette.ink;
          ctx.fillText(`黑体空腔 T = ${tempK} K，峰值波长 λm = ${lamPeak.toFixed(0)} nm`, 14, 22);
          ctx.fillStyle = palette.muted;
          ctx.fillText('升温时峰位蓝移，总辐出度按 T⁴ 增长', 14, h - 10);
        } else {
          const lam = params.lambdaNm ?? 300;
          const w0 = params.workEv ?? 2.3;
          const ePh = 1239.84 / lam;
          const ek = Math.max(0, ePh - w0);
          const phColor = wavelengthToHex(lam);

          // Vacuum tube silhouette
          ctx.strokeStyle = palette.grid;
          ctx.lineWidth = 2;
          ctx.strokeRect(32, 36, w - 64, h - 76);

          // Cathode & Anode plates
          ctx.fillStyle = palette.d;
          ctx.fillRect(46, 54, 16, h - 112);
          ctx.fillStyle = palette.b;
          ctx.fillRect(w - 64, 54, 12, h - 112);

          // Animated colored photon wavepackets hitting cathode
          for (let i = 0; i < 3; i++) {
            const frac = (t * 0.65 + i / 3) % 1;
            const x = 190 - frac * 124;
            const y = 66 + i * 38 + frac * 18;
            ctx.strokeStyle = phColor;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (let dx = -18; dx <= 18; dx += 3) {
              const wy = Math.sin(dx * 0.45 - t * 9) * 5;
              if (dx === -18) ctx.moveTo(x + dx, y + wy);
              else ctx.lineTo(x + dx, y + wy);
            }
            ctx.stroke();
          }

          // Photoelectrons ejected if ek > 0
          if (ek > 0) {
            const speed = 0.4 + Math.min(1.2, ek * 0.3);
            for (let i = 0; i < 6; i++) {
              const frac = (t * speed + i / 6) % 1;
              const ex = 66 + frac * (w - 138);
              const ey = 72 + ((i * 29) % Math.max(40, h - 140));
              ctx.beginPath();
              ctx.arc(ex, ey, 5, 0, Math.PI * 2);
              ctx.fillStyle = palette.c;
              ctx.fill();
            }
          }
          ctx.fillStyle = palette.ink;
          ctx.fillText(`入射光 λ = ${lam} nm，光子能量 ${ePh.toFixed(2)} eV`, 24, 22);
          ctx.fillStyle = ek > 0 ? palette.c : palette.muted;
          ctx.fillText(
            ek > 0 ? `光电子最大初动能 Ek,max = ${ek.toFixed(2)} eV` : '低于红限频率，无光电子逸出',
            24,
            h - 14,
          );
        }
      } else if (kind === 'ch16_compton') {
        const phi = params.phiDeg ?? 90;
        const lam0 = params.lambda0 ?? 50;
        const k = comptonKinematics(phi, lam0);
        const cx = w * 0.44;
        const cy = h * 0.52;

        // Horizontal reference axis
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = palette.grid;
        ctx.beginPath();
        ctx.moveTo(20, cy);
        ctx.lineTo(w - 20, cy);
        ctx.stroke();
        ctx.restore();

        // Animated collision phase: 0..0.45 incoming, 0.45..1 outgoing
        const phase = (t * 0.55) % 1;
        // Stationary electron target
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fillStyle = palette.b;
        ctx.fill();

        // Scattered photon trajectory & recoil electron trajectory
        const phiRad = (phi * Math.PI) / 180;
        const thRad = (k.thetaDeg * Math.PI) / 180;
        const rayLen = Math.min(w * 0.42, h * 0.42);
        const sx = cx + rayLen * Math.cos(phiRad);
        const sy = cy - rayLen * Math.sin(phiRad);
        const ex = cx + rayLen * 0.85 * Math.cos(thRad);
        const ey = cy + rayLen * 0.85 * Math.sin(thRad);

        drawArrow2D(ctx, 26, cy, cx - 12, cy, palette.a, 2.4);
        drawArrow2D(ctx, cx, cy, sx, sy, palette.c, 2.5);
        drawArrow2D(ctx, cx, cy, ex, ey, palette.d, 2.4);

        // Moving animated wavepacket dot
        if (phase < 0.45) {
          const f = phase / 0.45;
          ctx.beginPath();
          ctx.arc(26 + f * (cx - 38), cy, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = palette.a;
          ctx.fill();
        } else {
          const f = (phase - 0.45) / 0.55;
          ctx.beginPath();
          ctx.arc(cx + f * (sx - cx), cy + f * (sy - cy), 5.5, 0, Math.PI * 2);
          ctx.fillStyle = palette.c;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx + f * (ex - cx), cy + f * (ey - cy), 5.5, 0, Math.PI * 2);
          ctx.fillStyle = palette.d;
          ctx.fill();
        }

        ctx.fillStyle = palette.a;
        ctx.fillText(`入射 λ₀ = ${lam0} pm`, 16, cy - 16);
        ctx.fillStyle = palette.c;
        const scLblY = phi >= 155 ? Math.max(22, cy - 42) : Math.max(22, sy - 10);
        const scLblX = Math.min(w - 150, Math.max(16, sx - 28));
        ctx.fillText(`散射 φ=${phi}°, λ=${k.lambdaPm.toFixed(1)}pm`, scLblX, scLblY);
        ctx.fillStyle = palette.d;
        ctx.fillText(`反冲电子 θ=${k.thetaDeg.toFixed(1)}°`, Math.min(w - 125, Math.max(16, ex - 20)), Math.min(h - 12, ey + 18));
      } else if (kind === 'ch16_bohr_hydrogen') {
        const nH = Math.max(2, Math.round(params.nHigh ?? 4));
        const nL = Math.min(nH - 1, Math.max(1, Math.round(params.nLow ?? 2)));
        const dE = -13.6 / (nH * nH) - -13.6 / (nL * nL);
        const lamNm = 1239.84 / Math.max(dE, 1e-6);
        const phHex = wavelengthToHex(lamNm);
        const cx = w * 0.46;
        const cy = h * 0.54;
        const maxR = Math.min(w, h) * 0.40;

        // Concentric quantized orbits n = 1 .. 6
        for (let n = 1; n <= 6; n++) {
          const r = maxR * (0.14 + 0.86 * (n / 6) ** 1.4);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle = n === nH ? palette.a : n === nL ? palette.c : palette.grid;
          ctx.lineWidth = n === nH || n === nL ? 2.4 : 1.2;
          ctx.stroke();
        }
        // Nucleus
        ctx.beginPath();
        ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = palette.c;
        ctx.fill();

        // Orbiting electron jumping between nH and nL + radiating spectral photon
        const rH = maxR * (0.14 + 0.86 * (Math.min(6, nH) / 6) ** 1.4);
        const rL = maxR * (0.14 + 0.86 * (Math.min(6, nL) / 6) ** 1.4);
        const cyc = (t * 0.45) % 1;
        const rCur = cyc < 0.5 ? rH : rL;
        const ang = t * 2.2;
        ctx.beginPath();
        ctx.arc(cx + rCur * Math.cos(ang), cy + rCur * Math.sin(ang), 6, 0, Math.PI * 2);
        ctx.fillStyle = palette.b;
        ctx.fill();

        // Radiating photon wave
        if (cyc >= 0.5) {
          const f = (cyc - 0.5) * 2;
          const px = cx + rL + f * (w * 0.42);
          ctx.strokeStyle = phHex;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          for (let dx = -16; dx <= 16; dx += 2) {
            const wy = Math.sin(dx * 0.5 - t * 12) * 5;
            if (dx === -16) ctx.moveTo(px + dx, cy + wy);
            else ctx.lineTo(px + dx, cy + wy);
          }
          ctx.stroke();
        }
        ctx.fillStyle = palette.ink;
        ctx.fillText(`n=${nH} 跃迁至 k=${nL}，λ = ${lamNm.toFixed(1)} nm`, 14, 22);
      } else if (kind === 'ch16_wave_uncertainty') {
        const a = params.slitA ?? 1.0;
        const accU = params.accVolt ?? 150;
        const lamNm = 1.2264 / Math.sqrt(Math.max(accU, 25));
        const slitX = w * 0.30;
        const screenX = w * 0.82;
        const halfGap = Math.max(8, a * 18);

        // Animated incoming de Broglie plane waves spaced proportionally to lambda(U)
        const waveStep = Math.max(10, Math.min(30, lamNm * 180));
        ctx.strokeStyle = palette.a;
        ctx.lineWidth = 1.8;
        const numWaves = Math.ceil((slitX - 18) / waveStep);
        for (let i = 0; i < numWaves; i++) {
          const wx = ((i * waveStep + t * 38) % (slitX - 18)) + 10;
          ctx.beginPath();
          ctx.moveTo(wx, 34);
          ctx.lineTo(wx, h - 26);
          ctx.stroke();
        }

        // Slit barrier
        ctx.fillStyle = palette.ink;
        ctx.fillRect(slitX - 5, 16, 10, h * 0.5 - halfGap - 16);
        ctx.fillRect(slitX - 5, h * 0.5 + halfGap, 10, h - 16 - (h * 0.5 + halfGap));

        // Diffraction first-minimum spread rays matched to simulated electron hits (0.42 * (lam / a) / 0.7 = 0.6 * lam/a)
        const spread = Math.min(h * 0.44, (lamNm / Math.max(a, 0.35)) * h * 0.6);
        ctx.strokeStyle = palette.c;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(slitX + 5, h * 0.5);
        ctx.lineTo(screenX, h * 0.5 - spread);
        ctx.moveTo(slitX + 5, h * 0.5);
        ctx.lineTo(screenX, h * 0.5 + spread);
        ctx.stroke();
        ctx.setLineDash([]);

        // Detector screen + accumulating electron hits
        ctx.strokeStyle = palette.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(screenX, 18);
        ctx.lineTo(screenX, h - 18);
        ctx.stroke();

        const visibleHits = Math.min(slitHits.length, Math.floor(40 + ((t * 55) % Math.max(1, slitHits.length - 40))));
        ctx.fillStyle = palette.b;
        for (let i = 0; i < visibleHits; i++) {
          const hit = slitHits[i];
          const hy = h * 0.5 + hit.yNorm * (h * 0.42);
          ctx.fillRect(screenX + 6 + hit.xJitter * 0.5, hy, 3, 3);
        }

        ctx.fillStyle = palette.ink;
        ctx.fillText(`Δx = ${a.toFixed(1)} nm，U = ${accU} V (λ=${lamNm.toFixed(3)} nm)`, 12, 20, w - 24);
      } else if (kind === 'ch16_well_tunnel_osc') {
        const isWell = (params.wellMode ?? 0) === 1;
        if (isWell) {
          const n = Math.max(1, Math.min(5, Math.round(params.barWidth ?? 2)));
          const x0 = 46;
          const x1 = w - 46;
          const base = h - 38;
          ctx.strokeStyle = palette.ink;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(x0, 26);
          ctx.lineTo(x0, base);
          ctx.lineTo(x1, base);
          ctx.lineTo(x1, 26);
          ctx.stroke();

          // Shaded probability density |psi|^2
          ctx.fillStyle = 'rgba(184, 74, 39, 0.18)';
          ctx.beginPath();
          ctx.moveTo(x0, base);
          for (let i = 0; i <= 140; i++) {
            const u = i / 140;
            const val = 2 * Math.sin(n * Math.PI * u) ** 2;
            ctx.lineTo(x0 + u * (x1 - x0), base - val * (h * 0.34));
          }
          ctx.lineTo(x1, base);
          ctx.closePath();
          ctx.fill();

          // Oscillating real part of stationary wave Re(psi(x) e^{-iEt})
          const cosT = Math.cos(t * 2.8);
          ctx.strokeStyle = palette.b;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let i = 0; i <= 140; i++) {
            const u = i / 140;
            const y = base - h * 0.34 - Math.sin(n * Math.PI * u) * cosT * (h * 0.25);
            if (i === 0) ctx.moveTo(x0 + u * (x1 - x0), y);
            else ctx.lineTo(x0 + u * (x1 - x0), y);
          }
          ctx.stroke();
          ctx.fillStyle = palette.ink;
          ctx.fillText(`一维无限深势阱 n = ${n} 定态驻波与概率密度 |ψ|²`, 14, 20, w - 28);
        } else if (fftSolver) {
          if (!pausedRef.current) {
            fftSolver.step(2);
            if (fftSolver.elapsedSteps > 320) {
              fftSolver.reset(params.eRatio ?? 0.75, 4 + Math.round(params.barWidth ?? 2) * 3);
            }
          }
          const n = fftSolver.n;
          const base = h - 30;
          const bx0 = (fftSolver.barStartIdx / n) * w;
          const bx1 = (fftSolver.barEndIdx / n) * w;
          const barH = Math.min(h * 0.68, (h * 0.42) / Math.max(params.eRatio ?? 0.75, 0.35));

          // Potential barrier rectangle
          ctx.fillStyle = 'rgba(46, 111, 64, 0.20)';
          ctx.fillRect(bx0, base - barH, bx1 - bx0, barH);
          ctx.strokeStyle = palette.d;
          ctx.lineWidth = 2;
          ctx.strokeRect(bx0, base - barH, bx1 - bx0, barH);

          // Probability density |psi(x,t)|^2 filled curve
          ctx.fillStyle = 'rgba(184, 74, 39, 0.25)';
          ctx.strokeStyle = palette.c;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, base);
          for (let i = 0; i < n; i++) {
            const prob = fftSolver.re[i] * fftSolver.re[i] + fftSolver.im[i] * fftSolver.im[i];
            const px = (i / (n - 1)) * w;
            const py = base - Math.min(h * 0.78, prob * h * 4.2);
            ctx.lineTo(px, py);
          }
          ctx.lineTo(w, base);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Real part oscillation overlay Re(psi)
          ctx.strokeStyle = palette.b;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let i = 0; i < n; i++) {
            const px = (i / (n - 1)) * w;
            const py = base - h * 0.22 - fftSolver.re[i] * h * 0.55;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          ctx.fillStyle = palette.ink;
          ctx.fillText(
            `FFT 量子隧穿，右侧透射概率 ${(fftSolver.transmittedProb() * 100).toFixed(1)}%`,
            12,
            20,
            w - 24,
          );
        }
      } else if (kind === 'ch17_laser') {
        const pump = params.pump ?? 1.4;
        const n2 = Math.min(0.92, Math.max(0.08, 0.10 + 0.40 * pump));
        const inverted = pump > 1.0;
        // Cavity mirrors M1 (left) & M2 (right)
        const x1 = 44;
        const x2 = w - 82;
        ctx.fillStyle = palette.ink;
        ctx.fillRect(x1 - 8, 42, 8, h - 84);
        ctx.fillStyle = palette.d;
        ctx.fillRect(x2, 42, 6, h - 84);

        // Gain medium box
        ctx.fillStyle = inverted ? 'rgba(184, 74, 39, 0.14)' : 'rgba(38, 92, 143, 0.10)';
        ctx.fillRect(x1 + 14, 58, x2 - x1 - 28, h - 116);
        ctx.strokeStyle = inverted ? palette.c : palette.b;
        ctx.strokeRect(x1 + 14, 58, x2 - x1 - 28, h - 116);

        // Coherent photon pulses bouncing inside cavity & exiting right beam
        const count = inverted ? 12 : 3;
        for (let i = 0; i < count; i++) {
          const f = (t * 1.4 + i / count) % 1;
          const dir = i % 2 === 0 ? 1 : -1;
          const px = dir > 0 ? x1 + 12 + f * (x2 - x1 - 20) : x2 - 12 - f * (x2 - x1 - 20);
          const py = 74 + ((i * 23) % Math.max(30, h - 150));
          ctx.beginPath();
          ctx.arc(px, py, inverted ? 4.5 : 3.5, 0, Math.PI * 2);
          ctx.fillStyle = inverted ? palette.c : palette.muted;
          ctx.fill();
        }
        if (inverted) {
          ctx.fillStyle = palette.c;
          ctx.fillRect(x2 + 6, h * 0.5 - 4, w - x2 - 12, 8);
          ctx.fillText('相干激光输出', x2 - 20, h * 0.5 - 14);
        }
        ctx.fillStyle = palette.ink;
        ctx.fillText(
          inverted ? `粒子数反转已达标 (N₂=${(n2 * 100).toFixed(0)}%)，谐振腔受激放大中` : '泵浦尚未达到反转阈值，腔内无激光起振',
          14,
          22,
          w - 28,
        );
      } else if (kind === 'ch17_band') {
        const eg = params.egEv ?? 1.1;
        const tempK = params.tempK ?? 300;
        const st = params.semiType ?? 1;
        const gapPx = Math.min(h * 0.44, 24 + eg * 24);
        const midY = h * 0.52;
        const condBot = midY - gapPx * 0.5;
        const valTop = midY + gapPx * 0.5;

        // Conduction band & Valence band
        ctx.fillStyle = 'rgba(184, 74, 39, 0.14)';
        ctx.fillRect(36, 30, w - 72, Math.max(24, condBot - 30));
        ctx.strokeStyle = palette.c;
        ctx.strokeRect(36, 30, w - 72, Math.max(24, condBot - 30));

        ctx.fillStyle = 'rgba(38, 92, 143, 0.18)';
        ctx.fillRect(36, valTop, w - 72, Math.max(28, h - 28 - valTop));
        ctx.strokeStyle = palette.b;
        ctx.strokeRect(36, valTop, w - 72, Math.max(28, h - 28 - valTop));

        // Impurity level dashed line
        if (st === 1) {
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = palette.d;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(48, condBot + 14);
          ctx.lineTo(w - 48, condBot + 14);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = palette.d;
          ctx.fillText('施主能级 Ed (N型)', 52, condBot + 28);
        } else if (st === 2) {
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = palette.d;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(48, valTop - 14);
          ctx.lineTo(w - 48, valTop - 14);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = palette.d;
          ctx.fillText('受主能级 Ea (P型)', 52, valTop - 20);
        }

        // Animated drifting electrons (right) & holes (left) scaled by temperature T
        const thermalBoost = Math.round(((tempK - 150) / 400) * 5);
        const driftScale = 0.65 + ((tempK - 150) / 400) * 0.7;
        const eCount = Math.min(12, (st === 1 ? 6 : st === 0 ? 2 : 1) + thermalBoost);
        const hCount = Math.min(12, (st === 2 ? 6 : st === 0 ? 2 : 1) + thermalBoost);
        for (let i = 0; i < eCount; i++) {
          const ex = 48 + (((t * 42 * driftScale + i * 43) % (w - 96)));
          ctx.beginPath();
          ctx.arc(ex, Math.max(40, condBot - 14), 5, 0, Math.PI * 2);
          ctx.fillStyle = palette.c;
          ctx.fill();
        }
        for (let i = 0; i < hCount; i++) {
          const hx = w - 48 - (((t * 36 * driftScale + i * 47) % (w - 96)));
          ctx.beginPath();
          ctx.arc(hx, Math.min(h - 38, valTop + 16), 5, 0, Math.PI * 2);
          ctx.strokeStyle = palette.b;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }

        ctx.fillStyle = palette.ink;
        ctx.fillText(`Eg = ${eg.toFixed(1)} eV，T = ${tempK} K · 电子右漂 / 空穴左漂`, 14, 20, w - 28);
      }
    };

    const renderOnce = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(260, Math.floor(rect.width));
      const cssH = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame(cssW, cssH, simTRef.current);
    };

    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      simTRef.current += dt;
      renderOnce();
      if (!pausedRef.current) {
        rafId = window.requestAnimationFrame(renderLoop);
      } else {
        rafId = 0;
      }
    };

    renderOnce();
    if (!paused) {
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(renderLoop);
    }

    const ro = new ResizeObserver(() => {
      renderOnce();
    });
    ro.observe(canvas);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [kind, params, palette, resetTick, paused]);

  return (
    <div className="physlab-viewport" aria-label={`高分辨率实时数值仿真画布：${kind}`}>
      <canvas ref={canvasRef} className="physlab-2d-canvas" />
      <div className="physlab-viewport__hud">
        <span className="physlab-viewport__hint">
          {kind === 'ch16_well_tunnel_osc'
            ? (params.wellMode ?? 0) === 1
              ? '一维无限深势阱定态驻波解析演示'
              : '基-2 快速傅里叶分裂算符实时演化'
            : '双倍分辨率实时物理仿真'}
        </span>
        <div className="physlab-viewport__btns">
          <button
            type="button"
            className="physlab-hud-btn"
            aria-label={paused ? '继续演化' : '暂停演化'}
            onClick={() => setPaused((v) => !v)}
          >
            {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="physlab-hud-btn"
            aria-label="重新演化"
            onClick={() => setResetTick((n) => n + 1)}
          >
            <RotateCcw size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
