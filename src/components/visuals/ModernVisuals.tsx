import { useState } from 'react';
import type { QuestionVisualSpec } from '../../utils/questionVisualMatcher';

const FONT = 'var(--font-sans)';
const MATH = '"KaTeX_Math", "Times New Roman", serif';

function polyPoints(xs: number[], ys: number[]): string {
  return xs.map((x, i) => `${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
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
  const [beta, setBeta] = useState<number>(spec.params.beta ?? 0.6);
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const invGamma = 1 / gamma;

  const xs: number[] = [];
  const yG: number[] = [];
  const yL: number[] = [];
  for (let i = 0; i <= 80; i++) {
    const b = (i / 80) * 0.96;
    const g = 1 / Math.sqrt(1 - b * b);
    xs.push(36 + (b / 0.98) * 266);
    yG.push(152 - Math.min(3.5, g) * 34);
    yL.push(152 - (1 / g) * 90);
  }
  const curX = 36 + (beta / 0.98) * 266;

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>相对速率 β = v/c = {beta.toFixed(2)}，γ = {gamma.toFixed(2)}，动尺缩短至 {(invGamma * 100).toFixed(0)}%</span>
          <input type="range" min={0.1} max={0.96} step={0.02} value={beta} onChange={(e) => setBeta(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="长度收缩与时间膨胀对比示意">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <text x="18" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">沿运动方向动尺收缩（垂直方向不变）</text>
          <rect x="44" y="40" width="210" height="22" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" strokeWidth="1.8" />
          <text x="122" y="55" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">静止原长 l₀</text>
          <rect x="44" y="76" width={210 * invGamma} height="22" fill="var(--vis-crimson-soft)" stroke="var(--vis-crimson)" strokeWidth="2" />
          <text x={52 + 210 * invGamma} y="91" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">
            动长 l = {invGamma.toFixed(2)} l₀
          </text>
          <text x="18" y="126" fontSize="11" fontFamily={FONT} fill="var(--vis-green)" fontWeight="600">
            动钟时间延缓：Δt = {gamma.toFixed(2)} Δτ
          </text>
          <rect x="44" y="136" width="70" height="12" fill="var(--vis-blue)" />
          <rect x="44" y="154" width={Math.min(254, 70 * gamma)} height="12" fill="var(--vis-green)" />
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="洛伦兹因子与收缩比曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="152" x2="306" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="156" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1={curX} y1="24" x2={curX} y2="152" stroke="var(--vis-amber)" strokeWidth="1.3" strokeDasharray="3 2" />
          <polyline points={polyPoints(xs, yG)} fill="none" stroke="var(--vis-crimson)" strokeWidth="2.4" />
          <polyline points={polyPoints(xs, yL)} fill="none" stroke="var(--vis-blue)" strokeWidth="2" strokeDasharray="5 3" />
          <text x="44" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">红实线：时间膨胀因子 γ(β)</text>
          <text x="44" y="52" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">蓝虚线：长度收缩比 1/γ(β)</text>
          <text x="288" y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">v/c</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch15-2: Velocity Addition & Relativistic Doppler ==================== */
function Ch15VelDopplerVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'velocity' | 'doppler'>(spec.subMode === 'doppler' ? 'doppler' : 'velocity');
  const [beta, setBeta] = useState<number>(spec.params.beta ?? 0.6);

  const uRel = (beta + beta) / (1 + beta * beta);
  const dopRed = Math.sqrt((1 - beta) / (1 + beta));
  const dopBlue = Math.sqrt((1 + beta) / (1 - beta));
  const dopTrans = Math.sqrt(1 - beta * beta);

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
              <text x="18" y="28" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">双飞船均以 v = {beta.toFixed(2)}c 迎面相对速率</text>
              <g transform="translate(20, 52)">
                <text x="0" y="14" fontSize="10.5" fontFamily={FONT} fill="var(--vis-muted)">伽利略叠加 2v</text>
                <rect x="98" y="2" width={Math.min(186, beta * 2 * 100)} height="16" fill="var(--vis-muted)" opacity="0.55" />
                <text x="200" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-muted)">{(2 * beta).toFixed(2)} c（可超光速，错）</text>
              </g>
              <g transform="translate(20, 102)">
                <text x="0" y="14" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">洛伦兹合成 u</text>
                <rect x="98" y="2" width={uRel * 180} height="16" fill="var(--vis-blue)" />
                <text x="104" y="36" fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">u = 2v/(1+v²/c²) = {uRel.toFixed(3)} c &lt; c</text>
              </g>
              <line x1="278" y1="42" x2="278" y2="152" stroke="var(--vis-crimson)" strokeWidth="1.4" strokeDasharray="4 3" />
              <text x="262" y="166" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">光速 c</text>
            </>
          ) : (
            <>
              <text x="18" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">频率比 ν/ν₀（β = {beta.toFixed(2)}）</text>
              {[
                { label: '纵向远离红移', v: dopRed, col: 'var(--vis-crimson)' },
                { label: '横向垂直红移', v: dopTrans, col: 'var(--vis-amber)' },
                { label: '静止固有频率', v: 1.0, col: 'var(--vis-muted)' },
                { label: '纵向靠近蓝移', v: Math.min(2.6, dopBlue), col: 'var(--vis-blue)', raw: dopBlue },
              ].map((row, idx) => (
                <g key={row.label} transform={`translate(18, ${42 + idx * 32})`}>
                  <text x="0" y="14" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">{row.label}</text>
                  <rect x="92" y="3" width={row.v * 68} height="14" fill={row.col} />
                  <text x={100 + row.v * 68} y="14" fontSize="10.5" fontFamily={FONT} fill={row.col} fontWeight="700">
                    {(row.raw ?? row.v).toFixed(2)} ν₀
                  </text>
                </g>
              ))}
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="亚光速合成饱和曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="40" x2="302" y2="40" stroke="var(--vis-crimson)" strokeWidth="1.2" strokeDasharray="4 3" />
          <polyline
            points={Array.from({ length: 61 }, (_, i) => {
              const b = (i / 60) * 0.99;
              const u = (2 * b) / (1 + b * b);
              return `${(36 + (b / 1) * 264).toFixed(1)},${(150 - u * 110).toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="var(--vis-blue)"
            strokeWidth="2.4"
          />
          <circle cx={36 + beta * 264} cy={150 - uRel * 110} r="4.5" fill="var(--vis-crimson)" />
          <text x="44" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">上限：光速 c</text>
          <text x="122" y="106" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">相对论合成曲线始终低于 c</text>
          <text x="288" y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">v/c</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch15-3: Relativistic Energy-Momentum Triangle ==================== */
function Ch15EnergyMomentumVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [beta, setBeta] = useState<number>(spec.params.beta ?? 0.8);
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const ekRel = gamma - 1;
  const ekCl = 0.5 * beta * beta;
  const pcRatio = gamma * beta;

  const scale = 180 / Math.max(1.8, gamma);
  const baseW = Math.min(180, 1.0 * scale);
  const heightH = Math.min(110, pcRatio * scale);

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
            points={`56,144 ${(56 + baseW).toFixed(1)},144 ${(56 + baseW).toFixed(1)},${(144 - heightH).toFixed(1)}`}
            fill="var(--vis-blue-soft)"
            stroke="var(--vis-blue)"
            strokeWidth="2.2"
          />
          <text x="56" y="162" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)">静能 m₀c²</text>
          <text x={62 + baseW} y={144 - heightH / 2} fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">
            pc = {pcRatio.toFixed(2)} m₀c²
          </text>
          <text x="38" y={134 - heightH / 2} fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">
            E = {gamma.toFixed(2)} m₀c²
          </text>
          <text x="18" y="24" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">勾股恒等式：E² = (pc)² + (m₀c²)²</text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="相对论动能与经典动能分叉曲线">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="36" y1="150" x2="304" y2="150" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="22" x2="36" y2="154" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <polyline
            points={Array.from({ length: 60 }, (_, i) => {
              const b = (i / 59) * 0.96;
              const y = Math.min(3.5, 1 / Math.sqrt(1 - b * b) - 1);
              return `${(36 + (b / 0.98) * 264).toFixed(1)},${(150 - (y / 3.5) * 116).toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="var(--vis-crimson)"
            strokeWidth="2.4"
          />
          <polyline
            points={Array.from({ length: 60 }, (_, i) => {
              const b = (i / 59) * 0.96;
              const y = 0.5 * b * b;
              return `${(36 + (b / 0.98) * 264).toFixed(1)},${(150 - (y / 3.5) * 116).toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="var(--vis-muted)"
            strokeWidth="1.8"
            strokeDasharray="4 3"
          />
          <text x="46" y="36" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">红实线：相对论动能 (γ - 1)m₀c²</text>
          <text x="46" y="54" fontSize="10.5" fontFamily={FONT} fill="var(--vis-muted)">灰虚线：经典动能 ½ m₀v²（高速失真）</text>
          <text x="288" y="166" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">v/c</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-1: Blackbody & Photoelectric ==================== */
function Ch16BlackbodyPhotoVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [mode, setMode] = useState<'photo' | 'blackbody'>(spec.subMode === 'blackbody' ? 'blackbody' : 'photo');
  const [ratio, setRatio] = useState<number>(1.6);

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
          <line x1="36" y1="138" x2="304" y2="138" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <line x1="36" y1="20" x2="36" y2="164" stroke="var(--vis-ink)" strokeWidth="1.2" />
          {mode === 'photo' ? (
            <>
              <line x1="36" y1="162" x2="112" y2="138" stroke="var(--vis-muted)" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="112" y1="138" x2="290" y2="30" stroke="var(--vis-blue)" strokeWidth="2.5" />
              <circle cx="112" cy="138" r="4" fill="var(--vis-crimson)" />
              <text x="104" y="154" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">红限 ν₀</text>
              <text x="44" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">E_k = hν - A，斜率恒为普朗克常量 h</text>
              <text x="44" y="52" fontSize="10.5" fontFamily={FONT} fill={ratio >= 1 ? 'var(--vis-green)' : 'var(--vis-crimson)'}>
                {ratio >= 1 ? `当前 ν > ν₀：逸出光电子，E_k = ${(ratio - 1).toFixed(2)} A` : '当前 ν < ν₀：无论光强多大均不产生光电效应'}
              </text>
            </>
          ) : (
            <>
              {[1.0, 1.4, ratio].map((t, idx) => {
                const pts = Array.from({ length: 65 }, (_, i) => {
                  const l = 0.25 + (i / 64) * 3.0;
                  const val = Math.min(2.6, (2.2 / Math.pow(l, 5)) / (Math.exp(2.2 / (l * t)) - 1));
                  return `${(36 + (i / 64) * 264).toFixed(1)},${(138 - val * 42).toFixed(1)}`;
                }).join(' ');
                const col = idx === 2 ? 'var(--vis-crimson)' : idx === 1 ? 'var(--vis-blue)' : 'var(--vis-muted)';
                return <polyline key={idx} points={pts} fill="none" stroke={col} strokeWidth={idx === 2 ? 2.5 : 1.5} />;
              })}
              <text x="46" y="32" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">升温峰值左移（蓝移），面积按 T⁴ 激增</text>
              <text x="278" y="154" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">λ</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="光强与频率效应对照">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'photo' ? (
            <>
              <line x1="120" y1="146" x2="300" y2="146" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="120" y1="26" x2="120" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <line x1="36" y1="146" x2="120" y2="146" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <path d="M 62 146 C 92 144, 114 96, 178 96 L 296 96" fill="none" stroke="var(--vis-blue)" strokeWidth="2.2" />
              <path d="M 62 146 C 98 140, 120 52, 182 52 L 296 52" fill="none" stroke="var(--vis-crimson)" strokeWidth="2.2" />
              <text x="44" y="164" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)">-U_a（同频率不变）</text>
              <text x="190" y="46" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">强光：饱和电流大</text>
              <text x="190" y="90" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">弱光：饱和电流小</text>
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
  const sx = 152 + 84 * Math.cos(-rad);
  const sy = 90 + 84 * Math.sin(-rad);
  const ex = 152 + 70 * Math.cos(((180 - phi) / 2) * (Math.PI / 180));
  const ey = 90 + 70 * Math.sin(((180 - phi) / 2) * (Math.PI / 180));

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>散射角 φ = {phi}°，波长偏移 Δλ = {dLam.toFixed(3)} pm（最大 4.852 pm）</span>
          <input type="range" min={0} max={180} step={15} value={phi} onChange={(e) => setPhi(parseInt(e.target.value, 10))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="康普顿散射碰撞动量矢量图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="28" y1="90" x2="148" y2="90" stroke="var(--vis-blue)" strokeWidth="2.4" />
          <line x1="152" y1="90" x2="294" y2="90" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
          <line x1="152" y1="90" x2={sx} y2={sy} stroke="var(--vis-crimson)" strokeWidth="2.4" />
          <line x1="152" y1="90" x2={ex} y2={ey} stroke="var(--vis-green)" strokeWidth="2.4" />
          <circle cx="152" cy="90" r="5" fill="var(--vis-ink)" />
          <text x="34" y="78" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">入射光子 hν/c</text>
          <text x={Math.min(220, sx + 4)} y={Math.max(22, sy - 4)} fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">散射光子 λ&apos; (φ={phi}°)</text>
          <text x={Math.min(220, ex + 4)} y={Math.min(168, ey + 12)} fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">反冲电子 p</text>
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
          <text x="44" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">Δλ = λ_C(1 - cosφ)，180° 背散射达 2λ_C</text>
          <text x="152" y="166" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">90° 为 λ_C</text>
          <text x="276" y="166" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)">180°</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-3: Bohr Hydrogen Levels & Transitions ==================== */
function Ch16BohrVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [nFrom, setNFrom] = useState<number>(spec.params.nFrom ?? 3);
  const [nTo, setNTo] = useState<number>(spec.params.nTo ?? 2);
  const hi = Math.max(nFrom, nTo + 1);
  const lo = Math.min(nTo, hi - 1);
  const dE = 13.6 * (1 / (lo * lo) - 1 / (hi * hi));
  const lamNm = 1240 / dE;
  const levels = [
    { n: 1, y: 154, e: '-13.60 eV' },
    { n: 2, y: 90, e: '-3.40 eV' },
    { n: 3, y: 62, e: '-1.51 eV' },
    { n: 4, y: 46, e: '-0.85 eV' },
    { n: 5, y: 34, e: '-0.54 eV' },
  ];
  const yHi = levels.find((l) => l.n === hi)?.y ?? 62;
  const yLo = levels.find((l) => l.n === lo)?.y ?? 90;

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          {[
            [2, 1, '赖曼 2 至 1'],
            [3, 2, '巴耳末 3 至 2'],
            [4, 2, '巴耳末 4 至 2'],
            [4, 3, '帕邢 4 至 3'],
          ].map(([a, b, lbl]) => (
            <button
              key={String(lbl)}
              type="button"
              className={hi === a && lo === b ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'}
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
          ΔE = {dE.toFixed(2)} eV，λ ≈ {lamNm.toFixed(0)} nm
        </span>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="氢原子玻尔能级阶梯与跃迁图">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="40" y1="20" x2="242" y2="20" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="4 3" />
          <text x="248" y="24" fontSize="10" fontFamily={FONT} fill="var(--vis-muted)">0 eV 电离</text>
          {levels.map((lv) => (
            <g key={lv.n}>
              <line x1="40" y1={lv.y} x2="242" y2={lv.y} stroke={lv.n === hi || lv.n === lo ? 'var(--vis-blue)' : 'var(--vis-ink-2)'} strokeWidth={lv.n === hi || lv.n === lo ? 2.2 : 1.2} />
              <text x="14" y={lv.y + 4} fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">n={lv.n}</text>
              <text x="248" y={lv.y + 4} fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">{lv.e}</text>
            </g>
          ))}
          <line x1="142" y1={yHi} x2="142" y2={yLo - 5} stroke="var(--vis-crimson)" strokeWidth="2.8" />
          <polygon points={`142,${yLo} 136,${yLo - 9} 148,${yLo - 9}`} fill="var(--vis-crimson)" />
          <text x="152" y={(yHi + yLo) / 2 + 4} fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">
            {dE.toFixed(2)} eV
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
          <text x="166" y="48" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">驻波条件 2πr = nλ</text>
          <text x="166" y="72" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">当前 n = {hi} 节完整波</text>
          <text x="166" y="96" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">赖曼系（k=1）：紫外</text>
          <text x="166" y="116" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">巴耳末（k=2）：可见光</text>
          <text x="166" y="136" fontSize="10.5" fontFamily={FONT} fill="var(--vis-amber)">帕邢系（k=3）：红外</text>
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-4: Wave Packet Uncertainty & de Broglie ==================== */
function Ch16WaveUncertaintyVisual({ spec }: { spec: QuestionVisualSpec }) {
  const [dx, setDx] = useState<number>(spec.subMode === 'debroglie' ? 1.2 : 0.8);
  const dp = 1 / dx;

  const buildGauss = (sigma: number) =>
    Array.from({ length: 81 }, (_, i) => {
      const u = ((i / 80) - 0.5) * 6;
      const y = Math.exp(-(u * u) / (2 * sigma * sigma));
      return `${(30 + (i / 80) * 260).toFixed(1)},${(148 - y * 102).toFixed(1)}`;
    }).join(' ');

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <label className="qvis-slider">
          <span>空间波包宽度 Δx = {dx.toFixed(2)}，动量展宽 Δp ∝ 1/Δx = {dp.toFixed(2)}（乘积恒 ≥ ħ/2）</span>
          <input type="range" min={0.35} max={2.0} step={0.05} value={dx} onChange={(e) => setDx(parseFloat(e.target.value))} />
        </label>
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="位置空间波包分布">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="26" y1="148" x2="296" y2="148" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <polyline points={buildGauss(dx * 0.55)} fill="none" stroke="var(--vis-blue)" strokeWidth="2.4" />
          <text x="20" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">位置分布 |ψ(x)|²：越窄位置越确定</text>
          <text x="142" y="166" fontSize="11" fontFamily={FONT} fill="var(--vis-ink-2)">Δx = {dx.toFixed(2)}</text>
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="动量空间波包分布">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <line x1="26" y1="148" x2="296" y2="148" stroke="var(--vis-ink)" strokeWidth="1.2" />
          <polyline points={buildGauss(Math.min(1.6, dp * 0.48))} fill="none" stroke="var(--vis-crimson)" strokeWidth="2.4" />
          <text x="20" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">动量分布 |φ(p)|²：同步反向展宽</text>
          <text x="142" y="166" fontSize="11" fontFamily={FONT} fill="var(--vis-ink-2)">Δp = {dp.toFixed(2)}</text>
        </svg>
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
            <span>量子数 n = {nVal}（波腹 {nVal} 个，内节点 {nVal - 1} 个，E = {nVal * nVal} E₁）</span>
            <input type="range" min={1} max={4} step={1} value={nVal} onChange={(e) => setNVal(parseInt(e.target.value, 10))} />
          </label>
        ) : mode === 'tunnel' ? (
          <label className="qvis-slider">
            <span>势垒宽度 κa = {barrierW.toFixed(1)}，透射衰减 e^(-2κa) = {Math.exp(-2 * barrierW).toFixed(3)}</span>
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
              <text x="56" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="600">波函数 ψ_{nVal}(x) = √(2/a) sin({nVal}πx/a)</text>
              <text x="44" y="168" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">0</text>
              <text x="268" y="168" fontSize="10.5" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink-2)">a</text>
            </>
          )}
          {mode === 'tunnel' && (
            <>
              <rect x="122" y="42" width={barrierW * 34} height="110" fill="var(--vis-amber-soft)" stroke="var(--vis-amber)" strokeWidth="1.8" />
              <line x1="24" y1="152" x2="296" y2="152" stroke="var(--vis-ink)" strokeWidth="1.2" />
              <polyline
                points={Array.from({ length: 120 }, (_, i) => {
                  const x = 24 + (i / 119) * 272;
                  const bx0 = 122;
                  const bx1 = 122 + barrierW * 34;
                  let y = 0;
                  if (x < bx0) {
                    y = 26 * Math.sin((x - 24) * 0.16);
                  } else if (x <= bx1) {
                    const d = (x - bx0) / (bx1 - bx0);
                    y = 24 * Math.exp(-barrierW * 1.4 * d);
                  } else {
                    const amp = 24 * Math.exp(-barrierW * 1.4);
                    y = amp * Math.sin((x - bx1) * 0.16);
                  }
                  return `${x.toFixed(1)},${(102 - y).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="var(--vis-blue)"
                strokeWidth="2.3"
              />
              <text x="126" y="34" fontSize="10.5" fontFamily={FONT} fill="var(--vis-amber)" fontWeight="700">势垒 U₀ &gt; E</text>
              <text x="24" y="168" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">入射波经势垒指数衰减后透射，振幅显著减小</text>
            </>
          )}
          {mode === 'oscillator' && (
            <>
              <polyline
                points={Array.from({ length: 61 }, (_, i) => {
                  const u = ((i / 60) - 0.5) * 2;
                  return `${(160 + u * 116).toFixed(1)},${(150 - u * u * 124).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="var(--vis-ink)"
                strokeWidth="2"
              />
              {[0, 1, 2, 3].map((k) => {
                const y = 134 - k * 28;
                const half = Math.sqrt((150 - y) / 124) * 116;
                return (
                  <g key={k}>
                    <line x1={160 - half} y1={y} x2={160 + half} y2={y} stroke={k === 0 ? 'var(--vis-crimson)' : 'var(--vis-blue)'} strokeWidth="2" />
                    <text x={166 + half} y={y + 4} fontSize="10" fontFamily={FONT} fill={k === 0 ? 'var(--vis-crimson)' : 'var(--vis-blue)'}>
                      n={k}: ({k + 0.5})ħω
                    </text>
                  </g>
                );
              })}
              <text x="18" y="24" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">零点能 E₀ = ½ħω，相邻能级严格等距 ħω</text>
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
              <text x="48" y="30" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="600">概率密度 |ψ_{nVal}(x)|²（总面积归一化为 1）</text>
              <text x="48" y="168" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">能级按 n² 疏开：E₁ : E₂ : E₃ = 1 : 4 : 9</text>
            </>
          ) : (
            <>
              <text x="20" y="34" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">
                {mode === 'tunnel' ? '势垒透射系数影响因素' : '一维势阱与谐振子核心对比'}
              </text>
              <text x="20" y="68" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">
                {mode === 'tunnel' ? '1. 势垒越宽 a↑ 或越高 (U₀-E)↑，透射率呈指数骤降' : '1. 无限深势阱：n = 1, 2, 3…，E_n ∝ n²（越往上越疏）'}
              </text>
              <text x="20" y="98" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">
                {mode === 'tunnel' ? '2. 粒子质量 m 越小，隧穿概率越大（电子远易穿透）' : '2. 线性谐振子：n = 0, 1, 2…，E_n = (n+½)ħω（等间距）'}
              </text>
              <text x="20" y="128" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">
                {mode === 'tunnel' ? '3. 典型应用：扫描隧道显微镜 STM、α 衰变、隧道二极管' : '3. 两者基态能量均大于零，均体现不确定关系零点能'}
              </text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ==================== Ch16-6: Operators, Space Quantization & Fermion/Boson ==================== */
function Ch16OperatorsQnumVisual({ spec }: { spec: QuestionVisualSpec }) {
  const init =
    spec.subMode === 'fermion' || spec.subMode === 'commutator' || spec.subMode === 'cone'
      ? spec.subMode
      : 'cone';
  const [mode, setMode] = useState<'cone' | 'commutator' | 'fermion'>(init);
  const [lVal, setLVal] = useState<number>(Math.min(3, Math.max(1, spec.params.lQuantum ?? 2)));
  const Lmag = Math.sqrt(lVal * (lVal + 1));
  const mList = Array.from({ length: 2 * lVal + 1 }, (_, i) => lVal - i);

  return (
    <div className="qvis-body">
      <div className="qvis-controls">
        <div className="qvis-seg">
          <button type="button" className={mode === 'cone' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('cone')}>角动量空间量子化</button>
          <button type="button" className={mode === 'commutator' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('commutator')}>算符对易矩阵</button>
          <button type="button" className={mode === 'fermion' ? 'qvis-seg__btn qvis-seg__btn--on' : 'qvis-seg__btn'} onClick={() => setMode('fermion')}>费米子与玻色子</button>
        </div>
        {mode === 'cone' && (
          <label className="qvis-slider">
            <span>角量子数 l = {lVal}，|L| = √{lVal * (lVal + 1)} ħ，取向数 2l+1 = {2 * lVal + 1}</span>
            <input type="range" min={1} max={3} step={1} value={lVal} onChange={(e) => setLVal(parseInt(e.target.value, 10))} />
          </label>
        )}
      </div>
      <div className="qvis-dual">
        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="量子力学空间量子化与对易图解">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          {mode === 'cone' && (
            <>
              <line x1="118" y1="18" x2="118" y2="162" stroke="var(--vis-ink)" strokeWidth="1.5" />
              <text x="124" y="26" fontSize="11" fontFamily={MATH} fontStyle="italic" fill="var(--vis-ink)">z (B)</text>
              <circle cx="118" cy="90" r="58" fill="none" stroke="var(--vis-muted)" strokeWidth="1" strokeDasharray="3 3" />
              {mList.map((m) => {
                const cosT = m / Lmag;
                const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
                const x2 = 118 + sinT * 58;
                const y2 = 90 - cosT * 58;
                return (
                  <g key={m}>
                    <line x1="118" y1="90" x2={x2} y2={y2} stroke="var(--vis-blue)" strokeWidth="2" />
                    <line x1="118" y1={y2} x2={x2} y2={y2} stroke="var(--vis-crimson)" strokeWidth="1" strokeDasharray="3 2" />
                    <text x={x2 + 6} y={y2 + 4} fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)">m_l={m}</text>
                  </g>
                );
              })}
              <text x="206" y="164" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">L 不能完全平行 z 轴</text>
            </>
          )}
          {mode === 'commutator' && (
            <>
              <text x="18" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">核心对易子判定表（= 0 可同时精确测量）</text>
              {[
                { pair: '[x, p_x]', res: 'iħ ≠ 0', ok: false },
                { pair: '[x, p_y]', res: '0（对易）', ok: true },
                { pair: '[L_x, L_y]', res: 'iħ L_z ≠ 0', ok: false },
                { pair: '[L², L_z]', res: '0（对易）', ok: true },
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
              <text x="18" y="24" fontSize="11" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">费米子（半整数自旋）</text>
              <text x="174" y="24" fontSize="11" fontFamily={FONT} fill="var(--vis-blue)" fontWeight="700">玻色子（整数自旋）</text>
              {[136, 98, 60].map((y, idx) => (
                <g key={y}>
                  <line x1="22" y1={y} x2="142" y2={y} stroke="var(--vis-ink)" strokeWidth="1.6" />
                  <circle cx="64" cy={y - 8} r="5.5" fill="var(--vis-crimson)" />
                  <circle cx="96" cy={y - 8} r="5.5" fill="var(--vis-crimson)" opacity="0.65" />
                  <line x1="176" y1={y} x2="296" y2={y} stroke="var(--vis-ink)" strokeWidth="1.6" />
                  {idx === 0 &&
                    [196, 214, 232, 250, 268].map((bx) => (
                      <circle key={bx} cx={bx} cy={y - 8} r="5.5" fill="var(--vis-blue)" />
                    ))}
                </g>
              ))}
              <text x="18" y="164" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">电子/质子/中子：服从泡利原理</text>
              <text x="176" y="164" fontSize="10" fontFamily={FONT} fill="var(--vis-ink-2)">光子/⁴He：可同态凝聚</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="氢原子简并度与壳层最大电子数">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <text x="18" y="26" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">主壳层简并度对照（不计自旋 n² / 计自旋 2n²）</text>
          {[
            { sh: 'K 壳 (n=1)', n2: 1, s2: 2 },
            { sh: 'L 壳 (n=2)', n2: 4, s2: 8 },
            { sh: 'M 壳 (n=3)', n2: 9, s2: 18 },
            { sh: 'N 壳 (n=4)', n2: 16, s2: 32 },
          ].map((row, idx) => (
            <g key={row.sh} transform={`translate(18, ${42 + idx * 32})`}>
              <text x="0" y="14" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink-2)">{row.sh}</text>
              <rect x="78" y="2" width={row.s2 * 4.8} height="15" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" />
              <rect x="78" y="2" width={row.n2 * 4.8} height="15" fill="var(--vis-blue)" />
              <text x={86 + row.s2 * 4.8} y="14" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">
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
              <rect x="26" y="42" width="66" height="54" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" />
              <rect x="26" y="84" width="66" height="58" fill="var(--vis-blue)" opacity="0.65" />
              <text x="38" y="160" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">导体（交叠）</text>
              {/* Semiconductor */}
              <rect x="124" y="42" width="66" height="38" fill="var(--vis-green-soft)" stroke="var(--vis-green)" />
              <rect x="124" y="102" width="66" height="40" fill="var(--vis-green)" opacity="0.7" />
              <text x="134" y="95" fontSize="9.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">窄禁带 ~1eV</text>
              <text x="136" y="160" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">半导体</text>
              {/* Insulator */}
              <rect x="222" y="26" width="66" height="30" fill="var(--vis-surface-2)" stroke="var(--vis-muted)" />
              <rect x="222" y="114" width="66" height="28" fill="var(--vis-muted)" opacity="0.7" />
              <text x="228" y="90" fontSize="9.5" fontFamily={FONT} fill="var(--vis-ink-2)">宽禁带 &gt;5eV</text>
              <text x="234" y="160" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">绝缘体</text>
            </>
          )}
          {mode === 'doping' && (
            <>
              <rect x="28" y="34" width="110" height="28" fill="var(--vis-blue-soft)" stroke="var(--vis-blue)" />
              <rect x="28" y="116" width="110" height="28" fill="var(--vis-blue)" opacity="0.55" />
              <line x1="36" y1="74" x2="130" y2="74" stroke="var(--vis-crimson)" strokeWidth="2.2" strokeDasharray="5 3" />
              <text x="36" y="92" fontSize="10" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">施主能级（近导带）</text>
              <text x="42" y="162" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">N 型：电子为主</text>

              <rect x="180" y="34" width="110" height="28" fill="var(--vis-green-soft)" stroke="var(--vis-green)" />
              <rect x="180" y="116" width="110" height="28" fill="var(--vis-green)" opacity="0.55" />
              <line x1="188" y1="104" x2="282" y2="104" stroke="var(--vis-amber)" strokeWidth="2.2" strokeDasharray="5 3" />
              <text x="186" y="94" fontSize="10" fontFamily={FONT} fill="var(--vis-amber)" fontWeight="700">受主能级（近价带）</text>
              <text x="194" y="162" fontSize="10.5" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">P 型：空穴为主</text>
            </>
          )}
          {mode === 'laser' && (
            <>
              <line x1="40" y1="36" x2="160" y2="36" stroke="var(--vis-muted)" strokeWidth="1.6" />
              <line x1="168" y1="58" x2="286" y2="58" stroke="var(--vis-crimson)" strokeWidth="2.6" />
              <line x1="168" y1="118" x2="286" y2="118" stroke="var(--vis-blue)" strokeWidth="2" />
              <line x1="40" y1="146" x2="286" y2="146" stroke="var(--vis-ink)" strokeWidth="2" />
              <line x1="78" y1="144" x2="78" y2="40" stroke="var(--vis-amber)" strokeWidth="2.2" />
              <line x1="226" y1="60" x2="226" y2="114" stroke="var(--vis-crimson)" strokeWidth="3" />
              <text x="18" y="96" fontSize="10.5" fontFamily={FONT} fill="var(--vis-amber)">泵浦激励</text>
              <text x="172" y="50" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">亚稳态上能级（粒子积聚）</text>
              <text x="234" y="92" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)" fontWeight="700">受激辐射输出</text>
            </>
          )}
        </svg>

        <svg viewBox="0 0 320 180" className="qvis-svg" role="img" aria-label="激光特性或半导体核心结论">
          <rect x="0" y="0" width="320" height="180" fill="var(--vis-bg)" />
          <text x="20" y="30" fontSize="11" fontFamily={FONT} fill="var(--vis-ink)" fontWeight="600">
            {mode === 'laser' ? '激光三要素与四大特性' : '半导体与超导核心判据'}
          </text>
          <text x="20" y="62" fontSize="10.5" fontFamily={FONT} fill="var(--vis-crimson)">
            {mode === 'laser' ? '1. 激活介质（亚稳态）+ 泵浦源 + 光学谐振腔' : '1. 升温时半导体电阻率下降（与金属相反）'}
          </text>
          <text x="20" y="92" fontSize="10.5" fontFamily={FONT} fill="var(--vis-blue)">
            {mode === 'laser' ? '2. 纵模频率间隔 Δν = c/(2L)，腔越长纵模越密' : '2. PN 结正偏耗尽层变窄导通，反偏变宽截止'}
          </text>
          <text x="20" y="122" fontSize="10.5" fontFamily={FONT} fill="var(--vis-green)">
            {mode === 'laser' ? '3. 相干性好（全息照相）、方向性好、单色性好、高亮度' : '3. 超导体双基本特性：零电阻与完全抗磁性（迈斯纳效应）'}
          </text>
        </svg>
      </div>
    </div>
  );
}
