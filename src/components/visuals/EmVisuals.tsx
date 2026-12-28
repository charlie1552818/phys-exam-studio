import { useState } from 'react';
import type { QuestionVisualSpec } from '../../utils/questionVisualMatcher';

const FONT = 'var(--font-sans)';
const MATH = '"KaTeX_Math", "Times New Roman", serif';

function polyPoints(xs: number[], ys: number[]): string {
  return xs.map((x, i) => `${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
}

function ArrowTip({
  x,
  y,
  ux,
  uy,
  fill,
  size = 7,
}: {
  x: number;
  y: number;
  ux: number;
  uy: number;
  fill: string;
  size?: number;
}) {
  const len = Math.hypot(ux, uy) || 1;
  const nx = ux / len;
  const ny = uy / len;
  const px = -ny;
  const py = nx;
  const bx = x - nx * size;
  const by = y - ny * size;
  const hw = size * 0.46;
  const pts = `${x.toFixed(1)},${y.toFixed(1)} ${(bx + px * hw).toFixed(1)},${(by + py * hw).toFixed(1)} ${(bx - px * hw).toFixed(1)},${(by - py * hw).toFixed(1)}`;
  return <polygon points={pts} fill={fill} />;
}

function ArrowLine({
  x1,
  y1,
  x2,
  y2,
  stroke,
  strokeWidth = 2,
  dash,
  headSize = 7,
  opacity,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  strokeWidth?: number;
  dash?: string;
  headSize?: number;
  opacity?: number;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1.5) return null;
  const ux = dx / len;
  const uy = dy / len;
  const hs = Math.min(headSize, len * 0.65);
  const bx = x2 - ux * hs;
  const by = y2 - uy * hs;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} />
      <ArrowTip x={x2} y={y2} ux={ux} uy={uy} fill={stroke} size={hs} />
    </g>
  );
}

export function renderEmVisual(spec: QuestionVisualSpec) {
  switch (spec.kind) {
    case 'ch11_coulomb_superpos':
      return <Ch11CoulombVisual spec={spec} />;
    case 'ch11_gauss_radial':
      return <Ch11GaussVisual spec={spec} />;
    case 'ch11_cavity_flux':
      return <Ch11CavityFluxVisual spec={spec} />;
    case 'ch11_potential_grad':
      return <Ch11PotentialGradVisual spec={spec} />;
    case 'ch12_conductor_shield':
      return <Ch12ConductorVisual spec={spec} />;
    case 'ch12_dielectric_cap':
      return <Ch12DielectricCapVisual spec={spec} />;
    case 'ch13_biotsavart_arc':
      return <Ch13BiotSavartVisual spec={spec} />;
    case 'ch13_ampere_loop':
      return <Ch13AmpereLoopVisual spec={spec} />;
    case 'ch13_lorentz_orbit':
      return <Ch13LorentzVisual />;
    case 'ch13_hall_effect':
      return <Ch13HallVisual spec={spec} />;
    case 'ch13_ampere_force_media':
      return <Ch13ForceMediaVisual spec={spec} />;
    case 'ch14_motional_rail':
      return <Ch14MotionalVisual spec={spec} />;
    case 'ch14_vortex_efield':
      return <Ch14VortexVisual />;
    case 'ch14_inductance_rl':
      return <Ch14InductanceVisual spec={spec} />;
    case 'ch14_maxwell_wave':
      return <Ch14MaxwellWaveVisual spec={spec} />;
    default:
      return null;
  }
}

/* ==================== Ch11-1: Coulomb & Axial Superposition ==================== */
function Ch11CoulombVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'ring' | 'disk' | 'dipole' | 'rod'>(
    (spec.subMode as 'ring' | 'disk' | 'dipole' | 'rod') || 'ring',
  );
  const [xr, setXr] = useState<number>(0.75);

  const uStart = mode === 'dipole' ? 0.75 : mode === 'rod' ? 0.35 : 0;
  const effXr = Math.max(uStart, xr);
  const isRadial = mode === 'dipole' || mode === 'rod';

  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= 80; i++) {
    const u = uStart + (i / 80) * (3.0 - uStart);
    const x = 36 + (u / 3.0) * 268;
    let val = 0;
    if (mode === 'ring') {
      val = (u / Math.pow(1 + u * u, 1.5)) * 2.6;
    } else if (mode === 'disk') {
      val = 1 - u / Math.sqrt(1 + u * u);
    } else if (mode === 'dipole') {
      val = 0.421875 / Math.pow(u, 3);
    } else {
      val = 0.35 / u;
    }
    xs.push(x);
    ys.push(150 - Math.min(1.05, val) * 112);
  }
  const curX = 36 + (effXr / 3.0) * 268;
  const peakX = 36 + (0.707 / 3.0) * 268;
  const pRingX = 86 + effXr * 62;
  const pDipoleX = Math.min(286, 206 + (effXr - 0.75) * 38);
  const pRodX = Math.min(284, 96 + effXr * 62);

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg" role="group" aria-label="选择带电体模型">
          {(['ring', 'disk', 'dipole', 'rod'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={mode === m ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'}
              onClick={() => setMode(m)}
            >
              {m === 'ring' ? '带电圆环' : m === 'disk' ? '带电圆盘' : m === 'dipole' ? '电偶极子' : '长直带电线'}
            </button>
          ))}
        </div>
        <label className="qvis-slider">
          <span>
            {isRadial ? `观察距离 r/r₀ = ${effXr.toFixed(2)}` : `观察位置 x/R = ${effXr.toFixed(2)}`}
          </span>
          <input
            type="range"
            min={isRadial ? uStart : 0.1}
            max={2.9}
            step={0.05}
            value={effXr}
            onChange={(e) => setXr(parseFloat(e.target.value))}
          />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="带电体场强叠加示意图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="20" y1="90" x2="300" y2="90" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
          {mode === 'ring' && (
            <>
              <ellipse cx="86" cy="90" rx="18" ry="52" fill="none" stroke="var(--vis-crimson)" strokeWidth="3" />
              <circle cx="86" cy="38" r="4" fill="var(--vis-crimson)" />
              <circle cx="86" cy="142" r="4" fill="var(--vis-crimson)" />
              <line x1="86" y1="38" x2={pRingX} y2="90" stroke="var(--vis-muted)" strokeWidth="1.1" strokeDasharray="3 3" />
              <line x1="86" y1="142" x2={pRingX} y2="90" stroke="var(--vis-muted)" strokeWidth="1.1" strokeDasharray="3 3" />
              <circle cx={pRingX} cy="90" r="4.2" fill="var(--vis-blue)" />
              <ArrowLine x1={pRingX} y1={90} x2={Math.min(300, pRingX + 48)} y2={90} stroke="var(--vis-blue)" strokeWidth={2.5} headSize={8} />
              <text x="58" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)">均匀带电圆环 +q</text>
              <text x="160" y="164" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">径向分量两两抵消，仅保留轴向分量</text>
            </>
          )}
          {mode === 'disk' && (
            <>
              <ellipse cx="86" cy="90" rx="18" ry="52" fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2.4" />
              <ellipse cx="86" cy="90" rx="10" ry="30" fill="none" stroke="var(--vis-crimson)" strokeWidth="1.2" strokeDasharray="3 2" />
              <circle cx={pRingX} cy="90" r="4.2" fill="var(--vis-blue)" />
              <ArrowLine x1={pRingX} y1={90} x2={Math.min(300, pRingX + 52)} y2={90} stroke="var(--vis-blue)" strokeWidth={2.5} headSize={8} />
              <text x="52" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)">面密度 +σ 圆盘</text>
              <text x="160" y="164" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">当 x 趋近 0 时退化为无限大平面 σ/(2ε₀)</text>
            </>
          )}
          {mode === 'dipole' && (
            <>
              <circle cx="106" cy="90" r="11" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2" />
              <text x="99" y="94" fontSize="12" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">-q</text>
              <circle cx="176" cy="90" r="11" fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2" />
              <text x="168" y="94" fontSize="12" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">+q</text>
              <ArrowLine x1={120} y1={90} x2={162} y2={90} stroke="var(--vis-amber)" strokeWidth={2.5} headSize={8} />
              <text x="136" y="81" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-amber)">p</text>
              <ArrowLine x1={144} y1={36} x2={106} y2={36} stroke="var(--vis-green)" strokeWidth={2.2} headSize={7} />
              <text x="150" y="40" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">中垂线反 p</text>
              <circle cx={pDipoleX} cy="90" r="4" fill="var(--vis-crimson)" />
              <ArrowLine x1={pDipoleX} y1={90} x2={Math.min(308, pDipoleX + 34)} y2={90} stroke="var(--vis-crimson)" strokeWidth={2.2} headSize={7} />
              <text x="206" y="74" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">延长线 2 倍同 p</text>
              <text x="160" y="164" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">远场按 1/r³ 衰减，延长线场强为中垂线 2 倍</text>
            </>
          )}
          {mode === 'rod' && (
            <>
              <line x1="88" y1="26" x2="88" y2="152" stroke="var(--vis-crimson)" strokeWidth="4" />
              <text x="64" y="22" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)">线密度 +λ</text>
              {[52, 90, 128].map((yy) => (
                <ArrowLine key={yy} x1={94} y1={yy} x2={224} y2={yy} stroke="var(--vis-blue)" strokeWidth={1.6} headSize={7} />
              ))}
              <circle cx={pRodX} cy="90" r="4.5" fill="var(--vis-crimson)" />
              <text x={Math.min(286, pRodX - 4)} y="80" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-crimson)">P</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">场强垂直线轴向外，E = λ/(2πε₀r)</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="场强随距离变化曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="306" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          {mode === 'ring' && (
            <>
              <line x1={peakX} y1="28" x2={peakX} y2="150" stroke="var(--vis-amber)" strokeWidth="1" strokeDasharray="3 3" />
              <text x={peakX - 18} y="166" fontSize="10" fontFamily={FONT} fill="var(--vis-amber)">R/√2 极大</text>
            </>
          )}
          {isRadial && (
            <line
              x1={36 + (uStart / 3.0) * 268}
              y1="28"
              x2={36 + (uStart / 3.0) * 268}
              y2="150"
              stroke="var(--vis-muted)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}
          <line x1={curX} y1="26" x2={curX} y2="150" stroke="var(--vis-crimson)" strokeWidth="1.2" strokeDasharray="3 2" />
          <polyline points={polyPoints(xs, ys)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
          <text x="302" y="28" textAnchor="end" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">
            {mode === 'ring' ? '圆环轴线 E(x) 递增后递减' : mode === 'disk' ? '圆盘轴线 E(x) 单调下降' : mode === 'dipole' ? '偶极子远场 E ∝ 1/r³' : '直导线 E ∝ 1/r'}
          </text>
          <text x="302" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">
            {isRadial ? 'r/r₀' : 'x/R'}
          </text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch11-2: Gauss Law Radial E(r) & U(r) ==================== */
function Ch11GaussVisual({ spec }: { spec: QuestionVisualSpec }) {
  const initMode =
    spec.subMode === 'shell' ||
    spec.subMode === 'nonuniform' ||
    spec.subMode === 'cylinder' ||
    spec.subMode === 'plane'
      ? spec.subMode
      : 'solid';
  const [mode, setMode] = useState<'solid' | 'shell' | 'nonuniform' | 'cylinder' | 'plane'>(initMode);
  const [rr, setRr] = useState<number>(1.0);

  const xs: number[] = [];
  const yE: number[] = [];
  const yU: number[] = [];
  const shellOutX: number[] = [];
  const shellOutY: number[] = [];
  for (let i = 1; i <= 90; i++) {
    const r = (i / 90) * 2.8;
    const x = 36 + (r / 2.8) * 268;
    let eVal = 0;
    let uVal = 0;
    if (mode === 'shell') {
      eVal = r < 1 ? 0 : 1 / (r * r);
      uVal = r < 1 ? 1.0 : 1 / r;
    } else if (mode === 'solid') {
      eVal = r < 1 ? r : 1 / (r * r);
      uVal = r < 1 ? 1.5 - 0.5 * r * r : 1 / r;
    } else if (mode === 'nonuniform') {
      eVal = r < 1 ? r * r : 1 / (r * r);
      uVal = r < 1 ? 4 / 3 - (1 / 3) * r * r * r : 1 / r;
    } else if (mode === 'cylinder') {
      eVal = r < 1 ? r : 1 / r;
      uVal = r < 1 ? 1.125 - 0.275 * r * r : Math.max(0.05, 0.85 - 0.55 * Math.log(r));
    } else {
      eVal = 0.85;
      uVal = Math.max(0.1, 1.45 - 0.45 * r);
    }
    xs.push(x);
    yE.push(152 - Math.min(1.5, eVal) * 76);
    yU.push(152 - Math.min(1.6, uVal) * 70);
    if (mode === 'shell' && r >= 1) {
      shellOutX.push(x);
      shellOutY.push(152 - Math.min(1.5, eVal) * 76);
    }
  }
  const rx = 36 + (rr / 2.8) * 268;
  const rLine = 36 + (1 / 2.8) * 268;
  if (mode === 'shell') {
    shellOutX.unshift(rLine);
    shellOutY.unshift(152 - 76);
  }
  const eAt =
    mode === 'plane'
      ? 1.0
      : mode === 'shell'
        ? rr < 1 ? 0 : 1 / (rr * rr)
        : mode === 'solid'
          ? rr < 1 ? rr : 1 / (rr * rr)
          : mode === 'nonuniform'
            ? rr < 1 ? rr * rr : 1 / (rr * rr)
            : rr < 1 ? rr : 1 / rr;

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg" role="group" aria-label="选择高斯对称模型">
          {([
            ['solid', '均匀实心球'],
            ['shell', '均匀球面'],
            ['nonuniform', '非均匀球 ρ=Ar'],
            ['cylinder', '无限长圆柱'],
            ['plane', '无限大平面'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={mode === id ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="qvis-slider">
          <span>
            {mode === 'plane'
              ? `高斯柱半长 |x|/d = ${rr.toFixed(2)}，两侧匀强 E = σ/(2ε₀)`
              : `高斯面半径 r/R = ${rr.toFixed(2)}，E/E(R) = ${eAt.toFixed(2)}`}
          </span>
          <input type="range" min={0.15} max={2.6} step={0.05} value={rr} onChange={(e) => setRr(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="同心高斯面剖面图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'plane' ? (
            <>
              <rect x="155" y="24" width="10" height="126" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2" />
              {[42, 72, 102, 132].map((yy) => (
                <g key={yy}>
                  <ArrowLine x1={168} y1={yy} x2={278} y2={yy} stroke="var(--vis-blue)" strokeWidth={1.6} headSize={6.5} opacity={0.7} />
                  <ArrowLine x1={152} y1={yy} x2={42} y2={yy} stroke="var(--vis-blue)" strokeWidth={1.6} headSize={6.5} opacity={0.7} />
                </g>
              ))}
              {(() => {
                const halfW = Math.min(106, Math.max(20, rr * 38));
                return (
                  <rect
                    x={160 - halfW}
                    y="62"
                    width={halfW * 2}
                    height="50"
                    fill="none"
                    stroke="var(--vis-crimson)"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                  />
                );
              })()}
              <text x="160" y="18" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">无限大均匀带电平面 +σ</text>
              <text x="16" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">红虚线：柱形高斯面</text>
              <text x="160" y="168" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">两底面通量 2ES = σS/ε₀，故 E = σ/(2ε₀) 与距离无关</text>
            </>
          ) : (
            <>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const rStart = mode === 'shell' ? 44 : 14;
                const rEnd = 74;
                return (
                  <ArrowLine
                    key={deg}
                    x1={160 + Math.cos(rad) * rStart}
                    y1={88 + Math.sin(rad) * rStart}
                    x2={160 + Math.cos(rad) * rEnd}
                    y2={88 + Math.sin(rad) * rEnd}
                    stroke="var(--vis-blue)"
                    strokeWidth={1.2}
                    headSize={5.5}
                    opacity={0.55}
                  />
                );
              })}
              <circle
                cx="160"
                cy="88"
                r="42"
                fill={mode === 'shell' ? 'none' : 'var(--vis-blue-soft)'}
                stroke="var(--vis-blue)"
                strokeWidth={mode === 'shell' ? '3' : '2'}
              />
              <circle
                cx="160"
                cy="88"
                r={Math.min(76, Math.max(8, rr * 42))}
                fill="none"
                stroke="var(--vis-crimson)"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
              <circle cx="160" cy="88" r="2.8" fill="var(--vis-ink)" />
              <line x1="160" y1="88" x2="202" y2="88" stroke="var(--vis-blue)" strokeWidth="1.5" />
              <text x="176" y="83" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-blue)">R</text>
              <text x="16" y="24" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">红虚线：高斯面 r</text>
              <text x="160" y="168" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">
                {rr < 1 ? '当前在带电体内部 r < R，只计入高斯面内电量' : '当前在外部 r ≥ R，等效总电量集中于中心'}
              </text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="径向场强与电势曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="152" x2="306" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="156" stroke="var(--vis-ink)" strokeWidth="1.2" />
          {mode !== 'plane' && (
            <line x1={rLine} y1="26" x2={rLine} y2="152" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
          )}
          <line x1={rx} y1="26" x2={rx} y2="152" stroke="var(--vis-crimson)" strokeWidth="1.3" strokeDasharray="3 2" />
          <polyline points={polyPoints(xs, yU)} fill="none" stroke="var(--vis-green)" strokeWidth="1.8" strokeDasharray="5 3" />
          {mode === 'shell' ? (
            <>
              <line x1={rLine} y1="76" x2={rLine} y2="152" stroke="var(--vis-blue)" strokeWidth="1.1" strokeDasharray="3 3" opacity="0.6" />
              <line x1="36" y1="152" x2={rLine} y2="152" stroke="var(--vis-blue)" strokeWidth="2.4" />
              <polyline points={polyPoints(shellOutX, shellOutY)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
              <circle cx={rLine} cy="152" r="3.4" fill="var(--vis-bg)" stroke="var(--vis-blue)" strokeWidth="1.8" />
              <circle cx={rLine} cy="76" r="3.4" fill="var(--vis-blue)" />
            </>
          ) : (
            <polyline points={polyPoints(xs, yE)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
          )}
          {mode !== 'plane' && (
            <text x={rLine - 4} y="167" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink-2)">R</text>
          )}
          <text x="300" y="167" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">
            {mode === 'plane' ? '|x|' : 'r'}
          </text>
          <text x="44" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">蓝实线：场强 E</text>
          <text x="170" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">绿虚线：电势 U</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch11-3: Eccentric Cavity & Cube Flux ==================== */
function Ch11CavityFluxVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'cavity' | 'cube'>(spec.subMode === 'cube' ? 'cube' : 'cavity');
  const [offset, setOffset] = useState<number>(0.42);
  const sumEndX = 36 + offset * 152;
  const cavX = 136 + offset * 56;

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'cavity' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('cavity')}>偏心空腔割补法</button>
          <button type="button" className={mode === 'cube' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('cube')}>正方体对称电通量</button>
        </div>
        {mode === 'cavity' && (
          <label className="qvis-slider">
            <span>球心偏移 a/R = {offset.toFixed(2)}</span>
            <input type="range" min={0.15} max={0.55} step={0.05} value={offset} onChange={(e) => setOffset(parseFloat(e.target.value))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="割补法与对称电通量示意">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'cavity' ? (
            <>
              <circle cx="136" cy="90" r="56" fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2" />
              <circle cx={cavX} cy="90" r="22" fill="var(--vis-bg)" stroke="var(--vis-blue)" strokeWidth="2" />
              <circle cx="136" cy="90" r="2.8" fill="var(--vis-crimson)" />
              <circle cx={cavX} cy="90" r="2.8" fill="var(--vis-blue)" />
              <ArrowLine x1={136} y1={90} x2={cavX} y2={90} stroke="var(--vis-amber)" strokeWidth={2.4} headSize={6.5} />
              <text x="124" y="84" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-crimson)" fontWeight="700">O</text>
              <text x={cavX - 4} y="82" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-blue)" fontWeight="700">O&apos;</text>
              <text x={(136 + cavX) / 2 - 3} y="103" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-amber)" fontWeight="700">a</text>
              <text x="200" y="64" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)">空腔内为匀强场</text>
              <text x="200" y="84" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">E = ρa / (3ε₀)</text>
              <text x="200" y="104" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">{"方向由 O 至 O'"}</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">完整正球 +ρ 叠加小负球 -ρ 抵消位置矢量 r</text>
            </>
          ) : (
            <>
              <rect x="108" y="42" width="64" height="64" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2" />
              <rect x="132" y="24" width="64" height="64" fill="none" stroke="var(--vis-blue)" strokeWidth="1.4" strokeDasharray="4 2" />
              <line x1="108" y1="42" x2="132" y2="24" stroke="var(--vis-blue)" strokeWidth="1.3" />
              <line x1="172" y1="42" x2="196" y2="24" stroke="var(--vis-blue)" strokeWidth="1.3" />
              <line x1="172" y1="106" x2="196" y2="88" stroke="var(--vis-blue)" strokeWidth="1.3" />
              <circle cx="108" cy="106" r="5" fill="var(--vis-crimson)" />
              <circle cx="152" cy="65" r="4" fill="var(--vis-green)" />
              <text x="72" y="122" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">顶角 q</text>
              <text x="160" y="68" fontSize="10" fontFamily={FONT} fill="var(--vis-green)" fontWeight="700">中心 q</text>
              <text x="160" y="164" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">顶角补齐 8 块共 24 外面；中心均分 6 个面</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="对称分量定量柱状图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'cavity' ? (
            <>
              <text x="20" y="28" fontSize="11.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">割补矢量分解</text>
              <line x1={sumEndX} y1="108" x2={sumEndX} y2="142" stroke="var(--vis-muted)" strokeWidth="1.1" strokeDasharray="3 3" />
              <ArrowLine x1={36} y1={78} x2={188} y2={78} stroke="var(--vis-crimson)" strokeWidth={2.4} headSize={7.5} />
              <text x="36" y="68" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">完整正球：E₁ = ρ r₁ / (3ε₀)</text>
              <ArrowLine x1={188} y1={108} x2={188 - (1 - offset) * 152} y2={108} stroke="var(--vis-blue)" strokeWidth={2.4} headSize={7.5} />
              <text x="36" y="100" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">小负球：E₂ = -ρ r₂ / (3ε₀)</text>
              <ArrowLine x1={36} y1={142} x2={sumEndX} y2={142} stroke="var(--vis-green)" strokeWidth={3.0} headSize={8} />
              <text x="20" y="132" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)" fontWeight="700">合场强 E = E₁ + E₂ = ρa/(3ε₀)</text>
            </>
          ) : (
            <>
              <text x="20" y="24" fontSize="11.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">正方体各面电通量分配</text>
              {[
                { label: '顶角相邻 3 面', frac: 0, text: '0', col: 'var(--vis-muted)' },
                { label: '顶角单不相邻面', frac: 1 / 24, text: 'q / (24ε₀)', col: 'var(--vis-blue)' },
                { label: '顶角不相邻 3 面', frac: 1 / 8, text: 'q / (8ε₀)', col: 'var(--vis-blue)' },
                { label: '中心放 q 单面', frac: 1 / 6, text: 'q / (6ε₀)', col: 'var(--vis-green)' },
                { label: '完整封闭面总和', frac: 1, text: 'q / ε₀', col: 'var(--vis-crimson)' },
              ].map((row, idx) => (
                <g key={row.label} transform={`translate(18, ${38 + idx * 27})`}>
                  <text x="0" y="13" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">{row.label}</text>
                  <rect x="112" y="2" width={Math.max(4, row.frac * 110)} height="13" fill={row.col} />
                  <text x="292" y="13" textAnchor="end" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">{row.text}</text>
                </g>
              ))}
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch11-4: Potential Gradient & Equipotentials ==================== */
function Ch11PotentialGradVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [deg, setDeg] = useState<number>(spec.params.angleDeg ?? 60);
  const rad = (deg * Math.PI) / 180;
  const cosVal = Math.cos(rad);
  const ex = 90 + Math.cos(-rad) * 102;
  const ey = 105 + Math.sin(-rad) * 102;
  const fieldPairs: Array<[number, number]> = [
    [36, 63],
    [72, 81],
    [108, 99],
    [144, 117],
  ];

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>路径与场强夹角 θ = {deg}°，线积分 ∫E·dl = Ed·cosθ = {cosVal.toFixed(2)} Ed</span>
          <input type="range" min={0} max={180} step={15} value={deg} onChange={(e) => setDeg(parseInt(e.target.value, 10))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="电力线与等势面正交关系">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {fieldPairs.map(([y0, y1]) => {
            const cy = (y0 + y1) / 2;
            const tx = 290 - 158;
            const ty = y1 - cy;
            return (
              <g key={y0}>
                <path d={`M 26 ${y0} Q 158 ${cy} 288 ${y1}`} fill="none" stroke="var(--vis-blue)" strokeWidth="1.6" />
                <ArrowTip x={290} y={y1} ux={tx} uy={ty} fill="var(--vis-blue)" size={6.5} />
              </g>
            );
          })}
          {[80, 154, 228].map((x, idx) => (
            <g key={x}>
              <path d={`M ${x + 8} 24 Q ${x - 6} 90 ${x + 8} 156`} fill="none" stroke="var(--vis-green)" strokeWidth="1.5" strokeDasharray="5 3" />
              <text x={x} y="170" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">
                {idx === 0 ? 'U_A 高' : idx === 1 ? 'U_B 中' : 'U_C 低'}
              </text>
            </g>
          ))}
          <text x="18" y="18" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">蓝实线：电力线与绿虚线等势面处处正交</text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="匀强电场路径积分投影">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <ArrowLine x1={90} y1={105} x2={238} y2={105} stroke="var(--vis-ink)" strokeWidth={2.2} headSize={8} />
          <path d="M 90 105 Q 165 40 240 105" fill="none" stroke="var(--vis-muted)" strokeWidth="1.4" strokeDasharray="4 3" />
          <ArrowTip x={169} y={72.5} ux={1} uy={0} fill="var(--vis-muted)" size={6} />
          <ArrowLine x1={90} y1={105} x2={ex} y2={ey} stroke="var(--vis-crimson)" strokeWidth={2.4} headSize={8} />
          <circle cx="90" cy="105" r="4" fill="var(--vis-ink)" />
          <circle cx="240" cy="105" r="4" fill="var(--vis-ink)" />
          <text x="82" y="124" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)">A</text>
          <text x="236" y="124" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)">B</text>
          <text x={Math.min(300, Math.max(16, ex + 5))} y={Math.max(18, Math.min(168, ey))} fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-crimson)">E</text>
          <text x="160" y="158" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">
            静电场保守无旋，任意曲线线积分均等于 Ed·cos({deg}°)
          </text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch12-1: Conductor Electrostatic Equilibrium ==================== */
function Ch12ConductorVisual({ spec }: { spec: QuestionVisualSpec }) {
  const init = spec.subMode === 'plates' || spec.subMode === 'spheres' ? spec.subMode : 'shell';
  const [mode, setMode] = useState<'shell' | 'plates' | 'spheres'>(init);
  const [rRatio, setRRatio] = useState<number>(2);

  // Sample true 1/r and 1/r^2 curves for concentric spherical shell (a = 0.9, b = 1.4, r_max = 3.0)
  const aR = 0.9;
  const bR = 1.4;
  const xMap = (r: number) => 34 + (r / 3.0) * 264;
  const aX = xMap(aR);
  const bX = xMap(bR);

  const uInPts: string[] = [];
  const uOutPts: string[] = [];
  const eInPts: string[] = [];
  const eOutPts: string[] = [];
  const uShell = 1 / bR;
  for (let i = 0; i <= 36; i++) {
    const r = 0.36 + (i / 36) * (aR - 0.36);
    const uVal = 1 / r - 1 / aR + uShell;
    const yU = 150 - Math.min(2.4, uVal) * 48;
    uInPts.push(`${xMap(r).toFixed(1)},${yU.toFixed(1)}`);
  }
  for (let i = 0; i <= 30; i++) {
    const r = 0.56 + (i / 30) * (aR - 0.56);
    const eVal = 1 / (r * r);
    const yE = 150 - Math.min(3.2, eVal) * 34;
    eInPts.push(`${xMap(r).toFixed(1)},${yE.toFixed(1)}`);
  }
  for (let i = 0; i <= 40; i++) {
    const r = bR + (i / 40) * (3.0 - bR);
    const uVal = 1 / r;
    const eVal = 1 / (r * r);
    uOutPts.push(`${xMap(r).toFixed(1)},${(150 - uVal * 48).toFixed(1)}`);
    eOutPts.push(`${xMap(r).toFixed(1)},${(150 - eVal * 34).toFixed(1)}`);
  }
  const yUShell = 150 - uShell * 48;
  const yEA = 150 - (1 / (aR * aR)) * 34;
  const yEB = 150 - (1 / (bR * bR)) * 34;

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'shell' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('shell')}>同心导体球壳</button>
          <button type="button" className={mode === 'plates' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('plates')}>平行金属板</button>
          <button type="button" className={mode === 'spheres' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('spheres')}>细线连两导体球</button>
        </div>
        {mode === 'spheres' && (
          <label className="qvis-slider">
            <span>半径比 R_B/R_A = {rRatio}，电量比 Q_B/Q_A = {rRatio}</span>
            <input type="range" min={1} max={4} step={0.5} value={rRatio} onChange={(e) => setRRatio(parseFloat(e.target.value))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="导体静电平衡电荷分布图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'shell' && (
            <>
              <circle cx="144" cy="88" r="58" fill="var(--vis-surface-2)" stroke="var(--vis-ink)" strokeWidth="2" />
              <circle cx="144" cy="88" r="38" fill="var(--vis-bg)" stroke="var(--vis-blue)" strokeWidth="2" />
              <circle cx="136" cy="80" r="5" fill="var(--vis-crimson)" />
              <text x="144" y="84" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">+q</text>
              <text x="144" y="112" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-blue)">内表 -q</text>
              <text x="210" y="64" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)">外表 Q+q</text>
              <text x="210" y="86" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">壳体内 E = 0</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">偏心时内表电荷不均，各电荷元到球心距离均为内半径 a</text>
            </>
          )}
          {mode === 'plates' && (
            <>
              <rect x="82" y="34" width="22" height="106" fill="var(--vis-surface-2)" stroke="var(--vis-ink)" strokeWidth="1.8" />
              <rect x="206" y="34" width="22" height="106" fill="var(--vis-surface-2)" stroke="var(--vis-ink)" strokeWidth="1.8" />
              <text x="18" y="86" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">(Q₁+Q₂)/2</text>
              <text x="110" y="76" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">(Q₁-Q₂)/2</text>
              <text x="146" y="106" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">-(Q₁-Q₂)/2</text>
              <text x="234" y="86" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">(Q₁+Q₂)/2</text>
              <text x="160" y="164" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">相向内侧等量异号，两外侧等量同号</text>
            </>
          )}
          {mode === 'spheres' && (
            <>
              <circle cx="88" cy="86" r="20" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2" />
              <circle cx="220" cy="86" r={Math.min(48, 20 * Math.sqrt(rRatio))} fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2" />
              <line x1="108" y1="86" x2={220 - Math.min(48, 20 * Math.sqrt(rRatio))} y2="86" stroke="var(--vis-ink)" strokeWidth="1.8" />
              <text x="72" y="90" fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">R_A</text>
              <text x="210" y="90" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">R_B</text>
              <text x="160" y="162" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">等势平衡：Q_A/R_A = Q_B/R_B，面密度 σ ∝ 1/R</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="导体静电场与电荷分布定量图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'shell' && (
            <>
              <line x1="34" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="34" y1="22" x2="34" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <rect x={aX} y="28" width={bX - aX} height="122" fill="var(--vis-surface-2)" opacity="0.72" />
              <polyline points={uInPts.join(' ')} fill="none" stroke="var(--vis-green)" strokeWidth="2.2" />
              <line x1={aX} y1={yUShell} x2={bX} y2={yUShell} stroke="var(--vis-green)" strokeWidth="2.4" />
              <polyline points={uOutPts.join(' ')} fill="none" stroke="var(--vis-green)" strokeWidth="2.2" />
              <polyline points={eInPts.join(' ')} fill="none" stroke="var(--vis-blue)" strokeWidth="2" strokeDasharray="4 2" />
              <line x1={aX} y1="150" x2={bX} y2="150" stroke="var(--vis-blue)" strokeWidth="2.4" />
              <polyline points={eOutPts.join(' ')} fill="none" stroke="var(--vis-blue)" strokeWidth="2" strokeDasharray="4 2" />
              <circle cx={aX} cy={yEA} r="3" fill="var(--vis-bg)" stroke="var(--vis-blue)" strokeWidth="1.6" />
              <circle cx={aX} cy="150" r="3" fill="var(--vis-blue)" />
              <circle cx={bX} cy="150" r="3" fill="var(--vis-blue)" />
              <circle cx={bX} cy={yEB} r="3" fill="var(--vis-bg)" stroke="var(--vis-blue)" strokeWidth="1.6" />
              <text x={(aX + bX) / 2} y="42" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-ink-2)">壳体等势</text>
              <text x={aX - 3} y="165" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">a</text>
              <text x={bX - 3} y="165" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">b</text>
              <text x="178" y="34" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)">绿实线：电势 U ∝ 1/r</text>
              <text x="178" y="50" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)">蓝虚线：场强 E ∝ 1/r²</text>
            </>
          )}
          {mode === 'plates' && (
            <>
              <line x1="26" y1="96" x2="302" y2="96" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <rect x="96" y="36" width="22" height="114" fill="var(--vis-surface-2)" stroke="var(--vis-muted)" strokeWidth="1" />
              <rect x="202" y="36" width="22" height="114" fill="var(--vis-surface-2)" stroke="var(--vis-muted)" strokeWidth="1" />
              {/* Left region negative E, inside plates 0, middle positive E, right region positive E */}
              <line x1="30" y1="134" x2="96" y2="134" stroke="var(--vis-blue)" strokeWidth="2.6" />
              <line x1="96" y1="96" x2="118" y2="96" stroke="var(--vis-ink)" strokeWidth="2.4" />
              <line x1="118" y1="68" x2="202" y2="68" stroke="var(--vis-crimson)" strokeWidth="2.6" />
              <line x1="202" y1="96" x2="224" y2="96" stroke="var(--vis-ink)" strokeWidth="2.4" />
              <line x1="224" y1="58" x2="296" y2="58" stroke="var(--vis-blue)" strokeWidth="2.6" />
              <text x="160" y="24" textAnchor="middle" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">平行金属板左中右三区场强 E(x)</text>
              <text x="63" y="149" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-blue)">-(Q₁+Q₂)/(2ε₀S)</text>
              <text x="160" y="60" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-crimson)">(Q₁-Q₂)/(2ε₀S)</text>
              <text x="260" y="50" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-blue)">+(Q₁+Q₂)/(2ε₀S)</text>
              <text x="160" y="168" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">两金属板内部阴影区 E = 0，板外场强等值反向</text>
            </>
          )}
          {mode === 'spheres' && (
            <>
              <text x="18" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">
                等势连线两球比例对比 R_B/R_A = {rRatio}
              </text>
              {[
                { label: '电势比 U_B/U_A', val: 1, txt: '1.00 恒等', col: 'var(--vis-green)' },
                { label: '电量比 Q_B/Q_A', val: rRatio, txt: `${rRatio.toFixed(2)} = R_B/R_A`, col: 'var(--vis-crimson)' },
                { label: '密度比 σ_B/σ_A', val: 1 / rRatio, txt: `${(1 / rRatio).toFixed(2)} = R_A/R_B`, col: 'var(--vis-blue)' },
              ].map((row, idx) => (
                <g key={row.label} transform={`translate(18, ${48 + idx * 36})`}>
                  <text x="0" y="14" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">{row.label}</text>
                  <rect x="96" y="2" width={Math.max(8, (row.val / 4) * 108)} height="15" fill={row.col} />
                  <text x="294" y="14" textAnchor="end" fontSize="10.2" fontFamily={FONT} fill={row.col} fontWeight="700">{row.txt}</text>
                </g>
              ))}
              <text x="160" y="166" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">曲率半径越小处电荷面密度越大，尖端放电更强</text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch12-2: Dielectric & Capacitor Constant-Q vs Constant-U ==================== */
function Ch12DielectricCapVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'constQ' | 'constU'>(spec.subMode === 'constU' ? 'constU' : 'constQ');
  const [epsR, setEpsR] = useState<number>(Math.min(10, Math.max(1, spec.params.epsR ?? 3)));

  const metrics =
    mode === 'constQ'
      ? [
          { k: '电容 C', ratio: epsR, txt: `${epsR.toFixed(1)}×` },
          { k: '电荷 Q', ratio: 1, txt: '不变 1×' },
          { k: '电压 U', ratio: 1 / epsR, txt: `1/${epsR.toFixed(1)}×` },
          { k: '场强 E', ratio: 1 / epsR, txt: `1/${epsR.toFixed(1)}×` },
          { k: '能量 W', ratio: 1 / epsR, txt: `1/${epsR.toFixed(1)}×` },
        ]
      : [
          { k: '电容 C', ratio: epsR, txt: `${epsR.toFixed(1)}×` },
          { k: '电荷 Q', ratio: epsR, txt: `${epsR.toFixed(1)}×` },
          { k: '电压 U', ratio: 1, txt: '不变 1×' },
          { k: '场强 E', ratio: 1, txt: '不变 1×' },
          { k: '能量 W', ratio: epsR, txt: `${epsR.toFixed(1)}×` },
        ];
  const barDenom = Math.max(5, epsR);

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'constQ' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('constQ')}>断开电源 定 Q</button>
          <button type="button" className={mode === 'constU' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('constU')}>保持接电 定 U</button>
        </div>
        <label className="qvis-slider">
          <span>相对介电常量 ε_r = {epsR.toFixed(1)}</span>
          <input type="range" min={1} max={10} step={0.5} value={epsR} onChange={(e) => setEpsR(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="平行板电容器插入电介质极化图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <rect x="44" y="32" width="232" height="12" fill="var(--vis-crimson)" />
          <rect x="44" y="128" width="232" height="12" fill="var(--vis-blue)" />
          <rect x="52" y="52" width="216" height="68" fill="var(--vis-amber-soft)" stroke="var(--vis-amber)" strokeWidth="1.5" />
          {[76, 124, 172].map((x) => (
            <g key={x}>
              <text x={x} y="65" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">-σ&apos;</text>
              <text x={x} y="114" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">+σ&apos;</text>
              <ArrowLine x1={x + 7} y1={70} x2={x + 7} y2={102} stroke="var(--vis-ink-2)" strokeWidth={1.5} headSize={5.5} />
            </g>
          ))}
          <text x="190" y="92" fontSize="10" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink-2)" fontWeight="700">E</text>
          <ArrowLine x1={234} y1={102} x2={234} y2={70} stroke="var(--vis-amber)" strokeWidth={1.6} dash="3 2" headSize={5.5} />
          <text x="242" y="90" fontSize="10" fontFamily={MATH} fontStyle="italic" fill="var(--vis-amber)" fontWeight="700">{"E'"}</text>
          <text x="18" y="24" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">
            {mode === 'constQ' ? '上板自由电荷 +σ₀' : '上板 +σ_f = ε_r σ₀'}
          </text>
          <text x="304" y="24" textAnchor="end" fontSize="10" fontFamily={FONT} fill="var(--vis-amber)" fontWeight="600">
            {mode === 'constQ'
              ? `σ'=(1-1/ε_r)σ₀=${((1 - 1 / epsR) * 100).toFixed(0)}%σ₀`
              : `σ'=(ε_r-1)σ₀=${(epsR - 1).toFixed(1)}σ₀`}
          </text>
          <text x="160" y="152" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">
            {mode === 'constQ' ? '下板自由电荷 -σ₀' : '下板自由电荷 -σ_f = -ε_r σ₀'}
          </text>
          <text x="160" y="170" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">
            {mode === 'constQ' ? '断电后 Q 恒定，W = Q²/(2C) 减小' : '接电后 U 恒定，W = ½CU² 增大'}
          </text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="插入介质后五个物理量倍比柱状图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <text x="18" y="24" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">
            插入 ε_r = {epsR.toFixed(1)} 介质后各物理量相对初态倍比
          </text>
          {metrics.map((m, idx) => {
            const w = Math.min(138, (m.ratio / barDenom) * 138);
            const col = m.ratio > 1.01 ? 'var(--vis-green)' : m.ratio < 0.99 ? 'var(--vis-crimson)' : 'var(--vis-blue)';
            return (
              <g key={m.k} transform={`translate(18, ${38 + idx * 27})`}>
                <text x="0" y="13" fontSize="11" fontFamily={FONT} fill="var(--vis-ink-2)">{m.k}</text>
                <rect x="64" y="2" width={Math.max(6, w)} height="14" fill={col} />
                <text x="292" y="13" textAnchor="end" fontSize="10.8" fontFamily={FONT} fill={col} fontWeight="700">{m.txt}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch13-1: Biot-Savart Arc & Straight Segments ==================== */
function Ch13BiotSavartVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [arcDeg, setArcDeg] = useState<number>(spec.params.angleDeg ?? 90);
  const rad = (arcDeg * Math.PI) / 180;
  const cx = 156;
  const cy = 98;
  const r = 46;
  const ext = 26;
  const x2 = cx + r * Math.cos(-rad);
  const y2 = cy + r * Math.sin(-rad);
  const x2Out = cx + (r + ext) * Math.cos(-rad);
  const y2Out = cy + (r + ext) * Math.sin(-rad);
  const largeArc = arcDeg > 180 ? 1 : 0;

  // Midpoint on counterclockwise arc for tangent arrow
  const midAngle = -rad / 2;
  const mx = cx + r * Math.cos(midAngle);
  const my = cy + r * Math.sin(midAngle);
  // Counterclockwise in screen coords (angle decreasing): tangent is (sin(-theta), -cos(-theta))
  const tux = Math.sin(midAngle);
  const tuy = -Math.cos(midAngle);

  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= 70; i++) {
    const u = (i / 70) * 3.0;
    xs.push(36 + (u / 3.0) * 268);
    ys.push(150 - (1 / Math.pow(1 + u * u, 1.5)) * 114);
  }

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>圆弧圆心角 θ = {arcDeg}°，圆心磁场 B = {(arcDeg / 360).toFixed(2)} · μ₀I/(2R)</span>
          <input type="range" min={30} max={360} step={15} value={arcDeg} onChange={(e) => setArcDeg(parseInt(e.target.value, 10))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="圆弧与直导线分段磁场叠加图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {arcDeg < 360 && (
            <>
              <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="var(--vis-muted)" strokeWidth="1.2" strokeDasharray="3 3" />
              <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="var(--vis-muted)" strokeWidth="1.2" strokeDasharray="3 3" />
            </>
          )}
          {arcDeg === 360 ? (
            <>
              <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--vis-blue)" strokeWidth="3.2" />
              <ArrowTip x={cx} y={cy - r} ux={-1} uy={0} fill="var(--vis-blue)" size={8} />
              <ArrowTip x={cx} y={cy + r} ux={1} uy={0} fill="var(--vis-blue)" size={8} />
            </>
          ) : (
            <>
              <path d={`M ${cx + r} ${cy} A ${r} ${r} 0 ${largeArc} 0 ${x2.toFixed(1)} ${y2.toFixed(1)}`} fill="none" stroke="var(--vis-blue)" strokeWidth="3.2" />
              <ArrowTip x={mx} y={my} ux={tux} uy={tuy} fill="var(--vis-blue)" size={8} />
              {/* Incoming radial lead along +x into arc start */}
              <ArrowLine x1={cx + r + ext} y1={cy} x2={cx + r + 2} y2={cy} stroke="var(--vis-amber)" strokeWidth={2.4} headSize={6.5} />
              {/* Outgoing radial lead from arc end */}
              <ArrowLine x1={x2} y1={y2} x2={x2Out} y2={y2Out} stroke="var(--vis-amber)" strokeWidth={2.4} headSize={6.5} />
            </>
          )}
          <circle cx={cx} cy={cy} r="4.5" fill="var(--vis-crimson)" />
          <text x={cx - 16} y={cy + 16} fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">O ⊙</text>
          <text x="16" y="22" fontSize="10.5" fontFamily={FONT} fill="var(--vis-amber)">
            {arcDeg === 360 ? '闭合整圆环圆心磁场 B = μ₀I/(2R)' : '橙直段延长线过 O，贡献 B = 0'}
          </text>
          <text x="160" y="170" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">逆时针电流在 O 点产生垂直纸面向外磁场 ⊙</text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="载流圆环轴线磁场分布曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="306" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <polyline points={polyPoints(xs, ys)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
          <circle cx="36" cy="36" r="4" fill="var(--vis-crimson)" />
          <text x="46" y="38" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">圆心最大 B₀ = μ₀I/(2R)</text>
          <text x="86" y="88" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)">B(x) = μ₀IR² / [2(R²+x²)^(3/2)]</text>
          <text x="300" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">x/R</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch13-2: Ampere Loop Signed Current & Radial B(r) ==================== */
function Ch13AmpereLoopVisual({ spec }: { spec: QuestionVisualSpec }) {
  const init =
    spec.subMode === 'wires' || spec.subMode === 'coaxial' || spec.subMode === 'solenoid'
      ? spec.subMode
      : 'cylinder';
  const [mode, setMode] = useState<'cylinder' | 'coaxial' | 'wires' | 'solenoid'>(init);
  const [rr, setRr] = useState<number>(1.0);

  const xs: number[] = [];
  const ys: number[] = [];
  const coaxInX: number[] = [];
  const coaxInY: number[] = [];
  for (let i = 1; i <= 90; i++) {
    const r = (i / 90) * 2.8;
    const x = 36 + (r / 2.8) * 268;
    if (mode === 'cylinder') {
      xs.push(x);
      ys.push(152 - (r < 1 ? r : 1 / r) * 112);
    } else if (mode === 'coaxial' && r <= 2.0) {
      coaxInX.push(x);
      coaxInY.push(152 - (r < 1.0 ? r : 1.0 / r) * 112);
    }
  }
  const rAxis1 = 36 + (1.0 / 2.8) * 268;
  const rAxis2 = 36 + (2.0 / 2.8) * 268;
  const rrX = 36 + (rr / 2.8) * 268;
  const loopR = Math.min(76, Math.max(10, rr * (mode === 'coaxial' ? 32 : 36)));

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'cylinder' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('cylinder')}>长直载流圆柱</button>
          <button type="button" className={mode === 'coaxial' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('coaxial')}>同轴电缆</button>
          <button type="button" className={mode === 'wires' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('wires')}>多股电流判号</button>
          <button type="button" className={mode === 'solenoid' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('solenoid')}>长直螺线管</button>
        </div>
        {mode !== 'wires' && (
          <label className="qvis-slider">
            <span>
              {mode === 'coaxial' ? `环路半径 r/a = ${rr.toFixed(2)}，外管 b/a = 2.00` : `环路位置 r/R = ${rr.toFixed(2)}`}
            </span>
            <input type="range" min={0.2} max={2.5} step={0.05} value={rr} onChange={(e) => setRr(parseFloat(e.target.value))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="安培环路剖面与绕向判号图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'wires' && (
            <>
              <circle cx="116" cy="88" r="11" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2" />
              <circle cx="116" cy="88" r="3" fill="var(--vis-blue)" />
              <text x="104" y="114" fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">2I ⊙</text>
              <circle cx="192" cy="88" r="11" fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2" />
              <text x="187" y="92" fontSize="12" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">×</text>
              <text x="184" y="114" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">I ⊗</text>
              <ellipse cx="154" cy="88" rx="88" ry="46" fill="none" stroke="var(--vis-green)" strokeWidth="2" strokeDasharray="5 3" />
              <ArrowTip x={150} y={42} ux={-1} uy={0} fill="var(--vis-green)" size={8} />
              <ArrowTip x={158} y={134} ux={1} uy={0} fill="var(--vis-green)" size={8} />
              <text x="160" y="22" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)" fontWeight="600">逆时针环路：净电流 +I，环流 ∮B·dl = +μ₀I</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">顺时针绕向取反得 -μ₀I，环路外电流不计入环流</text>
            </>
          )}
          {mode === 'solenoid' && (
            <>
              {/* Top windings (⊙) & bottom windings (⊗) */}
              {[68, 98, 128, 158, 188, 218, 248].map((wx) => (
                <g key={wx}>
                  <circle cx={wx} cy="54" r="7" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="1.5" />
                  <circle cx={wx} cy="54" r="2.2" fill="var(--vis-blue)" />
                  <circle cx={wx} cy="124" r="7" fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="1.5" />
                  <text x={wx} y="128" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">×</text>
                </g>
              ))}
              {/* Uniform internal B rightward */}
              {[76, 90, 104].map((by) => (
                <ArrowLine key={by} x1={62} y1={by} x2={258} y2={by} stroke="var(--vis-blue)" strokeWidth={1.7} headSize={6.5} />
              ))}
              {/* Rectangular Ampere loop straddling top wall */}
              <rect x="114" y="28" width="90" height="58" fill="none" stroke="var(--vis-green)" strokeWidth="2" strokeDasharray="5 3" />
              <ArrowTip x={162} y={86} ux={1} uy={0} fill="var(--vis-green)" size={7.5} />
              <ArrowTip x={156} y={28} ux={-1} uy={0} fill="var(--vis-green)" size={7.5} />
              <text x="18" y="22" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)" fontWeight="600">矩形安培环路：B·l = μ₀(nl)I</text>
              <text x="272" y="94" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-blue)" fontWeight="700">B</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">管内匀强 B = μ₀nI，管外磁感线稀疏 B ≈ 0</text>
            </>
          )}
          {(mode === 'cylinder' || mode === 'coaxial') && (
            <>
              <circle cx="160" cy="88" r={mode === 'coaxial' ? 32 : 36} fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2" />
              <circle cx="160" cy="88" r="3" fill="var(--vis-blue)" />
              <text x="170" y="92" fontSize="10" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">+I ⊙</text>
              {mode === 'coaxial' && (
                <>
                  <circle cx="160" cy="88" r="64" fill="none" stroke="var(--vis-crimson)" strokeWidth="3.5" />
                  {[0, 90, 180, 270].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const ox = 160 + 64 * Math.cos(rad);
                    const oy = 88 + 64 * Math.sin(rad);
                    return (
                      <g key={deg}>
                        <circle cx={ox} cy={oy} r="6.5" fill="var(--vis-bg)" stroke="var(--vis-crimson)" strokeWidth="1.3" />
                        <text x={ox} y={oy + 3.5} textAnchor="middle" fontSize="9.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">×</text>
                      </g>
                    );
                  })}
                  <text x="234" y="54" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">外层 -I ⊗</text>
                </>
              )}
              <circle cx="160" cy="88" r={loopR} fill="none" stroke="var(--vis-green)" strokeWidth="2" strokeDasharray="5 3" />
              <ArrowTip x={160} y={88 - loopR} ux={-1} uy={0} fill="var(--vis-green)" size={7.5} />
              <text x="16" y="22" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)" fontWeight="600">绿虚线：逆时针安培环路 L</text>
              <text x="160" y="168" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">
                {mode === 'coaxial' ? '内外等值反向电流，外层外部 r > b 处 B = 0' : '实心柱内 B ∝ r 线性增长，柱外 B ∝ 1/r'}
              </text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="安培环路定量分布图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'wires' ? (
            <>
              <text x="160" y="24" textAnchor="middle" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">有符号电流代数和与环流对照</text>
              <line x1="172" y1="36" x2="172" y2="156" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <text x="172" y="169" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">0 基准线</text>
              {[
                { label: '导线 1 (2I ⊙)', val: 2, txt: '+2I', col: 'var(--vis-blue)' },
                { label: '导线 2 (I ⊗)', val: -1, txt: '-I', col: 'var(--vis-crimson)' },
                { label: '逆时针 ∮B·dl', val: 1, txt: '+μ₀I', col: 'var(--vis-green)' },
                { label: '顺时针 ∮B·dl', val: -1, txt: '-μ₀I', col: 'var(--vis-amber)' },
              ].map((row, idx) => {
                const bw = Math.abs(row.val) * 38;
                const rxBar = row.val >= 0 ? 172 : 172 - bw;
                return (
                  <g key={row.label} transform={`translate(16, ${42 + idx * 29})`}>
                    <text x="0" y="14" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">{row.label}</text>
                    <rect x={rxBar - 16} y="2" width={bw} height="15" fill={row.col} />
                    <text x="292" y="14" textAnchor="end" fontSize="10.5" fontFamily={FONT} fill={row.col} fontWeight="700">{row.txt}</text>
                  </g>
                );
              })}
            </>
          ) : mode === 'solenoid' ? (
            <>
              <line x1="36" y1="152" x2="306" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="36" y1="22" x2="36" y2="156" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1={rAxis1} y1="26" x2={rAxis1} y2="152" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
              <line x1={rrX} y1="26" x2={rrX} y2="152" stroke="var(--vis-crimson)" strokeWidth="1.3" strokeDasharray="3 2" />
              <line x1="36" y1="54" x2={rAxis1} y2="54" stroke="var(--vis-blue)" strokeWidth="2.6" />
              <line x1={rAxis1} y1="54" x2={rAxis1} y2="152" stroke="var(--vis-blue)" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.6" />
              <line x1={rAxis1} y1="152" x2="302" y2="152" stroke="var(--vis-blue)" strokeWidth="2.6" />
              <circle cx={rAxis1} cy="54" r="3.4" fill="var(--vis-blue)" />
              <circle cx={rAxis1} cy="152" r="3.4" fill="var(--vis-bg)" stroke="var(--vis-blue)" strokeWidth="1.8" />
              <text x="44" y="36" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">管内 B = μ₀nI 恒定，管外 B ≈ 0</text>
              <text x={rAxis1 - 4} y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink-2)">R</text>
              <text x="300" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">r</text>
            </>
          ) : (
            <>
              <line x1="36" y1="152" x2="306" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="36" y1="22" x2="36" y2="156" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1={rAxis1} y1="26" x2={rAxis1} y2="152" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
              {mode === 'coaxial' && (
                <line x1={rAxis2} y1="26" x2={rAxis2} y2="152" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
              )}
              <line x1={rrX} y1="24" x2={rrX} y2="152" stroke="var(--vis-crimson)" strokeWidth="1.3" strokeDasharray="3 2" />
              {mode === 'coaxial' ? (
                <>
                  <polyline points={polyPoints(coaxInX, coaxInY)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
                  <line x1={rAxis2} y1={152 - 56} x2={rAxis2} y2="152" stroke="var(--vis-blue)" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.6" />
                  <line x1={rAxis2} y1="152" x2="304" y2="152" stroke="var(--vis-blue)" strokeWidth="2.4" />
                  <circle cx={rAxis2} cy={152 - 56} r="3.2" fill="var(--vis-blue)" />
                  <circle cx={rAxis2} cy="152" r="3.2" fill="var(--vis-bg)" stroke="var(--vis-blue)" strokeWidth="1.7" />
                </>
              ) : (
                <polyline points={polyPoints(xs, ys)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
              )}
              <text x="44" y="34" fontSize="10.8" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">
                {mode === 'coaxial' ? '同轴电缆 B(r)：r > b 归零' : '圆柱电流 B(r) 峰值在 r = R 处'}
              </text>
              <text x={rAxis1 - 4} y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink-2)">
                {mode === 'coaxial' ? 'a' : 'R'}
              </text>
              {mode === 'coaxial' && (
                <text x={rAxis2 - 4} y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink-2)">b</text>
              )}
              <text x="300" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">r</text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch13-3: Lorentz Orbit & Period Invariance ==================== */
function Ch13LorentzVisual() {
  const [vRatio, setVRatio] = useState<number>(2);
  const r1 = 26;
  const r2 = Math.min(66, r1 * vRatio);

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>速率比 v_A / v_B = {vRatio.toFixed(1)}，半径比 R_A / R_B = {vRatio.toFixed(1)}，周期比 T_A / T_B = 1.0</span>
          <input type="range" min={1} max={2.5} step={0.25} value={vRatio} onChange={(e) => setVRatio(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="匀强磁场中回旋轨道对比">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {[36, 96, 156, 216, 276].map((x) =>
            [36, 90, 144].map((y) => (
              <text key={`${x}-${y}`} x={x} y={y} fontSize="12" fill="var(--vis-muted)" opacity="0.5">×</text>
            )),
          )}
          <text x="16" y="22" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">B ⊗ 垂直向里</text>
          {/* Electron (-e) entering rightward at (88,34) experiences downward Lorentz force -> clockwise orbits */}
          <circle cx="88" cy={34 + r1} r={r1} fill="none" stroke="var(--vis-blue)" strokeWidth="2.2" />
          <ArrowTip x={88 + r1} y={34 + r1} ux={0} uy={1} fill="var(--vis-blue)" size={7} />
          <ArrowTip x={88} y={34 + 2 * r1} ux={-1} uy={0} fill="var(--vis-blue)" size={7} />
          <circle cx="88" cy={34 + r2} r={r2} fill="none" stroke="var(--vis-crimson)" strokeWidth="2.2" />
          <ArrowTip x={88 + r2} y={34 + r2} ux={0} uy={1} fill="var(--vis-crimson)" size={7} />
          <ArrowTip x={88} y={34 + 2 * r2} ux={-1} uy={0} fill="var(--vis-crimson)" size={7} />
          <ArrowLine x1={88} y1={34} x2={132} y2={34} stroke="var(--vis-ink)" strokeWidth={2.2} headSize={7} />
          <circle cx="88" cy="34" r="4.2" fill="var(--vis-ink)" />
          <text x="68" y="38" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="700">-e</text>
          <text x="135" y="38" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)" fontWeight="700">v</text>
          <text x="164" y="64" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">低速轨 R_B = mv_B/(eB)</text>
          <text x="164" y="84" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">高速轨 R_A = {vRatio.toFixed(1)} R_B</text>
          <text x="164" y="106" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)" fontWeight="700">周期 T = 2πm/(eB) 恒等</text>
          <text x="164" y="128" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">电子向右入射顺时针偏转</text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="回旋半径与周期随速率变化关系">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="150" x2="294" y2="34" stroke="var(--vis-crimson)" strokeWidth="2.4" />
          <line x1="36" y1="92" x2="294" y2="92" stroke="var(--vis-green)" strokeWidth="2.4" strokeDasharray="5 3" />
          <text x="150" y="54" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">回旋半径 R ∝ v 斜直线</text>
          <text x="150" y="84" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)" fontWeight="600">回旋周期 T 恒定水平线</text>
          <text x="292" y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">v</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch13-4: Hall Effect 3D Slab ==================== */
function Ch13HallVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [carrier, setCarrier] = useState<'ntype' | 'ptype'>(spec.subMode === 'ptype' ? 'ptype' : 'ntype');
  const [bVal, setBVal] = useState<number>(0.8);
  const topSign = carrier === 'ntype' ? '-' : '+';
  const botSign = carrier === 'ntype' ? '+' : '-';

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={carrier === 'ntype' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setCarrier('ntype')}>N 型半导体 / 金属电子</button>
          <button type="button" className={carrier === 'ptype' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setCarrier('ptype')}>P 型半导体空穴</button>
        </div>
        <label className="qvis-slider">
          <span>磁感应强度 B = {bVal.toFixed(1)} T</span>
          <input type="range" min={0.2} max={2.0} step={0.2} value={bVal} onChange={(e) => setBVal(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="霍尔薄片载流子偏转极性图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <polygon points="56,56 240,56 266,38 82,38" fill="var(--vis-surface-2)" stroke="var(--vis-ink)" strokeWidth="1.4" />
          <rect x="56" y="56" width="184" height="72" fill="var(--vis-blue-soft)" stroke="var(--vis-ink)" strokeWidth="1.6" />
          <polygon points="240,56 266,38 266,110 240,128" fill="var(--vis-surface-2)" stroke="var(--vis-ink)" strokeWidth="1.4" />
          {/* Current I rightward with crisp arrow */}
          <ArrowLine x1={16} y1={92} x2={54} y2={92} stroke="var(--vis-crimson)" strokeWidth={2.5} headSize={7.5} />
          <text x="12" y="82" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">I 向右</text>
          {/* Magnetic field B into the page (-z, ⊗) matching upward F_B = q(v_d x B) */}
          <text x="160" y="24" textAnchor="middle" fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">磁场 B 垂直纸面向里 ⊗</text>
          {[104, 144, 184, 222].map((x) => (
            <g key={x}>
              <circle cx={x} cy="93" r="6.5" fill="none" stroke="var(--vis-blue)" strokeWidth="1.2" opacity="0.78" />
              <text x={x} y="97" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">×</text>
            </g>
          ))}
          {/* Upward Lorentz force arrow placed clearly to the left of B symbols */}
          <ArrowLine x1={67} y1={108} x2={67} y2={78} stroke="var(--vis-green)" strokeWidth={2} headSize={6} />
          <text x="72" y="96" fontSize="9.5" fontFamily={FONT} fill="var(--vis-green)" fontWeight="700">F_B</text>
          {/* Thickness d along magnetic field direction */}
          <line x1="244" y1="132" x2="270" y2="114" stroke="var(--vis-amber)" strokeWidth="1.6" />
          <text x="268" y="132" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-amber)" fontWeight="700">d</text>
          {[104, 144, 184, 222].map((x) => (
            <g key={x}>
              <text x={x} y="72" textAnchor="middle" fontSize="13" fontFamily={FONT} fill={topSign === '+' ? 'var(--vis-crimson)' : 'var(--vis-blue)'} fontWeight="800">{topSign}</text>
              <text x={x} y="122" textAnchor="middle" fontSize="13" fontFamily={FONT} fill={botSign === '+' ? 'var(--vis-crimson)' : 'var(--vis-blue)'} fontWeight="800">{botSign}</text>
            </g>
          ))}
          <text x="160" y="164" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">
            {carrier === 'ntype' ? '电子向左漂移受洛伦兹力向上聚积，上侧电势低' : '空穴向右漂移同样向上聚积，上侧电势高'}
          </text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="霍尔电压随磁场线性增长曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="150" x2="290" y2="34" stroke="var(--vis-blue)" strokeWidth="2.4" />
          <circle cx={36 + (bVal / 2.0) * 254} cy={150 - (bVal / 2.0) * 116} r="5" fill="var(--vis-crimson)" />
          <text x="48" y="38" fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">U_H = R_H · I B / d</text>
          <text x="48" y="58" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">d 为沿磁场 B 方向的薄片厚度</text>
          <text x="48" y="76" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">迁移率 μ = σ |R_H|</text>
          <text x="292" y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">B</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch13-5: Ampere Force, Torque & Magnetic Media ==================== */
function Ch13ForceMediaVisual({ spec }: { spec: QuestionVisualSpec }) {
  const init = spec.subMode === 'media' || spec.subMode === 'torque' ? spec.subMode : 'wire';
  const [mode, setMode] = useState<'wire' | 'torque' | 'media'>(init);
  const [theta, setTheta] = useState<number>(90);

  const pmX = 150 + 68 * Math.cos((-theta * Math.PI) / 180);
  const pmY = 90 + 68 * Math.sin((-theta * Math.PI) / 180);

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'wire' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('wire')}>弯导线等效安培力</button>
          <button type="button" className={mode === 'torque' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('torque')}>线圈磁力矩</button>
          <button type="button" className={mode === 'media' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('media')}>三类磁介质 μ_r</button>
        </div>
        {mode === 'torque' && (
          <label className="qvis-slider">
            <span>磁矩与磁场夹角 θ = {theta}°，M/M_max = {Math.sin((theta * Math.PI) / 180).toFixed(2)}</span>
            <input type="range" min={0} max={180} step={15} value={theta} onChange={(e) => setTheta(parseInt(e.target.value, 10))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="安培力与磁介质可视化">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'wire' && (
            <>
              {[36, 92, 148, 204, 260].map((x) =>
                [36, 90, 140].map((y) => (
                  <text key={`${x}-${y}`} x={x} y={y} fontSize="11.5" fill="var(--vis-muted)" opacity="0.48">×</text>
                )),
              )}
              <text x="16" y="22" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">B ⊗ 垂直向里</text>
              {/* 3/4 circle arc centered at (160,92), r=48, CCW from (160,44) to (208,92) */}
              <path d="M 160 44 A 48 48 0 1 0 208 92" fill="none" stroke="var(--vis-blue)" strokeWidth="3" />
              <ArrowTip x={112} y={92} ux={0} uy={1} fill="var(--vis-blue)" size={8} />
              <ArrowTip x={160} y={140} ux={1} uy={0} fill="var(--vis-blue)" size={8} />
              {/* Equivalent chord arrow from start (160,44) to end (208,92) */}
              <ArrowLine x1={160} y1={44} x2={208} y2={92} stroke="var(--vis-crimson)" strokeWidth={2.4} dash="5 3" headSize={7.5} />
              {/* Strictly perpendicular force vector F = I L x B from midpoint (184,68) to (226,26) */}
              <ArrowLine x1={184} y1={68} x2={226} y2={26} stroke="var(--vis-green)" strokeWidth={2.6} headSize={8} />
              <text x="232" y="34" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)" fontWeight="700">F = √2 a I B</text>
              <text x="160" y="164" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">弯导线安培力仅由起点至终点等效弦长决定</text>
            </>
          )}
          {mode === 'torque' && (
            <>
              <ArrowLine x1={40} y1={90} x2={284} y2={90} stroke="var(--vis-blue)" strokeWidth={2} headSize={8} />
              <text x="272" y="80" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-blue)" fontWeight="700">B</text>
              <ArrowLine x1={150} y1={90} x2={pmX} y2={pmY} stroke="var(--vis-crimson)" strokeWidth={2.8} headSize={8.5} />
              <text x={Math.min(286, Math.max(18, pmX + 6))} y={Math.max(38, pmY - 4)} fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-crimson)" fontWeight="700">p_m</text>
              <text x="18" y="24" fontSize="10.8" fontFamily={FONT} fill="var(--vis-crimson)">磁矩 p_m = N I S，力矩 M = p_m B sinθ</text>
              <text x="160" y="164" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">线圈平面平行磁场时 θ = 90°，所受磁力矩最大</text>
            </>
          )}
          {mode === 'media' && (
            <>
              {[
                { name: '抗磁质', cond: '0 < μ_r < 1', col: 'var(--vis-blue)', w: 60 },
                { name: '真空', cond: 'μ_r = 1', col: 'var(--vis-muted)', w: 72 },
                { name: '顺磁质', cond: 'μ_r > 1', col: 'var(--vis-green)', w: 86 },
                { name: '铁磁质', cond: 'μ_r ≫ 1', col: 'var(--vis-crimson)', w: 158 },
              ].map((it, idx) => (
                <g key={it.name} transform={`translate(18, ${26 + idx * 34})`}>
                  <text x="0" y="15" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">{it.name}</text>
                  <rect x="62" y="3" width={it.w} height="16" fill={it.col} />
                  <text x="294" y="15" textAnchor="end" fontSize="10.5" fontFamily={FONT} fill={it.col} fontWeight="700">{it.cond}</text>
                </g>
              ))}
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="安培力等效弦长、磁力矩或磁化曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          {mode === 'media' ? (
            <>
              <path d="M 36 150 C 70 144, 110 52, 290 36" fill="none" stroke="var(--vis-crimson)" strokeWidth="2.4" />
              <line x1="36" y1="150" x2="290" y2="112" stroke="var(--vis-green)" strokeWidth="1.8" strokeDasharray="4 2" />
              <line x1="36" y1="150" x2="290" y2="128" stroke="var(--vis-blue)" strokeWidth="1.8" />
              <text x="148" y="44" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">铁磁质 B(H) 非线性饱和</text>
              <text x="176" y="106" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">顺磁质 μ_r &gt; 1</text>
              <text x="176" y="142" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">抗磁质 μ_r &lt; 1</text>
              <text x="22" y="30" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)" fontWeight="700">B</text>
              <text x="294" y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)" fontWeight="700">H</text>
            </>
          ) : mode === 'wire' ? (
            <>
              <polyline
                points={Array.from({ length: 73 }, (_, i) => {
                  const deg = i * 5;
                  const val = Math.sin(((deg / 2) * Math.PI) / 180);
                  return `${(36 + (deg / 360) * 260).toFixed(1)},${(150 - val * 110).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="var(--vis-blue)"
                strokeWidth="2.4"
              />
              {/* Highlight 270 deg (3/4 arc -> sqrt(2) a) */}
              <circle cx={36 + 0.75 * 260} cy={150 - Math.SQRT1_2 * 110} r="4.8" fill="var(--vis-crimson)" />
              <text x="44" y="32" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">等效弦长 L_弦(θ) = 2a sin(θ/2)</text>
              <text x={36 + 0.75 * 260 - 6} y={150 - Math.SQRT1_2 * 110 - 10} textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">270°: √2 a</text>
              <text x="166" y="166" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">180° 半圆最大 2a</text>
              <text x="296" y="166" textAnchor="end" fontSize="10" fontFamily={FONT} fill="var(--vis-ink)">360° 归零</text>
            </>
          ) : (
            <>
              <polyline
                points={Array.from({ length: 61 }, (_, i) => {
                  const a = (i / 60) * Math.PI;
                  return `${(36 + (i / 60) * 260).toFixed(1)},${(150 - Math.sin(a) * 112).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="var(--vis-blue)"
                strokeWidth="2.4"
              />
              <circle cx={36 + (theta / 180) * 260} cy={150 - Math.sin((theta * Math.PI) / 180) * 112} r="4.5" fill="var(--vis-crimson)" />
              <text x="46" y="34" fontSize="10.8" fontFamily={FONT} fill="var(--vis-blue)">磁力矩随夹角 sinθ 变化</text>
              <text x="156" y="166" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">90° 极大</text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch14-1: Motional EMF Rail & Rotating Rod ==================== */
function Ch14MotionalVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'rail' | 'rotate'>(spec.subMode === 'rotate' ? 'rotate' : 'rail');
  const [tVal, setTVal] = useState<number>(1.2);
  const [rFrac, setRFrac] = useState<number>(0.75);
  const vNorm = 1 - Math.exp(-tVal);
  const rodX = 114 + vNorm * 106;

  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= 70; i++) {
    const t = (i / 70) * 4.5;
    xs.push(36 + (t / 4.5) * 266);
    ys.push(150 - (1 - Math.exp(-t)) * 110);
  }
  const rotPts = Array.from({ length: 61 }, (_, i) => {
    const u = i / 60;
    return `${(36 + u * 260).toFixed(1)},${(150 - u * u * 112).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'rail' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('rail')}>导轨平动切割</button>
          <button type="button" className={mode === 'rotate' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('rotate')}>绕端转动 / 辐条轮</button>
        </div>
        {mode === 'rail' ? (
          <label className="qvis-slider">
            <span>无量纲时间 t/τ = {tVal.toFixed(1)}，速率 v/v_m = {vNorm.toFixed(2)}</span>
            <input type="range" min={0.1} max={4.2} step={0.1} value={tVal} onChange={(e) => setTVal(parseFloat(e.target.value))} />
          </label>
        ) : (
          <label className="qvis-slider">
            <span>径向位置 r/R = {rFrac.toFixed(2)}，电势差占比 ε(r)/ε(R) = {(rFrac * rFrac).toFixed(2)}</span>
            <input type="range" min={0.1} max={1.0} step={0.05} value={rFrac} onChange={(e) => setRFrac(parseFloat(e.target.value))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="动生电动势切割磁感线示意图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {[76, 128, 180, 232, 276].map((x) =>
            [62, 114].map((y) => (
              <text key={`${x}-${y}`} x={x} y={y} fontSize="12" fill="var(--vis-muted)" opacity="0.5">×</text>
            )),
          )}
          <text x="16" y="22" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">B ⊗ 垂直向里</text>
          {mode === 'rail' ? (
            <>
              <line x1="46" y1="44" x2="286" y2="44" stroke="var(--vis-ink)" strokeWidth="2.2" />
              <line x1="46" y1="132" x2="286" y2="132" stroke="var(--vis-ink)" strokeWidth="2.2" />
              <rect x="38" y="68" width="16" height="40" fill="var(--vis-surface-2)" stroke="var(--vis-ink)" strokeWidth="1.8" />
              <line x1="46" y1="44" x2="46" y2="68" stroke="var(--vis-ink)" strokeWidth="2" />
              <line x1="46" y1="108" x2="46" y2="132" stroke="var(--vis-ink)" strokeWidth="2" />
              {/* Induced CCW current arrowheads on top and bottom rails */}
              <ArrowTip x={84} y={44} ux={-1} uy={0} fill="var(--vis-blue)" size={7} />
              <ArrowTip x={88} y={132} ux={1} uy={0} fill="var(--vis-blue)" size={7} />
              {/* Moving rod */}
              <line x1={rodX} y1="38" x2={rodX} y2="138" stroke="var(--vis-crimson)" strokeWidth="4" />
              {/* Upward induced current inside rod */}
              <ArrowTip x={rodX} y={76} ux={0} uy={-1} fill="var(--vis-crimson)" size={7.5} />
              {/* Rightward velocity vector v */}
              <ArrowLine x1={rodX + 4} y1={88} x2={Math.min(302, rodX + 42)} y2={88} stroke="var(--vis-green)" strokeWidth={2.2} headSize={7} />
              <text x={Math.min(306, rodX + 44)} y="92" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-green)" fontWeight="700">v</text>
              {/* Leftward Ampere braking force F_安 */}
              <ArrowLine x1={rodX - 4} y1={104} x2={Math.max(66, rodX - 36)} y2={104} stroke="var(--vis-amber)" strokeWidth={2} headSize={6.5} />
              <text x={Math.max(62, rodX - 50)} y="108" fontSize="9.8" fontFamily={FONT} fill="var(--vis-amber)" fontWeight="700">F_安</text>
              <text x={Math.min(256, rodX - 18)} y="30" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">高电势 +</text>
              <text x="16" y="92" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)">R</text>
              <text x="160" y="164" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">v × B 向上指高电势端，安培阻力向左阻碍运动</text>
            </>
          ) : (
            <>
              <circle cx="156" cy="88" r="52" fill="none" stroke="var(--vis-ink)" strokeWidth="2" />
              {[0, 90, 180, 270].map((a) => {
                const rad = ((a + rFrac * 90) * Math.PI) / 180;
                return (
                  <line
                    key={a}
                    x1="156"
                    y1="88"
                    x2={156 + 52 * Math.cos(rad)}
                    y2={88 + 52 * Math.sin(rad)}
                    stroke="var(--vis-blue)"
                    strokeWidth="2.4"
                  />
                );
              })}
              {/* Clockwise omega arc arrow */}
              <path d="M 192 44 A 58 58 0 0 1 214 84" fill="none" stroke="var(--vis-crimson)" strokeWidth="1.8" />
              <ArrowTip x={214} y={86} ux={0.1} uy={1} fill="var(--vis-crimson)" size={7} />
              <text x="218" y="64" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">ω 顺时针</text>
              <circle cx="156" cy="88" r="4.8" fill="var(--vis-blue)" />
              <text x="116" y="84" fontSize="10" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">O (-)</text>
              <text x="214" y="122" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">轮缘 (+)</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">多辐条并联等效一根：ε = ½ BωR²，v × B 指向轮缘</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="滑轨收尾速度或转动电动势分布曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          {mode === 'rail' ? (
            <>
              <line x1="36" y1="40" x2="302" y2="40" stroke="var(--vis-green)" strokeWidth="1.3" strokeDasharray="5 3" />
              <polyline points={polyPoints(xs, ys)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
              <circle cx={36 + (tVal / 4.5) * 266} cy={150 - vNorm * 110} r="4.5" fill="var(--vis-crimson)" />
              <text x="44" y="34" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)" fontWeight="600">收尾速度 v_m = F_驱 R/(B²L²)</text>
              <text x="46" y="60" fontSize="9.8" fontFamily={FONT} fill="var(--vis-ink-2)">斜面情形 F_驱 = mg sinθ</text>
              <text x="46" y="88" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">v(t) = v_m (1 - e^(-t/τ))</text>
              <text x="296" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">t</text>
            </>
          ) : (
            <>
              <polyline points={rotPts} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
              <circle cx={36 + rFrac * 260} cy={150 - rFrac * rFrac * 112} r="4.8" fill="var(--vis-crimson)" />
              <text x="44" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">转动电势差 ε(r) = ½ Bωr² ∝ r²</text>
              <text x="44" y="54" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)">距轴越远线速度越大，呈二次抛物线增长</text>
              <text x="300" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">r/R</text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch14-2: Vortex Induced Electric Field ==================== */
function Ch14VortexVisual() {
  const [increasing, setIncreasing] = useState(true);
  const [rr, setRr] = useState<number>(1.0);

  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 1; i <= 85; i++) {
    const r = (i / 85) * 2.8;
    xs.push(36 + (r / 2.8) * 268);
    const eVal = r <= 1 ? r : 1 / r;
    ys.push(152 - eVal * 112);
  }
  // Direction sign: +1 for CCW (dB/dt > 0 with B into page), -1 for CW (dB/dt < 0)
  const dir = increasing ? 1 : -1;
  const activeR = Math.min(72, Math.max(10, rr * 44));

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={increasing ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setIncreasing(true)}>磁场增强 dB/dt &gt; 0</button>
          <button type="button" className={!increasing ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setIncreasing(false)}>磁场减弱 dB/dt &lt; 0</button>
        </div>
        <label className="qvis-slider">
          <span>径向位置 r/R = {rr.toFixed(2)}</span>
          <input type="range" min={0.1} max={2.6} step={0.05} value={rr} onChange={(e) => setRr(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="同心闭合涡旋感生电场图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <circle cx="156" cy="88" r="44" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2" />
          {[24, 44, 66].map((rad) => (
            <g key={rad}>
              <circle cx="156" cy="88" r={rad} fill="none" stroke="var(--vis-crimson)" strokeWidth="1.6" strokeDasharray="6 3" />
              <ArrowTip x={156} y={88 - rad} ux={-dir} uy={0} fill="var(--vis-crimson)" size={6.5} />
              <ArrowTip x={156} y={88 + rad} ux={dir} uy={0} fill="var(--vis-crimson)" size={6.5} />
              {rad >= 44 && (
                <>
                  <ArrowTip x={156 + rad} y={88} ux={0} uy={-dir} fill="var(--vis-crimson)" size={6.5} />
                  <ArrowTip x={156 - rad} y={88} ux={0} uy={dir} fill="var(--vis-crimson)" size={6.5} />
                </>
              )}
            </g>
          ))}
          <circle cx="156" cy="88" r={activeR} fill="none" stroke="var(--vis-amber)" strokeWidth="2.2" />
          <text x="156" y="92" textAnchor="middle" fontSize="11.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">B ⊗</text>
          <text x="16" y="22" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">
            {increasing ? 'dB/dt > 0：涡旋电场 E_i 逆时针闭合' : 'dB/dt < 0：涡旋电场 E_i 顺时针闭合'}
          </text>
          <text x="160" y="168" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">轴心 r = 0 处 E_i = 0；闭合涡旋线为非保守场</text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="圆柱内外涡旋感生电场强度曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="152" x2="306" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="156" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1={36 + (rr / 2.8) * 268} y1="24" x2={36 + (rr / 2.8) * 268} y2="152" stroke="var(--vis-amber)" strokeWidth="1.4" strokeDasharray="3 2" />
          <polyline points={polyPoints(xs, ys)} fill="none" stroke="var(--vis-crimson)" strokeWidth="2.4" />
          <text x="44" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">柱内 E_i = (r/2)|dB/dt|</text>
          <text x="152" y="64" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">柱外 E_i = (R²/2r)|dB/dt|</text>
          <text x={36 + (1 / 2.8) * 268 - 4} y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">R</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch14-3: Self/Mutual Inductance & RL Transient ==================== */
function Ch14InductanceVisual({ spec }: { spec: QuestionVisualSpec }) {
  const init = spec.subMode === 'mutual' || spec.subMode === 'self' ? spec.subMode : 'rl';
  const [mode, setMode] = useState<'rl' | 'mutual' | 'self'>(init);
  const [tauT, setTauT] = useState<number>(1.0);

  const xs: number[] = [];
  const yUp: number[] = [];
  const yDn: number[] = [];
  for (let i = 0; i <= 70; i++) {
    const t = (i / 70) * 5;
    xs.push(36 + (t / 5) * 266);
    yUp.push(150 - (1 - Math.exp(-t)) * 110);
    yDn.push(150 - Math.exp(-t) * 110);
  }

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'rl' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('rl')}>RL 暂态曲线</button>
          <button type="button" className={mode === 'mutual' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('mutual')}>互感与顺反接</button>
          <button type="button" className={mode === 'self' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('self')}>螺线管自感磁能</button>
        </div>
        <label className="qvis-slider">
          <span>t / τ = {tauT.toFixed(1)}，充电占比 = {((1 - Math.exp(-tauT)) * 100).toFixed(0)}%</span>
          <input type="range" min={0.1} max={4.5} step={0.1} value={tauT} onChange={(e) => setTauT(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="自感互感线圈物理结构图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <rect x="44" y="48" width="232" height="72" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2" />
          {[68, 96, 124, 152, 180, 208, 236, 260].map((x) => (
            <line key={x} x1={x} y1="48" x2={x - 8} y2="120" stroke="var(--vis-blue)" strokeWidth="1.4" />
          ))}
          {mode === 'mutual' && (
            <rect x="132" y="64" width="56" height="40" fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2.4" />
          )}
          <text x="160" y="26" textAnchor="middle" fontSize="10.8" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">
            {mode === 'mutual' ? '共轴螺线管与内嵌小线圈：M = N₂ S μ₀ n₁' : '长直密绕螺线管：L = μ n² V ∝ μ r²'}
          </text>
          <text x="160" y="158" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">
            {mode === 'mutual' ? '顺接 L = L₁+L₂+2M，反接 L = L₁+L₂-2M' : '磁能 W_m = ½LI²；磁能密度 w_m = B²/(2μ)'}
          </text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="RL电路指数暂态响应曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <polyline points={polyPoints(xs, yUp)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
          <polyline points={polyPoints(xs, yDn)} fill="none" stroke="var(--vis-crimson)" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx={36 + (tauT / 5) * 266} cy={150 - (1 - Math.exp(-tauT)) * 110} r="4.5" fill="var(--vis-green)" />
          <text x="136" y="36" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">通电增长 1 - e^(-t/τ)</text>
          <text x="136" y="54" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">断电衰减 e^(-t/τ)，τ = L/R</text>
          <text x="284" y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">t/τ</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch14-4: Displacement Current & Plane EM Wave ==================== */
function Ch14MaxwellWaveVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'emwave' | 'displacement'>(spec.subMode === 'displacement' ? 'displacement' : 'emwave');
  const [phase, setPhase] = useState<number>(0);

  const ePts: string[] = [];
  const bPts: string[] = [];
  const stems: Array<{ x0: number; ey: number; bx: number; by: number }> = [];
  for (let i = 0; i <= 80; i++) {
    const u = (i / 80) * 2 * Math.PI * 1.5;
    const x = 44 + (i / 80) * 244;
    const s = Math.sin(u - phase);
    const ey = 92 - s * 44;
    const bx = x - s * 14;
    const by = 92 + s * 22;
    ePts.push(`${x.toFixed(1)},${ey.toFixed(1)}`);
    bPts.push(`${bx.toFixed(1)},${by.toFixed(1)}`);
    if (i % 6 === 0 && Math.abs(s) > 0.18) {
      stems.push({ x0: x, ey, bx, by });
    }
  }

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'emwave' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('emwave')}>平面电磁波 E ⊥ B ⊥ c</button>
          <button type="button" className={mode === 'displacement' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('displacement')}>电容器位移电流 I_d</button>
        </div>
        {mode === 'emwave' && (
          <label className="qvis-slider">
            <span>传播相位 ωt = {(phase / Math.PI).toFixed(2)}π</span>
            <input type="range" min={0} max={6.28} step={0.2} value={phase} onChange={(e) => setPhase(parseFloat(e.target.value))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="麦克斯韦电磁波与位移电流示意图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'emwave' ? (
            <>
              {/* 3D right-handed coordinate axes: E up, c right, B out-down-left */}
              <ArrowLine x1={44} y1={92} x2={304} y2={92} stroke="var(--vis-ink)" strokeWidth={1.3} headSize={6.5} />
              <ArrowLine x1={44} y1={92} x2={44} y2={34} stroke="var(--vis-crimson)" strokeWidth={1.5} headSize={6.5} />
              <ArrowLine x1={44} y1={92} x2={20} y2={130} stroke="var(--vis-blue)" strokeWidth={1.5} headSize={6.5} />
              <text x="50" y="40" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-crimson)" fontWeight="700">E</text>
              <text x="12" y="142" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-blue)" fontWeight="700">B</text>
              <text x="298" y="106" textAnchor="end" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)" fontWeight="700">c</text>
              {/* Synchronized in-phase vector stems from propagation axis */}
              {stems.map((st, idx) => (
                <g key={idx}>
                  <ArrowLine x1={st.x0} y1={92} x2={st.x0} y2={st.ey} stroke="var(--vis-crimson)" strokeWidth={1.1} headSize={4.5} opacity={0.7} />
                  <ArrowLine x1={st.x0} y1={92} x2={st.bx} y2={st.by} stroke="var(--vis-blue)" strokeWidth={1.1} headSize={4.5} opacity={0.7} />
                </g>
              ))}
              <polyline points={ePts.join(' ')} fill="none" stroke="var(--vis-crimson)" strokeWidth="2.4" />
              <polyline points={bPts.join(' ')} fill="none" stroke="var(--vis-blue)" strokeWidth="2.2" strokeDasharray="4 2" />
              <text x="64" y="20" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">红实线：电矢量 E</text>
              <text x="184" y="20" fontSize="10" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">蓝虚线：磁矢量 B</text>
              <text x="160" y="168" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">横波同相，E = cB，能流 S = E × H 沿 c 传播</text>
            </>
          ) : (
            <>
              <line x1="24" y1="90" x2="112" y2="90" stroke="var(--vis-blue)" strokeWidth="3" />
              <ArrowTip x={76} y={90} ux={1} uy={0} fill="var(--vis-blue)" size={8} />
              <line x1="208" y1="90" x2="296" y2="90" stroke="var(--vis-blue)" strokeWidth="3" />
              <ArrowTip x={260} y={90} ux={1} uy={0} fill="var(--vis-blue)" size={8} />
              <rect x="112" y="42" width="10" height="96" fill="var(--vis-ink)" />
              <rect x="198" y="42" width="10" height="96" fill="var(--vis-ink)" />
              {[62, 90, 118].map((y) => (
                <ArrowLine key={y} x1={126} y1={y} x2={194} y2={y} stroke="var(--vis-crimson)" strokeWidth={2} dash="4 2" headSize={6.5} />
              ))}
              {/* Induced circular magnetic field B loop around capacitor gap */}
              <ellipse cx="160" cy="90" rx="18" ry="52" fill="none" stroke="var(--vis-green)" strokeWidth="1.6" strokeDasharray="4 3" />
              <ArrowTip x={178} y={92} ux={0} uy={1} fill="var(--vis-green)" size={6.5} />
              <text x="182" y="140" fontSize="10" fontFamily={FONT} fill="var(--vis-green)" fontWeight="700">环形磁场 B</text>
              <text x="30" y="76" fontSize="10.8" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">传导电流 I_c</text>
              <text x="160" y="28" textAnchor="middle" fontSize="10.8" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">位移电流 I_d = I_c</text>
              <text x="160" y="168" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">全电流连续，极板间变化电位移激发环形磁场</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="电磁波能量均分与光压关系">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <text x="20" y="28" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">平面电磁波瞬时能量与辐射压关系</text>
          {[
            { k: '电场能密度 w_e', w: 108, col: 'var(--vis-crimson)', val: '½ ε₀ E²' },
            { k: '磁场能密度 w_m', w: 108, col: 'var(--vis-blue)', val: 'B²/(2μ₀) = w_e' },
            { k: '全吸收辐射压', w: 92, col: 'var(--vis-green)', val: 'p = I / c' },
            { k: '全反射辐射压', w: 184, col: 'var(--vis-amber)', val: 'p = 2I / c' },
          ].map((row, idx) => (
            <g key={row.k} transform={`translate(18, ${44 + idx * 32})`}>
              <text x="0" y="14" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">{row.k}</text>
              <rect x="96" y="2" width={row.w * 0.6} height="15" fill={row.col} />
              <text x="294" y="14" textAnchor="end" fontSize="10.2" fontFamily={FONT} fill={row.col} fontWeight="700">{row.val}</text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
