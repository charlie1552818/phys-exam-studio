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

export function renderModernVisual(spec: QuestionVisualSpec) {
  switch (spec.kind) {
    case 'ch15_spacetime_lorentz':
      return <Ch15SpacetimeVisual spec={spec} />;
    case 'ch15_vel_doppler':
      return <Ch15VelDopplerVisual spec={spec} />;
    case 'ch15_energy_momentum':
      return <Ch15EnergyMomentumVisual spec={spec} />;
    case 'ch16_blackbody_photo':
      return <Ch16BlackbodyPhotoVisual spec={spec} />;
    case 'ch16_compton':
      return <Ch16ComptonVisual spec={spec} />;
    case 'ch16_bohr_hydrogen':
      return <Ch16BohrVisual spec={spec} />;
    case 'ch16_wave_uncertainty':
      return <Ch16WaveUncertaintyVisual spec={spec} />;
    case 'ch16_well_tunnel_osc':
      return <Ch16WellTunnelOscVisual spec={spec} />;
    case 'ch16_operators_qnum':
      return <Ch16OperatorsQnumVisual spec={spec} />;
    case 'ch17_laser_band':
      return <Ch17LaserBandVisual spec={spec} />;
    default:
      return null;
  }
}

/* ==================== Ch15-1: Spacetime Dilation & Contraction ==================== */
function Ch15SpacetimeVisual({ spec }: { spec: QuestionVisualSpec }) {
  const initBeta = Math.min(0.99, Math.max(0.05, spec.params.beta ?? 0.6));
  const [beta, setBeta] = useState<number>(initBeta);
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const invGamma = 1 / gamma;

  // Identical vertical scale for gamma(beta) and 1/gamma(beta), meeting at (0, 1.0) -> y = 118
  const yScale = (val: number) => 152 - Math.min(3.6, val) * 34;
  const xs: number[] = [];
  const yG: number[] = [];
  const yL: number[] = [];
  for (let i = 0; i <= 99; i++) {
    const b = (i / 99) * 0.99;
    const g = 1 / Math.sqrt(1 - b * b);
    xs.push(36 + b * 264);
    yG.push(yScale(g));
    yL.push(yScale(1 / g));
  }
  const curX = 36 + beta * 264;
  const curYG = yScale(gamma);
  const curYL = yScale(invGamma);
  const yOne = yScale(1.0); // 118

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>相对速率 β = v/c = {beta.toFixed(2)}，γ = {gamma.toFixed(2)}，动尺缩短至 {(invGamma * 100).toFixed(0)}%</span>
          <input type="range" min={0.05} max={0.99} step={0.01} value={beta} onChange={(e) => setBeta(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="长度收缩与时间膨胀对比示意">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <text x="18" y="24" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">沿运动方向动尺收缩，垂直方向不变</text>
          <rect x="40" y="36" width="204" height="20" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="1.8" />
          <text x="142" y="50" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">静止原长 l₀</text>
          <rect x="40" y="68" width={Math.max(4, 204 * invGamma)} height="20" fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2" />
          <text x="304" y="82" textAnchor="end" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">
            动长 l = {invGamma.toFixed(2)} l₀
          </text>
          <text x="18" y="118" fontSize="11" fontFamily={FONT} fill="var(--vis-green)" fontWeight="600">
            动钟时间延缓：Δt = {gamma.toFixed(2)} Δτ
          </text>
          <rect x="40" y="128" width="64" height="12" fill="var(--vis-blue)" />
          <text x="110" y="138" fontSize="9.8" fontFamily={FONT} fill="var(--vis-blue)">原时 Δτ</text>
          <rect x="40" y="148" width={Math.min(254, 64 * gamma)} height="12" fill="var(--vis-green)" />
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="洛伦兹因子与收缩比曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="152" x2="306" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="156" stroke="var(--vis-ink)" strokeWidth="1.2" />
          {/* Unified 1.0 reference line where both curves meet at beta = 0 */}
          <line x1="36" y1={yOne} x2="304" y2={yOne} stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="3 3" />
          <text x="32" y={yOne + 3} textAnchor="end" fontSize="9.8" fontFamily={MATH} fill="var(--vis-ink-2)">1.0</text>
          <line x1={curX} y1="24" x2={curX} y2="152" stroke="var(--vis-amber)" strokeWidth="1.3" strokeDasharray="3 2" />
          <polyline points={polyPoints(xs, yG)} fill="none" stroke="var(--vis-crimson)" strokeWidth="2.4" />
          <polyline points={polyPoints(xs, yL)} fill="none" stroke="var(--vis-blue)" strokeWidth="2" strokeDasharray="5 3" />
          <circle cx="36" cy={yOne} r="3.2" fill="var(--vis-ink)" />
          <circle cx={curX} cy={curYG} r="4" fill="var(--vis-crimson)" />
          <circle cx={curX} cy={curYL} r="4" fill="var(--vis-blue)" />
          <text x="44" y="34" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">红实线：时间膨胀 γ(β) ≥ 1</text>
          <text x="44" y="50" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)">蓝虚线：长度收缩 1/γ(β) ≤ 1</text>
          <text x="300" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">v/c</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch15-2: Velocity Addition & Relativistic Doppler ==================== */
function Ch15VelDopplerVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'velocity' | 'doppler'>(spec.subMode === 'doppler' ? 'doppler' : 'velocity');
  const [beta, setBeta] = useState<number>(Math.min(0.95, Math.max(0.1, spec.params.beta ?? 0.6)));

  const uRel = (beta + beta) / (1 + beta * beta);
  const dopRed = Math.sqrt((1 - beta) / (1 + beta));
  const dopBlue = Math.sqrt((1 + beta) / (1 - beta));
  const dopTrans = Math.sqrt(1 - beta * beta);

  // Unified bar scale: 105 px/c starting at x = 96; speed of light c line at x = 201
  const barX0 = 96;
  const pxPerC = 105;
  const cLineX = barX0 + pxPerC; // 201
  const galW = Math.min(212, beta * 2 * pxPerC);
  const relW = uRel * pxPerC;

  // Doppler right-plot curves (y in [0, 3.2] mapped to [150, 28])
  const dMapY = (val: number) => 150 - Math.min(3.2, val) * 38;
  const dopBluePts = Array.from({ length: 60 }, (_, i) => {
    const b = (i / 59) * 0.95;
    return `${(36 + b * 264).toFixed(1)},${dMapY(Math.sqrt((1 + b) / (1 - b))).toFixed(1)}`;
  }).join(' ');
  const dopRedPts = Array.from({ length: 60 }, (_, i) => {
    const b = (i / 59) * 0.95;
    return `${(36 + b * 264).toFixed(1)},${dMapY(Math.sqrt((1 - b) / (1 + b))).toFixed(1)}`;
  }).join(' ');
  const dopTransPts = Array.from({ length: 60 }, (_, i) => {
    const b = (i / 59) * 0.95;
    return `${(36 + b * 264).toFixed(1)},${dMapY(Math.sqrt(1 - b * b)).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'velocity' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('velocity')}>相对论速度合成</button>
          <button type="button" className={mode === 'doppler' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('doppler')}>相对论多普勒频移</button>
        </div>
        <label className="qvis-slider">
          <span>速率 β = v/c = {beta.toFixed(2)}</span>
          <input type="range" min={0.1} max={0.95} step={0.05} value={beta} onChange={(e) => setBeta(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="速度合成与多普勒对比图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'velocity' ? (
            <>
              <text x="16" y="26" fontSize="10.8" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">双飞船均以 v = {beta.toFixed(2)}c 迎面相对速率</text>
              <line x1={barX0} y1="42" x2={barX0} y2="150" stroke="var(--vis-ink)" strokeWidth="1" />
              <line x1={cLineX} y1="42" x2={cLineX} y2="152" stroke="var(--vis-crimson)" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x={cLineX} y="166" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">光速 c 标尺</text>
              <text x="16" y="64" fontSize="10.5" fontFamily={FONT} fill="var(--vis-muted)">伽利略 2v</text>
              <rect x={barX0} y="52" width={galW} height="16" fill="var(--vis-muted)" opacity="0.58" />
              <text x={barX0} y="84" fontSize="10.2" fontFamily={FONT} fill="var(--vis-muted)">{(2 * beta).toFixed(2)} c 越过光速红线，违背光速极限</text>
              <text x="16" y="114" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">洛伦兹 u</text>
              <rect x={barX0} y="102" width={relW} height="16" fill="var(--vis-blue)" />
              <text x={barX0} y="134" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">u = 2v/(1+v²/c²) = {uRel.toFixed(3)} c &lt; c</text>
            </>
          ) : (
            <>
              <text x="16" y="24" fontSize="10.8" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">频率比 ν/ν₀ 随相对速率 β = {beta.toFixed(2)}</text>
              {[
                { label: '纵向远离红移', v: dopRed, col: 'var(--vis-crimson)', raw: dopRed },
                { label: '横向垂直红移', v: dopTrans, col: 'var(--vis-amber)', raw: dopTrans },
                { label: '静止固有频率', v: 1.0, col: 'var(--vis-muted)', raw: 1.0 },
                { label: '纵向靠近蓝移', v: Math.min(2.6, dopBlue), col: 'var(--vis-blue)', raw: dopBlue },
              ].map((row, idx) => (
                <g key={row.label} transform={`translate(16, ${40 + idx * 32})`}>
                  <text x="0" y="14" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">{row.label}</text>
                  <rect x="86" y="3" width={Math.min(148, row.v * 56)} height="14" fill={row.col} />
                  <text x="292" y="14" textAnchor="end" fontSize="10.2" fontFamily={FONT} fill={row.col} fontWeight="700">
                    {row.raw.toFixed(2)} ν₀
                  </text>
                </g>
              ))}
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="速度合成曲线或多普勒频移曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          {mode === 'velocity' ? (
            <>
              <line x1="36" y1="40" x2="302" y2="40" stroke="var(--vis-crimson)" strokeWidth="1.2" strokeDasharray="4 3" />
              <polyline
                points={Array.from({ length: 61 }, (_, i) => {
                  const b = (i / 60) * 0.99;
                  const u = (2 * b) / (1 + b * b);
                  return `${(36 + b * 264).toFixed(1)},${(150 - u * 110).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="var(--vis-blue)"
                strokeWidth="2.4"
              />
              <circle cx={36 + beta * 264} cy={150 - uRel * 110} r="4.5" fill="var(--vis-crimson)" />
              <text x="44" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">上限：光速 c</text>
              <text x="118" y="106" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">相对论合成曲线始终低于 c</text>
              <text x="300" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">v/c</text>
            </>
          ) : (
            <>
              <line x1="36" y1={dMapY(1)} x2="302" y2={dMapY(1)} stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="3 3" />
              <line x1={36 + beta * 264} y1="24" x2={36 + beta * 264} y2="150" stroke="var(--vis-ink-2)" strokeWidth="1.1" strokeDasharray="3 2" />
              <polyline points={dopBluePts} fill="none" stroke="var(--vis-blue)" strokeWidth="2.2" />
              <polyline points={dopTransPts} fill="none" stroke="var(--vis-amber)" strokeWidth="1.8" strokeDasharray="4 2" />
              <polyline points={dopRedPts} fill="none" stroke="var(--vis-crimson)" strokeWidth="2.2" />
              <circle cx={36 + beta * 264} cy={dMapY(dopBlue)} r="3.8" fill="var(--vis-blue)" />
              <circle cx={36 + beta * 264} cy={dMapY(dopTrans)} r="3.8" fill="var(--vis-amber)" />
              <circle cx={36 + beta * 264} cy={dMapY(dopRed)} r="3.8" fill="var(--vis-crimson)" />
              <text x="44" y="32" fontSize="10" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">蓝线：纵向蓝移</text>
              <text x="44" y="47" fontSize="10" fontFamily={FONT} fill="var(--vis-amber)">橙虚线：横向红移</text>
              <text x="44" y="62" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)">红线：纵向红移</text>
              <text x="300" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">v/c</text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch15-3: Relativistic Energy-Momentum Triangle ==================== */
function Ch15EnergyMomentumVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [beta, setBeta] = useState<number>(Math.min(0.99, Math.max(0.1, spec.params.beta ?? 0.8)));
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const ekRel = gamma - 1;
  const ekCl = 0.5 * beta * beta;
  const pcRatio = gamma * beta;

  // Strictly proportional uniform scaling across ALL beta up to 0.99
  const scale = Math.min(130, 108 / Math.max(0.4, pcRatio), 145 / Math.max(1, gamma));
  const baseW = 1.0 * scale;
  const heightH = pcRatio * scale;
  const x0 = 56;
  const y0 = 144;
  const xRight = x0 + baseW;
  const yTop = y0 - heightH;
  const sq = Math.min(8, baseW * 0.4, heightH * 0.4);
  const curBetaX = 36 + beta * 264;
  const curRelY = 150 - (Math.min(3.5, ekRel) / 3.5) * 116;
  const curClY = 150 - (ekCl / 3.5) * 116;

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>β = v/c = {beta.toFixed(2)}，γ = {gamma.toFixed(2)}，相对论动能 E_k = {ekRel.toFixed(2)} m₀c²，经典动能 = {ekCl.toFixed(2)} m₀c²</span>
          <input type="range" min={0.1} max={0.99} step={0.01} value={beta} onChange={(e) => setBeta(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="能量动量直角三角形">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <polygon
            points={`${x0},${y0} ${xRight.toFixed(1)},${y0} ${xRight.toFixed(1)},${yTop.toFixed(1)}`}
            fill="var(--vis-blue-soft)"
            stroke="var(--vis-blue)"
            strokeWidth="2.2"
          />
          {sq >= 3 && (
            <polyline
              points={`${(xRight - sq).toFixed(1)},${y0} ${(xRight - sq).toFixed(1)},${(y0 - sq).toFixed(1)} ${xRight.toFixed(1)},${(y0 - sq).toFixed(1)}`}
              fill="none"
              stroke="var(--vis-blue)"
              strokeWidth="1.2"
            />
          )}
          <text x={x0} y="162" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)">底边：静能 m₀c²</text>
          <text x={Math.min(204, xRight + 8)} y={Math.max(46, Math.min(136, y0 - heightH / 2))} fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">
            pc = {pcRatio.toFixed(2)} m₀c²
          </text>
          <text x="16" y="42" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">
            斜边 E = {gamma.toFixed(2)} m₀c²
          </text>
          <text x="16" y="22" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">勾股恒等式：E² = (pc)² + (m₀c²)²</text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="相对论动能与经典动能分叉曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1={curBetaX} y1="24" x2={curBetaX} y2="150" stroke="var(--vis-amber)" strokeWidth="1.2" strokeDasharray="3 2" />
          <polyline
            points={Array.from({ length: 70 }, (_, i) => {
              const b = (i / 69) * 0.99;
              const y = Math.min(3.5, 1 / Math.sqrt(1 - b * b) - 1);
              return `${(36 + b * 264).toFixed(1)},${(150 - (y / 3.5) * 116).toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="var(--vis-crimson)"
            strokeWidth="2.4"
          />
          <polyline
            points={Array.from({ length: 70 }, (_, i) => {
              const b = (i / 69) * 0.99;
              const y = 0.5 * b * b;
              return `${(36 + b * 264).toFixed(1)},${(150 - (y / 3.5) * 116).toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="var(--vis-muted)"
            strokeWidth="1.8"
            strokeDasharray="4 3"
          />
          <circle cx={curBetaX} cy={curRelY} r="4.2" fill="var(--vis-crimson)" />
          <circle cx={curBetaX} cy={curClY} r="3.6" fill="var(--vis-muted)" />
          <text x="44" y="34" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">红实线：相对论动能 (γ - 1)m₀c²</text>
          <text x="44" y="50" fontSize="10.2" fontFamily={FONT} fill="var(--vis-muted)">灰虚线：经典动能 ½ m₀v²</text>
          <text x="300" y="166" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">v/c</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-1: Blackbody & Photoelectric ==================== */
function Ch16BlackbodyPhotoVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'photo' | 'blackbody'>(spec.subMode === 'blackbody' ? 'blackbody' : 'photo');
  const [ratio, setRatio] = useState<number>(1.6);

  // Strictly collinear photoelectric curve: x(nu) = 36 + nu * 96, y(nu) = 126 - (nu - 1) * 44
  const nuX = (nu: number) => 36 + nu * 96;
  const nuY = (nu: number) => 126 - (nu - 1) * 44;
  const xCurPhoto = nuX(ratio);
  const yCurPhoto = ratio >= 1 ? nuY(ratio) : 126;

  // Smooth unclipped Planck spectra with c2 = 4.2 over lambda in [0.08, 3.2]
  const c2 = 4.2;
  const temps = [1.0, 1.4, ratio];
  const planckVal = (lam: number, t: number) => {
    const expo = c2 / (lam * t);
    if (expo > 60) return 0;
    return 1 / (Math.pow(lam, 5) * (Math.exp(expo) - 1));
  };
  let maxPlanck = 1e-6;
  const lamGrid = Array.from({ length: 90 }, (_, i) => 0.08 + (i / 89) * 3.12);
  for (const t of temps) {
    for (const l of lamGrid) {
      const v = planckVal(l, t);
      if (v > maxPlanck) maxPlanck = v;
    }
  }
  const lamToX = (l: number) => 36 + ((l - 0.08) / 3.12) * 264;
  const valToY = (v: number) => 144 - (v / maxPlanck) * 100;
  const wienPeaks = temps.map((t) => {
    const lm = c2 / (4.96511 * t);
    const pv = planckVal(lm, t);
    return { t, x: lamToX(lm), y: valToY(pv) };
  });

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'photo' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('photo')}>光电效应与遏止电压</button>
          <button type="button" className={mode === 'blackbody' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('blackbody')}>黑体辐射与维恩位移</button>
        </div>
        <label className="qvis-slider">
          <span>
            {mode === 'photo' ? `入射光频率 ν/ν₀ = ${ratio.toFixed(2)}` : `黑体绝对温度 T/T₀ = ${ratio.toFixed(2)}`}
          </span>
          <input type="range" min={0.6} max={2.4} step={0.1} value={ratio} onChange={(e) => setRatio(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="光电效应与黑体辐射曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'photo' ? (
            <>
              <line x1="36" y1="126" x2="304" y2="126" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="36" y1="20" x2="36" y2="174" stroke="var(--vis-ink)" strokeWidth="1.2" />
              {/* Strictly collinear dashed (0..1) and solid (1..2.6) segments with identical slope -44/96 */}
              <line x1={nuX(0)} y1={nuY(0)} x2={nuX(1)} y2={nuY(1)} stroke="var(--vis-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
              <line x1={nuX(1)} y1={nuY(1)} x2={nuX(2.6)} y2={nuY(2.6)} stroke="var(--vis-blue)" strokeWidth="2.5" />
              <line x1={xCurPhoto} y1="48" x2={xCurPhoto} y2="126" stroke="var(--vis-amber)" strokeWidth="1.2" strokeDasharray="3 2" />
              <circle cx={nuX(1)} cy={nuY(1)} r="4" fill="var(--vis-crimson)" />
              <circle cx={xCurPhoto} cy={yCurPhoto} r="4.5" fill={ratio >= 1 ? 'var(--vis-green)' : 'var(--vis-crimson)'} />
              <text x={nuX(1)} y="142" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">红限 ν₀</text>
              <text x="42" y="172" fontSize="10" fontFamily={MATH} fill="var(--vis-ink-2)">-A</text>
              <text x="300" y="142" textAnchor="end" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">ν</text>
              <text x="44" y="28" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">E_k = hν - A，斜率恒为普朗克常量 h</text>
              <text x="44" y="44" fontSize="10" fontFamily={FONT} fill={ratio >= 1 ? 'var(--vis-green)' : 'var(--vis-crimson)'}>
                {ratio >= 1 ? `ν > ν₀：逸出光电子，E_k = ${(ratio - 1).toFixed(2)} A` : 'ν < ν₀：无论光强多大均不产生光电效应'}
              </text>
            </>
          ) : (
            <>
              <line x1="36" y1="144" x2="304" y2="144" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="36" y1="22" x2="36" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
              {temps.map((t, idx) => {
                const pts = lamGrid
                  .map((l) => `${lamToX(l).toFixed(1)},${valToY(planckVal(l, t)).toFixed(1)}`)
                  .join(' ');
                const col = idx === 2 ? 'var(--vis-crimson)' : idx === 1 ? 'var(--vis-blue)' : 'var(--vis-muted)';
                return <polyline key={idx} points={pts} fill="none" stroke={col} strokeWidth={idx === 2 ? 2.5 : 1.5} />;
              })}
              {wienPeaks.map((pk, idx) => (
                <circle
                  key={idx}
                  cx={pk.x}
                  cy={pk.y}
                  r={idx === 2 ? 4.2 : 3}
                  fill={idx === 2 ? 'var(--vis-crimson)' : idx === 1 ? 'var(--vis-blue)' : 'var(--vis-muted)'}
                />
              ))}
              <text x="44" y="32" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">升温峰值左移蓝移，总辐射按 T⁴ 激增</text>
              <text x="300" y="160" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">λ</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="光强与频率效应对照">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'photo' ? (
            <>
              <line x1="36" y1="144" x2="300" y2="144" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="120" y1="24" x2="120" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <path d="M 62 144 C 92 142, 114 96, 178 96 L 294 96" fill="none" stroke="var(--vis-blue)" strokeWidth="2.2" />
              <path d="M 62 144 C 98 138, 120 52, 182 52 L 294 52" fill="none" stroke="var(--vis-crimson)" strokeWidth="2.2" />
              <text x="128" y="30" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)" fontWeight="700">I</text>
              <text x="296" y="160" textAnchor="end" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)" fontWeight="700">U</text>
              <text x="36" y="162" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)">-U_a 同频率不变</text>
              <text x="186" y="44" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)">强光：饱和电流大</text>
              <text x="186" y="88" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)">弱光：饱和电流小</text>
            </>
          ) : (
            <>
              <text x="20" y="34" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">温度放大 {ratio.toFixed(1)} 倍时的定量缩放</text>
              <text x="20" y="68" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">
                总辐出度 M_B ∝ T⁴：变为 {(Math.pow(ratio, 4)).toFixed(2)} 倍
              </text>
              <text x="20" y="102" fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">
                峰值波长 λ_m ∝ 1/T：变为 {(1 / ratio).toFixed(2)} 倍
              </text>
              <text x="20" y="138" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">普朗克能量子假设 ε = hν 彻底消除紫外灾难</text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-2: Compton Scattering ==================== */
function Ch16ComptonVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [phi, setPhi] = useState<number>(spec.params.angleDeg ?? 90);
  const rad = (phi * Math.PI) / 180;
  const dLam = 2.426 * (1 - Math.cos(rad));
  const sx = 152 + 80 * Math.cos(-rad);
  const sy = 90 + 80 * Math.sin(-rad);
  // Recoil electron momentum scales with sin(phi/2) -> strictly 0 at phi = 0°
  const eLen = 74 * Math.sin(rad / 2);
  const thetaRad = ((180 - phi) / 2) * (Math.PI / 180);
  const ex = 152 + eLen * Math.cos(thetaRad);
  const ey = 90 + eLen * Math.sin(thetaRad);

  // Small arc path for scattering angle phi
  const arcR = 26;
  const phiArcX = 152 + arcR * Math.cos(-rad);
  const phiArcY = 90 + arcR * Math.sin(-rad);

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>散射角 φ = {phi}°，波长偏移 Δλ = {dLam.toFixed(3)} pm，最大 4.852 pm</span>
          <input type="range" min={0} max={180} step={15} value={phi} onChange={(e) => setPhi(parseInt(e.target.value, 10))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="康普顿散射碰撞动量矢量图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <ArrowLine x1={26} y1={90} x2={146} y2={90} stroke="var(--vis-blue)" strokeWidth={2.4} headSize={7.5} />
          <line x1="152" y1="90" x2="294" y2="90" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
          <ArrowLine x1={152} y1={90} x2={sx} y2={sy} stroke="var(--vis-crimson)" strokeWidth={2.4} headSize={7.5} />
          {eLen > 2 && (
            <ArrowLine x1={152} y1={90} x2={ex} y2={ey} stroke="var(--vis-green)" strokeWidth={2.4} headSize={7.5} />
          )}
          {phi > 0 && phi < 180 && (
            <>
              <path
                d={`M ${152 + arcR} 90 A ${arcR} ${arcR} 0 0 0 ${phiArcX.toFixed(1)} ${phiArcY.toFixed(1)}`}
                fill="none"
                stroke="var(--vis-crimson)"
                strokeWidth="1.2"
              />
              <text x="184" y="76" fontSize="9.8" fontFamily={MATH} fontStyle="italic" fill="var(--vis-crimson)">φ</text>
              <path
                d={`M ${152 + 22} 90 A 22 22 0 0 1 ${(152 + 22 * Math.cos(thetaRad)).toFixed(1)} ${(90 + 22 * Math.sin(thetaRad)).toFixed(1)}`}
                fill="none"
                stroke="var(--vis-green)"
                strokeWidth="1.2"
              />
              <text x="180" y="108" fontSize="9.8" fontFamily={MATH} fontStyle="italic" fill="var(--vis-green)">θ</text>
            </>
          )}
          <circle cx="152" cy="90" r="4.8" fill="var(--vis-ink)" />
          <text x="26" y="76" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)">入射光子 hν/c</text>
          <text
            x={phi >= 135 ? 26 : Math.min(206, sx + 4)}
            y={phi >= 135 ? 116 : Math.max(22, sy - 6)}
            fontSize="10.2"
            fontFamily={FONT}
            fill="var(--vis-crimson)"
          >
            {"散射光子 λ' φ=" + phi + '°'}
          </text>
          {eLen > 2 ? (
            <text x={Math.min(234, ex + 4)} y={Math.min(168, ey + 12)} fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)">反冲电子 p</text>
          ) : (
            <text x="160" y="162" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)">φ = 0° 前向透射，电子反冲动量 p = 0</text>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="康普顿波长偏移曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <polyline
            points={Array.from({ length: 61 }, (_, i) => {
              const a = (i / 60) * Math.PI;
              const y = (1 - Math.cos(a)) / 2;
              return `${(36 + (i / 60) * 260).toFixed(1)},${(150 - y * 114).toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="var(--vis-crimson)"
            strokeWidth="2.4"
          />
          <circle cx={36 + (phi / 180) * 260} cy={150 - ((1 - Math.cos(rad)) / 2) * 114} r="5" fill="var(--vis-blue)" />
          <text x="44" y="34" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">Δλ = λ_C(1 - cosφ)，180° 达 2λ_C</text>
          <text x="152" y="166" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">90° 为 λ_C</text>
          <text x="276" y="166" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)">180°</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-3: Bohr Hydrogen Levels & Transitions ==================== */
function Ch16BohrVisual({ spec }: { spec: QuestionVisualSpec }) {
  const initFrom = Math.min(6, Math.max(1, spec.params.nFrom ?? 3));
  const initTo = Math.min(6, Math.max(1, spec.params.nTo ?? (initFrom > 2 ? 2 : 1)));
  const [nFrom, setNFrom] = useState<number>(initFrom);
  const [nTo, setNTo] = useState<number>(initTo === initFrom ? (initFrom > 1 ? 1 : 2) : initTo);

  const isEmission = nFrom > nTo;
  const hi = Math.max(nFrom, nTo);
  const lo = Math.min(nFrom, nTo);
  const dE = 13.6 * (1 / (lo * lo) - 1 / (hi * hi));
  const lamNm = 1240 / dE;

  // Proportional spacing: n=1..2 is 92 px (10.2 eV) >> n=2..inf is 64 px (3.4 eV), supporting n=1..6
  const levels = [
    { n: 1, y: 168, e: '-13.60 eV' },
    { n: 2, y: 76, e: '-3.40 eV' },
    { n: 3, y: 55, e: '-1.51 eV' },
    { n: 4, y: 43, e: '-0.85 eV' },
    { n: 5, y: 32, e: '-0.54 eV' },
    { n: 6, y: 22, e: '-0.38 eV' },
  ];
  const yFrom = levels.find((l) => l.n === nFrom)?.y ?? 55;
  const yTo = levels.find((l) => l.n === nTo)?.y ?? 76;
  const arrowCol = isEmission ? 'var(--vis-crimson)' : 'var(--vis-green)';

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          {[
            [2, 1, '赖曼 2 至 1'],
            [3, 2, '巴耳末 3 至 2'],
            [6, 2, '巴耳末 6 至 2'],
            [1, 3, '吸收 1 至 3'],
          ].map(([a, b, lbl]) => (
            <button
              key={String(lbl)}
              type="button"
              className={nFrom === a && nTo === b ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'}
              onClick={() => {
                setNFrom(Number(a));
                setNTo(Number(b));
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
        <span className="qvis-readout">
          {isEmission ? '发射光子' : '吸收光子'} ΔE = {dE.toFixed(2)} eV，λ ≈ {lamNm.toFixed(0)} nm
        </span>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="氢原子玻尔能级阶梯与跃迁图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="40" y1="12" x2="238" y2="12" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
          <text x="244" y="15" fontSize="9.2" fontFamily={FONT} fill="var(--vis-muted)">0 eV 电离</text>
          {levels.map((lv) => (
            <g key={lv.n}>
              <line
                x1="40"
                y1={lv.y}
                x2="238"
                y2={lv.y}
                stroke={lv.n === nFrom || lv.n === nTo ? 'var(--vis-blue)' : 'var(--vis-ink-2)'}
                strokeWidth={lv.n === nFrom || lv.n === nTo ? 2.2 : 1.15}
              />
              <text x="12" y={lv.y + 3} fontSize="9.4" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">n={lv.n}</text>
              <text x="244" y={lv.y + 3} fontSize="9.2" fontFamily={FONT} fill="var(--vis-ink-2)">{lv.e}</text>
            </g>
          ))}
          <ArrowLine x1={136} y1={yFrom} x2={136} y2={yTo} stroke={arrowCol} strokeWidth={2.8} headSize={8.5} />
          <text x="148" y={(yFrom + yTo) / 2 + 4} fontSize="10.2" fontFamily={FONT} fill={arrowCol} fontWeight="700">
            {isEmission ? `发射 ${dE.toFixed(2)} eV` : `吸收 ${dE.toFixed(2)} eV`}
          </text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="玻尔驻波轨道与线系波段">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <circle cx="96" cy="90" r="46" fill="none" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="3 3" />
          <polyline
            points={Array.from({ length: 121 }, (_, i) => {
              const a = (i / 120) * 2 * Math.PI;
              const r = 46 + 6 * Math.sin(hi * a);
              return `${(96 + r * Math.cos(a)).toFixed(1)},${(90 + r * Math.sin(a)).toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="var(--vis-blue)"
            strokeWidth="2.2"
          />
          <circle cx="96" cy="90" r="4" fill="var(--vis-crimson)" />
          <text x="164" y="46" fontSize="10.8" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">驻波条件 2πr = nλ</text>
          <text x="164" y="70" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)">高态 n = {hi} 节完整波</text>
          <text x="164" y="94" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">赖曼系 k=1：紫外</text>
          <text x="164" y="114" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)">巴耳末 k=2：可见光</text>
          <text x="164" y="134" fontSize="10.2" fontFamily={FONT} fill="var(--vis-amber)">帕邢系 k=3：红外</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-4: Wave Packet Uncertainty & de Broglie ==================== */
function Ch16WaveUncertaintyVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'uncertainty' | 'debroglie'>(
    spec.subMode === 'debroglie' ? 'debroglie' : 'uncertainty',
  );
  const [dx, setDx] = useState<number>(0.85);
  const [uVolt, setUVolt] = useState<number>(100);
  const dp = 1 / dx;
  // Electron non-relativistic de Broglie wavelength: lambda(nm) = 1.2264 / sqrt(U)
  const lamNm = 1.2264 / Math.sqrt(uVolt);

  // Normalized Gaussian peak height scales as 1/sigma so area stays conserved
  const buildNormGauss = (sigma: number) => {
    const peakH = Math.min(108, 42 / sigma);
    const pts = Array.from({ length: 81 }, (_, i) => {
      const u = (i / 80 - 0.5) * 6;
      const y = Math.exp(-(u * u) / (2 * sigma * sigma));
      return `${(30 + (i / 80) * 260).toFixed(1)},${(148 - y * peakH).toFixed(1)}`;
    });
    return `30.0,148.0 ${pts.join(' ')} 290.0,148.0`;
  };

  // Visual matter wave whose spatial wavelength scales directly with lamNm
  const waveCycles = Math.max(1.5, Math.min(9, 1.0 / lamNm * 0.48));
  const wavePts = Array.from({ length: 100 }, (_, i) => {
    const u = i / 99;
    const x = 96 + u * 204;
    const y = 92 - Math.sin(u * waveCycles * 2 * Math.PI) * 32;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const lamPx = 204 / waveCycles;

  // lambda(U) curve for U in [10, 500] V
  const lamCurvePts = Array.from({ length: 70 }, (_, i) => {
    const u = 10 + (i / 69) * 490;
    const lm = 1.2264 / Math.sqrt(u); // max 0.388 nm at 10V
    return `${(36 + ((u - 10) / 490) * 264).toFixed(1)},${(150 - (lm / 0.42) * 116).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'uncertainty' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('uncertainty')}>海森堡不确定关系</button>
          <button type="button" className={mode === 'debroglie' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('debroglie')}>德布罗意物质波</button>
        </div>
        {mode === 'uncertainty' ? (
          <label className="qvis-slider">
            <span>波包宽度 Δx = {dx.toFixed(2)}，动量展宽 Δp ∝ 1/Δx = {dp.toFixed(2)}</span>
            <input type="range" min={0.4} max={2.0} step={0.05} value={dx} onChange={(e) => setDx(parseFloat(e.target.value))} />
          </label>
        ) : (
          <label className="qvis-slider">
            <span>电子加速电压 U = {uVolt} V，波长 λ = {lamNm.toFixed(3)} nm</span>
            <input type="range" min={10} max={500} step={10} value={uVolt} onChange={(e) => setUVolt(parseInt(e.target.value, 10))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        {mode === 'uncertainty' ? (
          <>
            <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="位置空间波包分布">
              <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
              <line x1="26" y1="148" x2="296" y2="148" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <polyline points={buildNormGauss(dx * 0.55)} fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="2.2" />
              <text x="160" y="24" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">位置分布 |ψ(x)|²：变窄时峰高按 1/σ 升高</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">Δx = {dx.toFixed(2)}，总面积归一化为 1</text>
            </svg>

            <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="动量空间波包分布">
              <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
              <line x1="26" y1="148" x2="296" y2="148" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <polyline points={buildNormGauss(Math.min(1.6, dp * 0.48))} fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2.2" />
              <text x="160" y="24" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">动量分布 |φ(p)|²：同步反向展宽压低</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">Δp = {dp.toFixed(2)}，Δx·Δp ≥ ħ/2</text>
            </svg>
          </>
        ) : (
          <>
            <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="电子加速与德布罗意物质波示意图">
              <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
              <rect x="20" y="48" width="10" height="88" fill="var(--vis-blue)" />
              <rect x="76" y="48" width="10" height="32" fill="var(--vis-crimson)" />
              <rect x="76" y="104" width="10" height="32" fill="var(--vis-crimson)" />
              <ArrowLine x1={34} y1={92} x2={72} y2={92} stroke="var(--vis-amber)" strokeWidth={2} headSize={6.5} />
              <text x="53" y="42" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-amber)" fontWeight="700">加速 U</text>
              <line x1="94" y1="92" x2="304" y2="92" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="3 3" />
              <polyline points={wavePts} fill="none" stroke="var(--vis-blue)" strokeWidth="2.3" />
              {/* Wavelength crest-to-crest bracket */}
              <line x1={96 + lamPx * 0.25} y1="48" x2={96 + lamPx * 1.25} y2="48" stroke="var(--vis-crimson)" strokeWidth="1.6" />
              <text x={96 + lamPx * 0.75} y="42" textAnchor="middle" fontSize="10.2" fontFamily={MATH} fontStyle="italic" fill="var(--vis-crimson)" fontWeight="700">λ</text>
              <text x="160" y="22" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">德布罗意波 λ = h / p = h / √(2meU)</text>
              <text x="160" y="166" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">加速电压越高动量越大，物质波波长越短</text>
            </svg>

            <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="德布罗意波长随加速电压变化曲线">
              <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
              <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <polyline points={lamCurvePts} fill="none" stroke="var(--vis-crimson)" strokeWidth="2.4" />
              <circle
                cx={36 + ((uVolt - 10) / 490) * 264}
                cy={150 - (lamNm / 0.42) * 116}
                r="4.8"
                fill="var(--vis-blue)"
              />
              <text x="44" y="34" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">λ(U) ≈ 1.226 / √U nm</text>
              <text x="128" y="84" fontSize="10" fontFamily={FONT} fill="var(--vis-blue)">100 V 处 λ ≈ 0.123 nm</text>
              <text x="128" y="100" fontSize="9.8" fontFamily={FONT} fill="var(--vis-ink-2)">与晶体点阵间距同量级，可衍射</text>
              <text x="300" y="166" textAnchor="end" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">U (V)</text>
            </svg>
          </>
        )}
      </div>
    </div>
  );
}

/* ==================== Ch16-5: 1D Well, Tunneling & Harmonic Oscillator ==================== */
function Ch16WellTunnelOscVisual({ spec }: { spec: QuestionVisualSpec }) {
  const init = spec.subMode === 'tunnel' || spec.subMode === 'oscillator' ? spec.subMode : 'well';
  const [mode, setMode] = useState<'well' | 'tunnel' | 'oscillator'>(init);
  const [nVal, setNVal] = useState<number>(Math.min(4, Math.max(1, spec.params.nLevel ?? 2)));
  const [barrierW, setBarrierW] = useState<number>(1.2);

  // Strictly continuous tunneling wave function at both walls bx0 and bx1 with true e^(-kappa*a) decay
  const bx0 = 122;
  const bx1 = bx0 + barrierW * 34;
  const tunnelPts = Array.from({ length: 160 }, (_, i) => {
    const x = 24 + (i / 159) * 272;
    let y = 0;
    if (x < bx0) {
      y = 24 * Math.cos((x - bx0) * 0.16);
    } else if (x <= bx1) {
      const d = (x - bx0) / (bx1 - bx0);
      y = 24 * Math.exp(-barrierW * d);
    } else {
      const amp = 24 * Math.exp(-barrierW);
      y = amp * Math.cos((x - bx1) * 0.16);
    }
    return `${x.toFixed(1)},${(102 - y).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'well' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('well')}>一维无限深势阱</button>
          <button type="button" className={mode === 'tunnel' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('tunnel')}>一维势垒隧穿</button>
          <button type="button" className={mode === 'oscillator' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('oscillator')}>一维线性谐振子</button>
        </div>
        {mode === 'well' ? (
          <label className="qvis-slider">
            <span>量子数 n = {nVal}，波腹 {nVal} 个，内节点 {nVal - 1} 个，E = {nVal * nVal} E₁</span>
            <input type="range" min={1} max={4} step={1} value={nVal} onChange={(e) => setNVal(parseInt(e.target.value, 10))} />
          </label>
        ) : mode === 'tunnel' ? (
          <label className="qvis-slider">
            <span>势垒参数 κa = {barrierW.toFixed(1)}，振幅衰减 e^(-κa) = {Math.exp(-barrierW).toFixed(2)}，透射 T ∝ e^(-2κa) = {Math.exp(-2 * barrierW).toFixed(3)}</span>
            <input type="range" min={0.4} max={2.4} step={0.2} value={barrierW} onChange={(e) => setBarrierW(parseFloat(e.target.value))} />
          </label>
        ) : null}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="一维量子束缚态与隧道效应波形图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'well' && (
            <>
              <line x1="48" y1="22" x2="48" y2="152" stroke="var(--vis-ink)" strokeWidth="2.4" />
              <line x1="272" y1="22" x2="272" y2="152" stroke="var(--vis-ink)" strokeWidth="2.4" />
              <line x1="48" y1="152" x2="272" y2="152" stroke="var(--vis-ink)" strokeWidth="1.6" />
              <line x1="48" y1="92" x2="272" y2="92" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="3 3" />
              <polyline
                points={Array.from({ length: 81 }, (_, i) => {
                  const u = i / 80;
                  return `${(48 + u * 224).toFixed(1)},${(92 - Math.sin(nVal * Math.PI * u) * 44).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="var(--vis-blue)"
                strokeWidth="2.2"
              />
              <text x="56" y="34" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">波函数 ψ_{nVal}(x) = √(2/a) sin({nVal}πx/a)</text>
              <text x="44" y="168" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">0</text>
              <text x="268" y="168" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink-2)">a</text>
            </>
          )}
          {mode === 'tunnel' && (
            <>
              <rect x={bx0} y="42" width={bx1 - bx0} height="110" fill="var(--vis-amber-soft)" stroke="var(--vis-amber)" strokeWidth="1.8" />
              <line x1="24" y1="152" x2="296" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="24" y1="102" x2="296" y2="102" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="3 3" />
              <polyline points={tunnelPts} fill="none" stroke="var(--vis-blue)" strokeWidth="2.3" />
              <text x={(bx0 + bx1) / 2} y="34" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-amber)" fontWeight="700">势垒 U₀ &gt; E</text>
              <text x="160" y="168" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">两壁波函数连续，垒内按 e^(-κx) 指数衰减</text>
            </>
          )}
          {mode === 'oscillator' && (
            <>
              <polyline
                points={Array.from({ length: 61 }, (_, i) => {
                  const u = (i / 60 - 0.5) * 2;
                  return `${(160 + u * 116).toFixed(1)},${(150 - u * u * 124).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="var(--vis-ink)"
                strokeWidth="2"
              />
              {[0, 1, 2, 3].map((k) => {
                // Bottom at y = 150, spacing = 28 px -> ground state at 150 - 14 = 136
                const y = 136 - k * 28;
                const half = Math.sqrt((150 - y) / 124) * 116;
                return (
                  <g key={k}>
                    <line x1={160 - half} y1={y} x2={160 + half} y2={y} stroke={k === 0 ? 'var(--vis-crimson)' : 'var(--vis-blue)'} strokeWidth="2" />
                    <text
                      x={k === 0 ? 160 + half + 6 : 160}
                      y={k === 0 ? y + 3 : y - 4}
                      textAnchor={k === 0 ? 'start' : 'middle'}
                      fontSize="9.8"
                      fontFamily={FONT}
                      fill={k === 0 ? 'var(--vis-crimson)' : 'var(--vis-blue)'}
                      fontWeight={k === 0 ? '700' : '600'}
                    >
                      n={k}: {k + 0.5}ħω
                    </text>
                  </g>
                );
              })}
              <text x="160" y="20" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">零点能 E₀ = ½ħω，相邻能级严格等距 ħω</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="概率密度或能级标度对比">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'well' ? (
            <>
              <line x1="48" y1="150" x2="272" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <polyline
                points={Array.from({ length: 81 }, (_, i) => {
                  const u = i / 80;
                  const s = Math.sin(nVal * Math.PI * u);
                  return `${(48 + u * 224).toFixed(1)},${(150 - s * s * 104).toFixed(1)}`;
                }).join(' ')}
                fill="var(--vis-crimson-soft)"
                stroke="var(--vis-crimson)"
                strokeWidth="2.3"
              />
              <text x="160" y="28" textAnchor="middle" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">概率密度 |ψ_{nVal}(x)|²，总面积归一化为 1</text>
              <text x="160" y="168" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">能级按 n² 疏开：E₁ : E₂ : E₃ = 1 : 4 : 9</text>
            </>
          ) : (
            <>
              <text x="18" y="34" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">
                {mode === 'tunnel' ? '势垒透射系数影响因素' : '一维势阱与谐振子核心对比'}
              </text>
              <text x="18" y="68" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)">
                {mode === 'tunnel' ? '1. 势垒越宽 a 或越高 U₀-E，透射率呈指数骤降' : '1. 无限深势阱：n = 1, 2, 3…，E_n ∝ n² 越往上越疏'}
              </text>
              <text x="18" y="98" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)">
                {mode === 'tunnel' ? '2. 粒子质量 m 越小，电子越易穿透势垒' : '2. 线性谐振子：n = 0, 1, 2…，E_n = (n+½)ħω 等距'}
              </text>
              <text x="18" y="128" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)">
                {mode === 'tunnel' ? '3. 应用：扫描隧道显微镜 STM、α 衰变、隧道二极管' : '3. 两者基态能量均大于零，体现不确定关系零点能'}
              </text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-6: Operators, Space Quantization & Four Quantum Numbers ==================== */
function Ch16OperatorsQnumVisual({ spec }: { spec: QuestionVisualSpec }) {
  const init =
    spec.subMode === 'fermion' || spec.subMode === 'commutator' || spec.subMode === 'cone' || spec.subMode === 'qnum'
      ? spec.subMode
      : 'cone';
  const [mode, setMode] = useState<'cone' | 'qnum' | 'commutator' | 'fermion'>(init);
  const [lVal, setLVal] = useState<number>(Math.min(3, Math.max(1, spec.params.lQuantum ?? 2)));
  const [nShell, setNShell] = useState<number>(Math.min(4, Math.max(1, spec.params.nLevel ?? 3)));
  const Lmag = Math.sqrt(lVal * (lVal + 1));
  const mList = Array.from({ length: 2 * lVal + 1 }, (_, i) => lVal - i);

  const subLabels = ['s', 'p', 'd', 'f'];
  const allowedL = Array.from({ length: nShell }, (_, i) => i);

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'cone' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('cone')}>空间量子化</button>
          <button type="button" className={mode === 'qnum' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('qnum')}>四个量子数</button>
          <button type="button" className={mode === 'commutator' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('commutator')}>算符对易</button>
          <button type="button" className={mode === 'fermion' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('fermion')}>费米与玻色子</button>
        </div>
        {mode === 'cone' && (
          <label className="qvis-slider">
            <span>角量子数 l = {lVal}，|L| = √{lVal * (lVal + 1)} ħ，取向数 2l+1 = {2 * lVal + 1}</span>
            <input type="range" min={1} max={3} step={1} value={lVal} onChange={(e) => setLVal(parseInt(e.target.value, 10))} />
          </label>
        )}
        {mode === 'qnum' && (
          <label className="qvis-slider">
            <span>主量子数 n = {nShell}，允许 l = 0..{nShell - 1}，最大容纳 2n² = {2 * nShell * nShell} 电子</span>
            <input type="range" min={1} max={4} step={1} value={nShell} onChange={(e) => setNShell(parseInt(e.target.value, 10))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="量子力学空间量子化与量子数规则">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'cone' && (
            <>
              <ArrowLine x1={118} y1={162} x2={118} y2={18} stroke="var(--vis-ink)" strokeWidth={1.6} headSize={7} />
              <text x="126" y="26" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">z (B)</text>
              <circle cx="118" cy="90" r="56" fill="none" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="3 3" />
              {mList.map((m) => {
                const cosT = m / Lmag;
                const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
                const x2 = 118 + sinT * 56;
                const y2 = 90 - cosT * 56;
                return (
                  <g key={m}>
                    <ArrowLine x1={118} y1={90} x2={x2} y2={y2} stroke="var(--vis-blue)" strokeWidth={2} headSize={6.5} />
                    <line x1="118" y1={y2} x2={x2} y2={y2} stroke="var(--vis-crimson)" strokeWidth="1" strokeDasharray="3 2" />
                    <text x={x2 + 6} y={y2 + 3.5} fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)">m_l={m}</text>
                  </g>
                );
              })}
              <text x="200" y="166" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">L 永不完全平行 z 轴</text>
            </>
          )}
          {mode === 'qnum' && (
            <>
              <text x="16" y="24" fontSize="10.8" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">四个量子数合法取值规则 n = {nShell}</text>
              {[
                { sym: 'n', rng: `主量子数：n = ${nShell}`, desc: '定能量与主壳层', col: 'var(--vis-blue)' },
                { sym: 'l', rng: `角量子数：0 .. ${nShell - 1}`, desc: `支壳 ${allowedL.map((k) => subLabels[k]).join('/')}`, col: 'var(--vis-crimson)' },
                { sym: 'm_l', rng: '磁量子数：-l .. +l', desc: '空间 2l+1 取向', col: 'var(--vis-green)' },
                { sym: 'm_s', rng: '自旋：+½, -½', desc: '每轨道最多 2 电子', col: 'var(--vis-amber)' },
              ].map((row, idx) => (
                <g key={row.sym} transform={`translate(16, ${38 + idx * 33})`}>
                  <rect x="0" y="0" width="38" height="24" fill="var(--vis-surface-2)" stroke={row.col} />
                  <text x="19" y="16" textAnchor="middle" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill={row.col} fontWeight="700">{row.sym}</text>
                  <text x="46" y="16" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">{row.rng}</text>
                  <text x="292" y="16" textAnchor="end" fontSize="9.8" fontFamily={FONT} fill="var(--vis-ink-2)">{row.desc}</text>
                </g>
              ))}
            </>
          )}
          {mode === 'commutator' && (
            <>
              <text x="16" y="26" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">核心对易子判定表：等于 0 可同时精确测量</text>
              {[
                { pair: '[x, p_x]', res: 'iħ ≠ 0', ok: false },
                { pair: '[x, p_y]', res: '0 对易', ok: true },
                { pair: '[L_x, L_y]', res: 'iħ L_z ≠ 0', ok: false },
                { pair: '[L², L_z]', res: '0 对易', ok: true },
              ].map((row, idx) => (
                <g key={row.pair} transform={`translate(20, ${42 + idx * 32})`}>
                  <rect x="0" y="0" width="110" height="24" fill="var(--vis-surface-2)" stroke="var(--vis-border)" />
                  <text x="12" y="16" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">{row.pair}</text>
                  <rect x="118" y="0" width="160" height="24" fill={row.ok ? 'var(--vis-green-soft)' : 'var(--vis-crimson-soft)'} stroke={row.ok ? 'var(--vis-green)' : 'var(--vis-crimson)'} />
                  <text x="130" y="16" fontSize="11" fontFamily={FONT} fill={row.ok ? 'var(--vis-green)' : 'var(--vis-crimson)'} fontWeight="700">{row.res}</text>
                </g>
              ))}
            </>
          )}
          {mode === 'fermion' && (
            <>
              <text x="18" y="24" fontSize="10.8" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">费米子 半整数自旋</text>
              <text x="174" y="24" fontSize="10.8" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">玻色子 整数自旋</text>
              {[136, 98, 60].map((y, idx) => (
                <g key={y}>
                  <line x1="22" y1={y} x2="142" y2={y} stroke="var(--vis-ink)" strokeWidth="1.6" />
                  <circle cx="62" cy={y - 10} r="6.5" fill="var(--vis-crimson)" />
                  <text x="62" y={y - 6.5} textAnchor="middle" fontSize="9.5" fontFamily={FONT} fill="#FFFFFF" fontWeight="800">↑</text>
                  <circle cx="100" cy={y - 10} r="6.5" fill="var(--vis-crimson)" opacity="0.78" />
                  <text x="100" y={y - 6.5} textAnchor="middle" fontSize="9.5" fontFamily={FONT} fill="#FFFFFF" fontWeight="800">↓</text>
                  <line x1="176" y1={y} x2="296" y2={y} stroke="var(--vis-ink)" strokeWidth="1.6" />
                  {idx === 0 &&
                    [196, 214, 232, 250, 268].map((bx) => (
                      <circle key={bx} cx={bx} cy={y - 9} r="5.5" fill="var(--vis-blue)" />
                    ))}
                </g>
              ))}
              <text x="18" y="164" fontSize="9.8" fontFamily={FONT} fill="var(--vis-ink-2)">每轨道至多自旋反平行 2 电子</text>
              <text x="176" y="164" fontSize="9.8" fontFamily={FONT} fill="var(--vis-ink-2)">光子/⁴He：可同态凝聚</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="氢原子简并度与壳层最大电子数">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <text x="18" y="26" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">主壳层简并度对照：不计自旋 n² / 计自旋 2n²</text>
          {[
            { sh: 'K 壳 n=1', n2: 1, s2: 2 },
            { sh: 'L 壳 n=2', n2: 4, s2: 8 },
            { sh: 'M 壳 n=3', n2: 9, s2: 18 },
            { sh: 'N 壳 n=4', n2: 16, s2: 32 },
          ].map((row, idx) => (
            <g key={row.sh} transform={`translate(18, ${42 + idx * 32})`}>
              <text x="0" y="14" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink-2)">{row.sh}</text>
              <rect x="74" y="2" width={row.s2 * 4.8} height="15" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" />
              <rect x="74" y="2" width={row.n2 * 4.8} height="15" fill="var(--vis-blue)" />
              <text x="292" y="14" textAnchor="end" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">
                {row.n2} / {row.s2}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch17: Laser Population Inversion & Solid Band Structure ==================== */
function Ch17LaserBandVisual({ spec }: { spec: QuestionVisualSpec }) {
  const init = spec.subMode === 'laser' || spec.subMode === 'doping' ? spec.subMode : 'band';
  const [mode, setMode] = useState<'band' | 'doping' | 'laser'>(init);

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'band' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('band')}>导体/半导体/绝缘体能带</button>
          <button type="button" className={mode === 'doping' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('doping')}>N型/P型杂质能级</button>
          <button type="button" className={mode === 'laser' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('laser')}>激光粒子数反转</button>
        </div>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="固体能带与激光能级结构图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'band' && (
            <>
              {/* Conductor */}
              <rect x="24" y="38" width="68" height="54" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" />
              <rect x="24" y="80" width="68" height="60" fill="var(--vis-blue)" opacity="0.62" />
              <text x="58" y="62" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">导带</text>
              <text x="58" y="118" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="#FFFFFF" fontWeight="700">价带</text>
              <text x="58" y="160" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">导体 交叠</text>
              {/* Semiconductor */}
              <rect x="124" y="38" width="68" height="38" fill="var(--vis-green-soft)" stroke="var(--vis-green)" />
              <rect x="124" y="102" width="68" height="38" fill="var(--vis-green)" opacity="0.7" />
              <text x="158" y="60" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-green)" fontWeight="700">导带</text>
              <text x="158" y="125" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="#FFFFFF" fontWeight="700">价带</text>
              <text x="158" y="93" textAnchor="middle" fontSize="9.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">窄禁带 ~1eV</text>
              <text x="158" y="160" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">半导体</text>
              {/* Insulator */}
              <rect x="224" y="24" width="68" height="30" fill="var(--vis-surface-2)" stroke="var(--vis-muted)" />
              <rect x="224" y="112" width="68" height="28" fill="var(--vis-muted)" opacity="0.7" />
              <text x="258" y="43" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-ink-2)" fontWeight="700">导带</text>
              <text x="258" y="130" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="#FFFFFF" fontWeight="700">价带</text>
              <text x="258" y="88" textAnchor="middle" fontSize="9.5" fontFamily={FONT} fill="var(--vis-ink-2)">宽禁带 &gt;5eV</text>
              <text x="258" y="160" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">绝缘体</text>
            </>
          )}
          {mode === 'doping' && (
            <>
              <rect x="28" y="30" width="110" height="28" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" />
              <text x="83" y="48" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">导带</text>
              <rect x="28" y="116" width="110" height="28" fill="var(--vis-blue)" opacity="0.58" />
              <text x="83" y="134" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="#FFFFFF" fontWeight="700">价带</text>
              <line x1="36" y1="72" x2="130" y2="72" stroke="var(--vis-crimson)" strokeWidth="2.2" strokeDasharray="5 3" />
              <text x="83" y="90" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">施主能级 近导带</text>
              <text x="83" y="162" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">N 型：电子为主</text>

              <rect x="180" y="30" width="110" height="28" fill="var(--vis-green-soft)" stroke="var(--vis-green)" />
              <text x="235" y="48" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="var(--vis-green)" fontWeight="700">导带</text>
              <rect x="180" y="116" width="110" height="28" fill="var(--vis-green)" opacity="0.58" />
              <text x="235" y="134" textAnchor="middle" fontSize="10" fontFamily={FONT} fill="#FFFFFF" fontWeight="700">价带</text>
              <line x1="188" y1="104" x2="282" y2="104" stroke="var(--vis-amber)" strokeWidth="2.2" strokeDasharray="5 3" />
              <text x="235" y="94" textAnchor="middle" fontSize="9.8" fontFamily={FONT} fill="var(--vis-amber)" fontWeight="700">受主能级 近价带</text>
              <text x="235" y="162" textAnchor="middle" fontSize="10.2" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">P 型：空穴为主</text>
            </>
          )}
          {mode === 'laser' && (
            <>
              {/* Four-level laser scheme: E4 pump top, E3 metastable, E2 lower lasing, E1 ground */}
              <line x1="36" y1="30" x2="152" y2="30" stroke="var(--vis-muted)" strokeWidth="1.8" />
              <text x="16" y="34" fontSize="9.8" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink-2)">E₄</text>
              <line x1="162" y1="58" x2="294" y2="58" stroke="var(--vis-crimson)" strokeWidth="2.6" />
              <text x="164" y="50" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">E₃ 亚稳态 粒子数反转</text>
              <line x1="162" y1="118" x2="294" y2="118" stroke="var(--vis-blue)" strokeWidth="2" />
              <text x="142" y="122" fontSize="9.8" fontFamily={MATH} fontStyle="italic" fill="var(--vis-blue)">E₂</text>
              <line x1="36" y1="150" x2="294" y2="150" stroke="var(--vis-ink)" strokeWidth="2.2" />
              <text x="16" y="154" fontSize="9.8" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">E₁</text>
              {/* Upward pump arrow E1 -> E4 */}
              <ArrowLine x1={74} y1={148} x2={74} y2={33} stroke="var(--vis-amber)" strokeWidth={2.4} headSize={7.5} />
              <text x="20" y="96" fontSize="10" fontFamily={FONT} fill="var(--vis-amber)" fontWeight="700">泵浦激励</text>
              {/* Non-radiative fast decay E4 -> E3 */}
              <ArrowLine x1={142} y1={32} x2={172} y2={56} stroke="var(--vis-muted)" strokeWidth={1.8} dash="3 2" headSize={6.5} />
              <text x="158" y="34" fontSize="9.2" fontFamily={FONT} fill="var(--vis-ink-2)">无辐射快弛豫</text>
              {/* Downward stimulated emission E3 -> E2 */}
              <ArrowLine x1={206} y1={60} x2={206} y2={116} stroke="var(--vis-crimson)" strokeWidth={3} headSize={8.5} />
              <text x="216" y="92" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">受激辐射输出</text>
              {/* Non-radiative fast decay E2 -> E1 */}
              <ArrowLine x1={264} y1={120} x2={264} y2={148} stroke="var(--vis-blue)" strokeWidth={1.8} dash="3 2" headSize={6.5} />
              <text x="272" y="138" fontSize="9.2" fontFamily={FONT} fill="var(--vis-blue)">快弛豫</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="激光特性或半导体核心结论">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <text x="18" y="30" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">
            {mode === 'laser' ? '激光三要素与四大特性' : '半导体与超导核心判据'}
          </text>
          <text x="18" y="62" fontSize="10.2" fontFamily={FONT} fill="var(--vis-crimson)">
            {mode === 'laser' ? '1. 激活介质亚稳态、泵浦源与光学谐振腔' : '1. 升温时半导体电阻率下降，与金属相反'}
          </text>
          <text x="18" y="92" fontSize="10.2" fontFamily={FONT} fill="var(--vis-blue)">
            {mode === 'laser' ? '2. 纵模间隔 Δν = c/(2L)，腔越长纵模越密' : '2. PN 结正偏耗尽层变窄导通，反偏变宽截止'}
          </text>
          <text x="18" y="122" fontSize="10.2" fontFamily={FONT} fill="var(--vis-green)">
            {mode === 'laser' ? '3. 相干性好、方向性好、单色性好、高亮度' : '3. 超导体双基本特性：零电阻与完全抗磁性'}
          </text>
        </svg>
      </div>
    </div>
  );
}
