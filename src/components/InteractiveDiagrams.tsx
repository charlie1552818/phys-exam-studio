import { useState } from 'react';
import type { DiagramType } from '../types';
import { RichInline } from './RichExamContent';

export function DiagramRenderer({ type }: { type?: DiagramType }) {
  if (!type) return null;
  switch (type) {
    case 'gauss_symmetry':
      return <GaussSymmetryDiagram />;
    case 'conductor_capacitor':
      return <ConductorCapacitorDiagram />;
    case 'ampere_magnetic':
      return <AmpereMagneticDiagram />;
    case 'em_induction':
      return <EmInductionDiagram />;
    case 'maxwell_emwave':
      return <MaxwellEmWaveDiagram />;
    case 'relativity_lorentz':
      return <RelativityLorentzDiagram />;
    case 'photoelectric_compton':
      return <PhotoelectricComptonDiagram />;
    case 'hydrogen_quantum':
      return <HydrogenQuantumDiagram />;
    default:
      return null;
  }
}

const SVG_FONT = '"PingFang SC", "PingFang Local", "苹方", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const SVG_MATH = '"KaTeX_Math", "Times New Roman", serif';

/* ==================== 1. 高斯定理对称场强与电势分布 ==================== */
function GaussSymmetryDiagram() {
  const [model, setModel] = useState<'shell' | 'solid' | 'cylinder'>('solid');
  const [probe, setProbe] = useState<number>(1.0); // r / R in [0.1, 3.0]

  const ptsE: string[] = [];
  const ptsEInner: string[] = [];
  const ptsEOuter: string[] = [];
  const ptsU: string[] = [];
  for (let i = 1; i <= 120; i++) {
    const r = (i / 120) * 3.0;
    const x = 44 + (r / 3.0) * 316;
    let eVal = 0;
    let uVal = 0;
    if (model === 'shell') {
      eVal = r < 1 ? 0 : 1 / (r * r);
      uVal = r < 1 ? 1.0 : 1 / r;
    } else if (model === 'solid') {
      eVal = r < 1 ? r : 1 / (r * r);
      uVal = r < 1 ? 1.5 - 0.5 * r * r : 1 / r;
    } else {
      eVal = r < 1 ? r : 1 / r;
      uVal = r < 1 ? 1.125 - 0.275 * r * r : Math.max(0.05, 0.85 - 0.55 * Math.log(r));
    }
    const yE = 172 - Math.min(1.5, eVal) * 86;
    const yU = 172 - Math.min(1.6, uVal) * 80;
    ptsE.push(`${x.toFixed(1)},${yE.toFixed(1)}`);
    ptsU.push(`${x.toFixed(1)},${yU.toFixed(1)}`);
    if (model === 'shell') {
      if (r < 1) ptsEInner.push(`${x.toFixed(1)},${yE.toFixed(1)}`);
      else ptsEOuter.push(`${x.toFixed(1)},${yE.toFixed(1)}`);
    }
  }
  const rEdgeX = 44 + 316 / 3;
  if (model === 'shell') {
    ptsEInner.unshift('44.0,172.0');
    ptsEInner.push(`${rEdgeX.toFixed(1)},172.0`);
    ptsEOuter.unshift(`${rEdgeX.toFixed(1)},86.0`);
  }

  const probeX = 44 + (probe / 3.0) * 316;
  const eAt =
    model === 'shell'
      ? probe < 1 ? 0 : 1 / (probe * probe)
      : model === 'solid'
        ? probe < 1 ? probe : 1 / (probe * probe)
        : probe < 1 ? probe : 1 / probe;

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>
          <RichInline text="交互图解 · 高斯定理对称静电场 $E(r)$ 与电势 $U(r)$ 分布" />
        </span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${model === 'shell' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setModel('shell')}>均匀带电球面</button>
          <button type="button" className={`btn btn--sm ${model === 'solid' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setModel('solid')}>均匀带电球体</button>
          <button type="button" className={`btn btn--sm ${model === 'cylinder' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setModel('cylinder')}>无限长圆柱</button>
        </div>
      </div>
      <div className="diagram-control-bar">
        <span>
          <RichInline text={`场点半径 $r/R = ${probe.toFixed(2)}$：`} />
        </span>
        <input type="range" min={0.1} max={3.0} step={0.05} value={probe} onChange={(e) => setProbe(parseFloat(e.target.value))} style={{ width: 150 }} />
        <span style={{ color: '#1E4DB7', fontWeight: 700 }}>
          <RichInline text={`$E/E(R) = ${eAt.toFixed(2)}$`} />
        </span>
        <span style={{ color: 'var(--color-text-3)' }}>
          <RichInline text={probe < 1 ? '（内部区域 $r < R$）' : '（外部区域 $r \\ge R$）'} />
        </span>
      </div>
      <div className="diagram-split">
        <div className="diagram-split__plot">
          <svg viewBox="0 0 390 202" className="diagram-svg" role="img" aria-label="高斯定理对称场强分布曲线">
            <rect x="0" y="0" width="390" height="202" fill="#F8F6F1" />
            <line x1="44" y1="172" x2="372" y2="172" stroke="#161614" strokeWidth="1.2" />
            <line x1="44" y1="22" x2="44" y2="176" stroke="#161614" strokeWidth="1.2" />
            <line x1={44 + 316 / 3} y1="24" x2={44 + 316 / 3} y2="172" stroke="#A79F8F" strokeWidth="1" strokeDasharray="4 3" />
            <line x1={probeX} y1="24" x2={probeX} y2="172" stroke="#A83324" strokeWidth="1.3" strokeDasharray="3 3" />
            <polyline points={ptsU.join(' ')} fill="none" stroke="#2B6B46" strokeWidth="1.8" strokeDasharray="5 3" />
            {model === 'shell' ? (
              <>
                <line x1={rEdgeX} y1="86" x2={rEdgeX} y2="172" stroke="#1E4DB7" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.6" />
                <polyline points={ptsEInner.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
                <polyline points={ptsEOuter.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
                <circle cx={rEdgeX} cy="172" r="3.5" fill="#F8F6F1" stroke="#1E4DB7" strokeWidth="1.8" />
                <circle cx={rEdgeX} cy="86" r="3.5" fill="#1E4DB7" />
              </>
            ) : (
              <polyline points={ptsE.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
            )}
            <text x={44 + 316 / 3 - 5} y="188" fontSize="11.5" fontFamily={SVG_MATH} fontStyle="italic" fill="#5D574C">R</text>
            <text x={44 + (2 * 316) / 3 - 8} y="188" fontSize="11.5" fontFamily={SVG_MATH} fill="#5D574C">2<tspan fontStyle="italic">R</tspan></text>
            <text x="364" y="188" fontSize="12" fontFamily={SVG_MATH} fontStyle="italic" fill="#161614">r</text>
            <text x="52" y="34" fontSize="11" fontFamily={SVG_FONT} fill="#1E4DB7" fontWeight="700">实线：电场强度 E(r)</text>
            <text x="52" y="50" fontSize="11" fontFamily={SVG_FONT} fill="#2B6B46">虚线：电势分布 U(r)</text>
          </svg>
        </div>
        <div className="diagram-formula-panel">
          <div className="diagram-formula-panel__title">
            <RichInline
              text={
                model === 'shell'
                  ? '均匀带电球面 $(q, R)$'
                  : model === 'solid'
                    ? '均匀带电实心球 $(q, R)$'
                    : '无限长均匀圆柱 $(\\rho, R)$'
              }
            />
          </div>
          <div className="diagram-formula-panel__row diagram-formula-panel__row--accent">
            <RichInline
              text={
                model === 'shell'
                  ? '内部（$r < R$）：$E = 0$（等势体！）'
                  : model === 'solid'
                    ? '内部（$r < R$）：$E = \\dfrac{qr}{4\\pi\\varepsilon_0 R^3} \\propto r$'
                    : '内部（$r < R$）：$E = \\dfrac{\\rho r}{2\\varepsilon_0} \\propto r$'
              }
            />
          </div>
          <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
            <RichInline
              text={
                model === 'cylinder'
                  ? '外部（$r > R$）：$E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r} \\propto \\dfrac{1}{r}$'
                  : '外部（$r > R$）：$E = \\dfrac{q}{4\\pi\\varepsilon_0 r^2} \\propto \\dfrac{1}{r^2}$'
              }
            />
          </div>
          <div className="diagram-formula-panel__row">
            <RichInline
              text={
                model === 'shell'
                  ? '球面内电势恒等于表面电势 $U = \\dfrac{q}{4\\pi\\varepsilon_0 R}$'
                  : model === 'solid'
                    ? '球心电势最高：$U(0) = \\dfrac{3}{2} U(R)$'
                    : '无界电荷分布须选有限处作零势点'
              }
            />
          </div>
          <div className="diagram-formula-panel__tip">
            <RichInline text="口诀：判对称画高斯面，通量只看面内净电量 $\sum q_i$" />
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ==================== 2. 电容器插电介质：断电源定 Q vs 接电源定 U ==================== */
function ConductorCapacitorDiagram() {
  const [conn, setConn] = useState<'disconnected' | 'connected'>('disconnected');
  const [er, setEr] = useState<number>(3.0);

  const qRatio = conn === 'disconnected' ? 1 : er;
  const cRatio = er;
  const uRatio = conn === 'disconnected' ? 1 / er : 1;
  const eRatio = conn === 'disconnected' ? 1 / er : 1;
  const wRatio = conn === 'disconnected' ? 1 / er : er;

  const bars = [
    { label: '电容 C', val: cRatio, note: `×${cRatio.toFixed(2)}（必增）`, color: '#1E4DB7' },
    { label: '电量 Q', val: qRatio, note: conn === 'disconnected' ? '恒定不变' : `×${qRatio.toFixed(2)}（电源补电）`, color: '#2B6B46' },
    { label: '电压 U', val: uRatio, note: conn === 'disconnected' ? `×${uRatio.toFixed(2)}（减小）` : '恒定不变', color: '#8B5A12' },
    { label: '场强 E', val: eRatio, note: conn === 'disconnected' ? `×${eRatio.toFixed(2)}（极化削弱）` : 'U/d 不变', color: '#6B4E9B' },
    { label: '能量 W', val: wRatio, note: conn === 'disconnected' ? `×${wRatio.toFixed(2)}（吸介质降能）` : `×${wRatio.toFixed(2)}（电源做功增能）`, color: '#A83324' },
  ];

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>
          <RichInline text="交互图解 · 平行板电容器插入电介质（高频易错：断电定 $Q$ vs 接电定 $U$）" />
        </span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${conn === 'disconnected' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setConn('disconnected')}>
            <RichInline text="断开电源（$Q$ 不变）" />
          </button>
          <button type="button" className={`btn btn--sm ${conn === 'connected' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setConn('connected')}>
            <RichInline text="始终接电源（$U$ 不变）" />
          </button>
        </div>
      </div>
      <div className="diagram-control-bar">
        <span>
          <RichInline text={`相对介电常数 $\\varepsilon_r = ${er.toFixed(1)}$：`} />
        </span>
        <input type="range" min={1.0} max={5.0} step={0.5} value={er} onChange={(e) => setEr(parseFloat(e.target.value))} style={{ width: 150 }} />
        <span style={{ color: '#A83324', fontWeight: 700 }}>
          <RichInline
            text={
              conn === 'disconnected'
                ? '$W = \\dfrac{Q^2}{2C} \\propto \\dfrac{1}{\\varepsilon_r}$（能量减小）'
                : '$W = \\dfrac{1}{2}CU^2 \\propto \\varepsilon_r$（能量增大）'
            }
          />
        </span>
      </div>
      <svg viewBox="0 0 640 198" className="diagram-svg" role="img" aria-label="插入电介质物理量变化对比">
        <rect x="0" y="0" width="640" height="198" fill="#F8F6F1" />
        <line x1="115" y1="20" x2="115" y2="180" stroke="#161614" strokeWidth="1.2" />
        <line x1={115 + 72} y1="20" x2={115 + 72} y2="180" stroke="#A79F8F" strokeWidth="1" strokeDasharray="4 3" />
        <text x={115 + 58} y="192" fontSize="10.5" fontFamily={SVG_FONT} fill="#5D574C">初始值 1.0×</text>
        {bars.map((b, i) => {
          const y = 26 + i * 31;
          const bw = Math.min(340, Math.max(8, b.val * 72));
          return (
            <g key={b.label}>
              <text x="20" y={y + 15} fontSize="12" fontFamily={SVG_FONT} fontWeight="700" fill="#161614">{b.label}</text>
              <rect x="116" y={y} width={bw} height="20" fill={b.color} opacity="0.86" />
              <text x={124 + bw} y={y + 14} fontSize="11.2" fontFamily={SVG_FONT} fontWeight="600" fill="#161614">{b.note}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/* ==================== 3. 安培环路定理：载流圆柱与同轴电缆 B(r) ==================== */
function AmpereMagneticDiagram() {
  const [geo, setGeo] = useState<'wire' | 'coax'>('coax');
  const [rVal, setRVal] = useState<number>(1.5); // in units of a=1, b=2, c=2.6

  const pts: string[] = [];
  for (let i = 0; i <= 150; i++) {
    const r = (i / 150) * 3.2;
    const x = 44 + (r / 3.2) * 316;
    let b = 0;
    if (geo === 'wire') {
      b = r <= 1 ? r : 1 / r;
    } else {
      const a = 1.0;
      const bIn = 2.0;
      const cOut = 2.6;
      if (r <= a) b = r / a;
      else if (r <= bIn) b = a / r;
      else if (r <= cOut) b = (a / r) * ((cOut * cOut - r * r) / (cOut * cOut - bIn * bIn));
      else b = 0;
    }
    const y = 172 - b * 124;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  const px = 44 + (rVal / 3.2) * 316;
  const regionLatex =
    geo === 'wire'
      ? rVal <= 1
        ? '柱内 $r < R$：$B = \\dfrac{\\mu_0 Ir}{2\\pi R^2}$（线性上升）'
        : '柱外 $r > R$：$B = \\dfrac{\\mu_0 I}{2\\pi r}$（反比下降）'
      : rVal <= 1
        ? '内芯 $r < a$：$B = \\dfrac{\\mu_0 Ir}{2\\pi a^2}$'
        : rVal <= 2
          ? '芯壳间隙 $a < r < b$：$B = \\dfrac{\\mu_0 I}{2\\pi r}$'
          : rVal <= 2.6
            ? '外管壁 $b < r < c$：反向回流逐步抵消'
            : '电缆外 $r > c$：$\\sum I_i = I - I = 0 \\Rightarrow B = 0$（磁屏蔽！）';

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>
          <RichInline text="交互图解 · 安培环路定理 $B(r)$ 分布（2024 A 卷计算第 22 题母题）" />
        </span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${geo === 'wire' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setGeo('wire')}>无限长实心圆柱</button>
          <button type="button" className={`btn btn--sm ${geo === 'coax' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setGeo('coax')}>
            <RichInline text="同轴电缆 $(a, b, c)$" />
          </button>
        </div>
      </div>
      <div className="diagram-control-bar">
        <span>
          <RichInline text={`观测点半径 $r/a = ${rVal.toFixed(2)}$：`} />
        </span>
        <input type="range" min={0.05} max={3.15} step={0.05} value={rVal} onChange={(e) => setRVal(parseFloat(e.target.value))} style={{ width: 150 }} />
        <span style={{ color: '#A83324', fontWeight: 700 }}>
          <RichInline text={regionLatex} />
        </span>
      </div>
      <div className="diagram-split">
        <div className="diagram-split__plot">
          <svg viewBox="0 0 390 200" className="diagram-svg" role="img" aria-label="同轴电缆磁场分布曲线">
            <rect x="0" y="0" width="390" height="200" fill="#F8F6F1" />
            <line x1="44" y1="172" x2="372" y2="172" stroke="#161614" strokeWidth="1.2" />
            <line x1="44" y1="22" x2="44" y2="176" stroke="#161614" strokeWidth="1.2" />
            {[1.0, ...(geo === 'coax' ? [2.0, 2.6] : [])].map((mark, idx) => {
              const mx = 44 + (mark / 3.2) * 316;
              const lbl = geo === 'wire' ? 'R' : ['a', 'b', 'c'][idx];
              return (
                <g key={lbl}>
                  <line x1={mx} y1="26" x2={mx} y2="172" stroke="#A79F8F" strokeWidth="1" strokeDasharray="4 3" />
                  <text x={mx - 4} y="188" fontSize="12" fontFamily={SVG_MATH} fontStyle="italic" fill="#5D574C">{lbl}</text>
                </g>
              );
            })}
            <line x1={px} y1="24" x2={px} y2="172" stroke="#A83324" strokeWidth="1.3" strokeDasharray="3 3" />
            <polyline points={pts.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
            <text x="52" y="34" fontSize="11" fontFamily={SVG_FONT} fill="#1E4DB7" fontWeight="700">磁感应强度 B(r)</text>
            <text x="362" y="188" fontSize="12" fontFamily={SVG_MATH} fontStyle="italic" fill="#161614">r</text>
          </svg>
        </div>
        <div className="diagram-formula-panel">
          <div className="diagram-formula-panel__title">同轴电缆四区得分模板</div>
          <div className="diagram-formula-panel__row">
            <RichInline text="1. $r < a$：$I_{\text{内}} = I\cdot\dfrac{r^2}{a^2} \Rightarrow B = \dfrac{\mu_0 Ir}{2\pi a^2}$" />
          </div>
          <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
            <RichInline text="2. $a < r < b$：$I_{\text{内}} = I \Rightarrow B = \dfrac{\mu_0 I}{2\pi r}$" />
          </div>
          <div className="diagram-formula-panel__row">
            <RichInline text="3. $b < r < c$：$I_{\text{内}} = I\cdot\dfrac{c^2-r^2}{c^2-b^2}$" />
          </div>
          <div className="diagram-formula-panel__row diagram-formula-panel__row--accent">
            <RichInline text="4. $r > c$：$I_{\text{内}} = I - I = 0 \Rightarrow B = 0$" />
          </div>
          <div className="diagram-formula-panel__tip">
            <RichInline text="切记：安培环路定理 $\oint \vec{B}\cdot\mathrm{d}\vec{l} = \mu_0\sum I_i$ 仅看穿过回路的净电流！" />
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ==================== 4. 电磁感应：动生转棒 vs 感生涡旋电场 ==================== */
function EmInductionDiagram() {
  const [mode, setMode] = useState<'motional' | 'induced'>('motional');
  const [pivotRatio, setPivotRatio] = useState<number>(0.33); // |ac|/L

  const uca = 0.5 * pivotRatio * pivotRatio;
  const ucb = 0.5 * (1 - pivotRatio) * (1 - pivotRatio);
  const uab = ucb - uca;

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>
          <RichInline text="交互图解 · 动生电动势（转动导体棒）与感生涡旋电场 $E_i(r)$" />
        </span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${mode === 'motional' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setMode('motional')}>偏心转动导体棒</button>
          <button type="button" className={`btn btn--sm ${mode === 'induced' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setMode('induced')}>圆柱变磁场感生电场</button>
        </div>
      </div>
      {mode === 'motional' ? (
        <>
          <div className="diagram-control-bar">
            <span>
              <RichInline text={`转轴位置 $|ac|/L = ${pivotRatio.toFixed(2)}$（2024 A 卷填空 15 为 $\\frac{1}{3}$）：`} />
            </span>
            <input type="range" min={0} max={0.5} step={0.01} value={pivotRatio} onChange={(e) => setPivotRatio(parseFloat(e.target.value))} style={{ width: 140 }} />
            <span style={{ color: '#1E4DB7', fontWeight: 700 }}>
              <RichInline text={`$|U_a - U_b| = ${Math.abs(uab).toFixed(3)}\\,B\\omega L^2$`} />
            </span>
          </div>
          <div className="diagram-split">
            <div className="diagram-split__plot">
              <svg viewBox="0 0 360 190" className="diagram-svg" role="img" aria-label="偏心转动导体棒动生电动势">
                <rect x="0" y="0" width="360" height="190" fill="#F8F6F1" />
                <rect x="18" y="18" width="324" height="154" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1" />
                {[54, 114, 174, 234, 294].map((x) =>
                  [48, 94, 140].map((y) => (
                    <text key={`${x}-${y}`} x={x} y={y} fontSize="13" fill="#A79F8F">×</text>
                  )),
                )}
                <line x1="54" y1="95" x2="314" y2="95" stroke="#161614" strokeWidth="5" />
                <circle cx={54 + pivotRatio * 260} cy="95" r="7" fill="#A83324" />
                <path
                  d={`M ${(54 + pivotRatio * 260 + 24).toFixed(1)} 95 A 24 24 0 0 0 ${(54 + pivotRatio * 260).toFixed(1)} 71`}
                  fill="none"
                  stroke="#1E4DB7"
                  strokeWidth="1.8"
                />
                <polygon
                  points={`${(54 + pivotRatio * 260 - 2).toFixed(1)},71 ${(54 + pivotRatio * 260 + 6).toFixed(1)},67 ${(54 + pivotRatio * 260 + 5).toFixed(1)},75`}
                  fill="#1E4DB7"
                />
                <text x="46" y="122" fontSize="13" fontFamily={SVG_MATH} fontStyle="italic" fontWeight="700" fill="#161614">a</text>
                <text x={60 + pivotRatio * 260} y="66" fontSize="12" fontFamily={SVG_FONT} fontWeight="700" fill="#A83324">c 转轴 ω</text>
                <text x="310" y="122" fontSize="13" fontFamily={SVG_MATH} fontStyle="italic" fontWeight="700" fill="#161614">b</text>
                <text x="30" y="38" fontSize="11" fontFamily={SVG_FONT} fill="#5D574C">均匀磁场 B 垂直纸面向里 (×)</text>
              </svg>
            </div>
            <div className="diagram-formula-panel">
              <div className="diagram-formula-panel__title">
                <RichInline text="分段积分公式 $\varepsilon = \dfrac{1}{2}B\omega l^2$" />
              </div>
              <div className="diagram-formula-panel__row">
                <RichInline text={`$ac$ 段：$|U_c - U_a| = ${uca.toFixed(3)}\\,B\\omega L^2$`} />
              </div>
              <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
                <RichInline text={`$cb$ 段：$|U_c - U_b| = ${ucb.toFixed(3)}\\,B\\omega L^2$`} />
              </div>
              <div className="diagram-formula-panel__row diagram-formula-panel__row--accent">
                <RichInline text={`两端电势差：$|U_a - U_b| = ${Math.abs(uab).toFixed(3)}\\,B\\omega L^2$`} />
              </div>
              <div className="diagram-formula-panel__tip">
                <RichInline text="电势高低由 $\vec{v}\times\vec{B}$ 指向正极判定，转轴 $c$ 两侧电动势指向相反！" />
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="diagram-split">
          <div className="diagram-split__plot">
            <svg viewBox="0 0 340 190" className="diagram-svg" role="img" aria-label="圆柱变化磁场激发的感生涡旋电场">
              <rect x="0" y="0" width="340" height="190" fill="#F8F6F1" />
              <circle cx="170" cy="96" r="56" fill="#E9EFFB" stroke="#1E4DB7" strokeWidth="1.8" />
              <circle cx="170" cy="96" r="32" fill="none" stroke="#A83324" strokeWidth="1.4" strokeDasharray="4 3" />
              <polygon points="164,64 173,60 173,68" fill="#A83324" />
              <polygon points="176,128 167,124 167,132" fill="#A83324" />
              <circle cx="170" cy="96" r="76" fill="none" stroke="#2B6B46" strokeWidth="1.4" strokeDasharray="4 3" />
              <polygon points="164,20 173,16 173,24" fill="#2B6B46" />
              <polygon points="176,172 167,168 167,176" fill="#2B6B46" />
              <polygon points="246,90 242,99 250,99" fill="#2B6B46" />
              <polygon points="94,102 90,93 98,93" fill="#2B6B46" />
              <text x="136" y="100" fontSize="12.5" fontFamily={SVG_FONT} fontWeight="700" fill="#1E4DB7">⊗ dB/dt &gt; 0</text>
              <text x="186" y="18" fontSize="11" fontFamily={SVG_FONT} fill="#2B6B46" fontWeight="600">逆时针涡旋电场 Ei</text>
              <text x="230" y="110" fontSize="12" fontFamily={SVG_MATH} fontStyle="italic" fill="#1E4DB7">R</text>
            </svg>
          </div>
          <div className="diagram-formula-panel">
            <div className="diagram-formula-panel__title">
              <RichInline text="圆柱区变化磁场感生电场 $E_i(r)$" />
            </div>
            <div className="diagram-formula-panel__row diagram-formula-panel__row--accent">
              <RichInline text="圆柱内（$r < R$）：$E_i = \dfrac{r}{2}\left|\dfrac{\mathrm{d}B}{\mathrm{d}t}\right| \propto r$" />
            </div>
            <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
              <RichInline text="圆柱外（$r > R$）：$E_i = \dfrac{R^2}{2r}\left|\dfrac{\mathrm{d}B}{\mathrm{d}t}\right| \propto \dfrac{1}{r}$" />
            </div>
            <div className="diagram-formula-panel__row">
              <RichInline text="2024 A 卷第 23 题闭合回路：$\varepsilon = \left|\dfrac{\mathrm{d}\Phi}{\mathrm{d}t}\right| = (S_{\text{扇形}} - S_{\triangle Oab})\dfrac{\mathrm{d}B}{\mathrm{d}t}$" />
            </div>
            <div className="diagram-formula-panel__tip">
              <RichInline text="感生电场 $\oint \vec{E}_i\cdot\mathrm{d}\vec{l} \neq 0$，为非保守涡旋场，无法定义单值电势！" />
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}

/* ==================== 5. 麦克斯韦方程组与平面电磁波 ==================== */
function MaxwellEmWaveDiagram() {
  const [phase, setPhase] = useState<number>(0);

  const ptsE: string[] = [];
  const ptsB: string[] = [];
  const stems: Array<{ x0: number; ey: number; bx: number; by: number; s: number }> = [];
  for (let i = 0; i <= 100; i++) {
    const x = 48 + i * 3.0;
    const rad = (i / 100) * Math.PI * 4 - (phase * Math.PI) / 180;
    const s = Math.sin(rad);
    const ey = 100 - s * 54;
    const bx = x - s * 16;
    const by = 100 + s * 26;
    ptsE.push(`${x.toFixed(1)},${ey.toFixed(1)}`);
    ptsB.push(`${bx.toFixed(1)},${by.toFixed(1)}`);
    if (i % 6 === 0 && Math.abs(s) > 0.16) {
      stems.push({ x0: x, ey, bx, by, s });
    }
  }

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>
          <RichInline text="交互图解 · 平面电磁波横波结构（$\vec{E} \perp \vec{B} \perp \vec{u}$，同相传播）" />
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
          <span>相位推进：</span>
          <input type="range" min={0} max={360} step={15} value={phase} onChange={(e) => setPhase(parseInt(e.target.value, 10))} style={{ width: 120 }} />
          <strong>
            <RichInline text={`$${phase}^\\circ$`} />
          </strong>
        </div>
      </div>
      <div className="diagram-split">
        <div className="diagram-split__plot">
          <svg viewBox="0 0 385 198" className="diagram-svg" role="img" aria-label="平面电磁波横波相位图">
            <rect x="0" y="0" width="385" height="198" fill="#F8F6F1" />
            {/* Right-handed 3D axes: E up, u right, B out-down-left */}
            <line x1="48" y1="100" x2="366" y2="100" stroke="#161614" strokeWidth="1.3" />
            <polygon points="370,100 362,96 362,104" fill="#161614" />
            <line x1="48" y1="100" x2="48" y2="30" stroke="#1E4DB7" strokeWidth="1.4" />
            <polygon points="48,26 44,34 52,34" fill="#1E4DB7" />
            <line x1="48" y1="100" x2="22" y2="142" stroke="#2B6B46" strokeWidth="1.4" />
            <polygon points="20,146 21,137 28,141" fill="#2B6B46" />
            <text x="54" y="34" fontSize="11" fontFamily={SVG_MATH} fontStyle="italic" fontWeight="700" fill="#1E4DB7">E</text>
            <text x="14" y="156" fontSize="11" fontFamily={SVG_MATH} fontStyle="italic" fontWeight="700" fill="#2B6B46">B</text>
            {stems.map((st, idx) => (
              <g key={idx}>
                <line x1={st.x0} y1="100" x2={st.x0} y2={st.ey} stroke="#1E4DB7" strokeWidth="1.15" opacity="0.65" />
                <line x1={st.x0} y1="100" x2={st.bx} y2={st.by} stroke="#2B6B46" strokeWidth="1.15" opacity="0.65" />
              </g>
            ))}
            <polyline points={ptsB.join(' ')} fill="none" stroke="#2B6B46" strokeWidth="2.0" strokeDasharray="4 2" />
            <polyline points={ptsE.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
            <text x="74" y="26" fontSize="11" fontFamily={SVG_FONT} fill="#1E4DB7" fontWeight="700">E 矢量（竖直偏振）</text>
            <text x="208" y="26" fontSize="11" fontFamily={SVG_FONT} fill="#2B6B46" fontWeight="700">B 矢量（垂直纸面向外）</text>
            <text x="342" y="118" fontSize="11.5" fontFamily={SVG_FONT} fill="#161614">传播 u</text>
          </svg>
        </div>
        <div className="diagram-formula-panel">
          <div className="diagram-formula-panel__title">平面电磁波五大必考性质</div>
          <div className="diagram-formula-panel__row">
            <RichInline text="1. 横波：$\vec{E}\perp\vec{B}\perp\vec{u}$，且 $\vec{E}\times\vec{H}$ 与 $\vec{u}$ 同向" />
          </div>
          <div className="diagram-formula-panel__row">
            <RichInline text="2. 同相：$\vec{E}$ 与 $\vec{B}$ 同时达峰、同时过零" />
          </div>
          <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
            <RichInline text="3. 振幅比：$\dfrac{E}{B} = u = \dfrac{1}{\sqrt{\varepsilon\mu}}$（真空为 $c$）" />
          </div>
          <div className="diagram-formula-panel__row">
            <RichInline text="4. 能量均分：$w_e = w_m = \dfrac{1}{2}\varepsilon E^2 = \dfrac{B^2}{2\mu}$" />
          </div>
          <div className="diagram-formula-panel__row diagram-formula-panel__row--accent">
            <RichInline text="5. 坡印廷矢量：$\vec{S} = \vec{E}\times\vec{H}$（能流密度）" />
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ==================== 6. 狭义相对论洛伦兹因子与时空动力学 ==================== */
function RelativityLorentzDiagram() {
  const [beta, setBeta] = useState<number>(0.8);
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const lRatio = 1 / gamma;
  const ekRatio = gamma - 1;

  const pts: string[] = [];
  for (let i = 0; i <= 98; i++) {
    const b = i / 100;
    const g = 1 / Math.sqrt(1 - b * b);
    const x = 44 + b * 310;
    const y = 172 - Math.min(5.0, g - 1) * 28;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const px = 44 + beta * 310;
  const py = 172 - Math.min(5.0, gamma - 1) * 28;

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>
          <RichInline text="交互图解 · 狭义相对论洛伦兹因子 $\gamma$、时钟延缓、尺缩与质能计算器" />
        </span>
        <div className="mock-pager">
          <button type="button" className="btn btn--sm btn--quiet" onClick={() => setBeta(0.6)}>
            <RichInline text="$0.6c\;(\gamma=\frac{5}{4})$" />
          </button>
          <button type="button" className="btn btn--sm btn--quiet" onClick={() => setBeta(0.8)}>
            <RichInline text="$0.8c\;(\gamma=\frac{5}{3})$" />
          </button>
          <button type="button" className="btn btn--sm btn--quiet" onClick={() => setBeta(0.866)}>
            <RichInline text="$\frac{\sqrt{3}}{2}c\;(\gamma=2)$" />
          </button>
        </div>
      </div>
      <div className="diagram-control-bar">
        <span>
          <RichInline text={`速率比 $\\beta = v/c = ${beta.toFixed(3)}$：`} />
        </span>
        <input type="range" min={0.0} max={0.98} step={0.01} value={beta} onChange={(e) => setBeta(parseFloat(e.target.value))} style={{ width: 150 }} />
        <span style={{ color: '#A83324', fontWeight: 700 }}>
          <RichInline text={`$\\gamma = ${gamma.toFixed(3)}$`} />
        </span>
      </div>
      <div className="diagram-split">
        <div className="diagram-split__plot">
          <svg viewBox="0 0 385 198" className="diagram-svg" role="img" aria-label="洛伦兹因子随速度变化曲线">
            <rect x="0" y="0" width="385" height="198" fill="#F8F6F1" />
            <line x1="44" y1="172" x2="366" y2="172" stroke="#161614" strokeWidth="1.2" />
            <line x1="44" y1="22" x2="44" y2="176" stroke="#161614" strokeWidth="1.2" />
            <polyline points={pts.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
            <circle cx={px} cy={py} r="5.5" fill="#A83324" />
            <text x="52" y="34" fontSize="11" fontFamily={SVG_FONT} fill="#1E4DB7" fontWeight="700">相对论动能 Ek / (m0 c²) = γ - 1</text>
            <text x="342" y="188" fontSize="11.5" fontFamily={SVG_MATH} fontStyle="italic" fill="#161614">v / c</text>
          </svg>
        </div>
        <div className="diagram-formula-panel">
          <div className="diagram-formula-panel__title">
            <RichInline text={`当前速率 $v = ${beta.toFixed(2)}c$ 实时读数`} />
          </div>
          <div className="diagram-formula-panel__row">
            <RichInline text={`洛伦兹因子：$\\gamma = \\dfrac{1}{\\sqrt{1-v^2/c^2}} = ${gamma.toFixed(3)}$`} />
          </div>
          <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
            <RichInline text={`时钟延缓：$\\Delta t = ${gamma.toFixed(3)}\\,\\Delta\\tau$`} />
          </div>
          <div className="diagram-formula-panel__row">
            <RichInline text={`长度收缩：$l = ${lRatio.toFixed(3)}\\,l_0$`} />
          </div>
          <div className="diagram-formula-panel__row diagram-formula-panel__row--accent">
            <RichInline text={`加速做功：$W = E_k = ${ekRatio.toFixed(3)}\\,m_0c^2$`} />
          </div>
          <div className="diagram-formula-panel__tip">
            <RichInline text="2024 A 卷填 16：$v=0.8c \Rightarrow W=(\frac{5}{3}-1)m_0c^2=\frac{2}{3}m_0c^2$" />
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ==================== 7. 光电效应与康普顿散射交互 ==================== */
function PhotoelectricComptonDiagram() {
  const [mode, setMode] = useState<'photo' | 'compton'>('compton');
  const [phiDeg, setPhiDeg] = useState<number>(90);
  const deltaLambdaPm = 2.426 * (1 - Math.cos((phiDeg * Math.PI) / 180));

  const ptsC: string[] = [];
  for (let d = 0; d <= 180; d += 3) {
    const x = 44 + (d / 180) * 310;
    const dl = 2.426 * (1 - Math.cos((d * Math.PI) / 180));
    const y = 170 - (dl / 5.2) * 136;
    ptsC.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const cx = 44 + (phiDeg / 180) * 310;
  const cy = 170 - (deltaLambdaPm / 5.2) * 136;

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>
          <RichInline text="交互图解 · 康普顿散射 $\Delta\lambda(\varphi)$ 与爱因斯坦光电效应方程" />
        </span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${mode === 'compton' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setMode('compton')}>康普顿散射</button>
          <button type="button" className={`btn btn--sm ${mode === 'photo' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setMode('photo')}>光电效应曲线</button>
        </div>
      </div>
      {mode === 'compton' ? (
        <>
          <div className="diagram-control-bar">
            <span>
              <RichInline text={`散射角 $\\varphi = ${phiDeg}^\\circ$：`} />
            </span>
            <input type="range" min={0} max={180} step={5} value={phiDeg} onChange={(e) => setPhiDeg(parseInt(e.target.value, 10))} style={{ width: 150 }} />
            <span style={{ color: '#A83324', fontWeight: 700 }}>
              <RichInline text={`$\\Delta\\lambda = ${deltaLambdaPm.toFixed(3)}\\,\\mathrm{pm} = ${(deltaLambdaPm / 2.426).toFixed(2)}\\,\\lambda_C$`} />
            </span>
          </div>
          <div className="diagram-split">
            <div className="diagram-split__plot">
              <svg viewBox="0 0 385 196" className="diagram-svg" role="img" aria-label="康普顿散射波长偏移曲线">
                <rect x="0" y="0" width="385" height="196" fill="#F8F6F1" />
                <line x1="44" y1="170" x2="366" y2="170" stroke="#161614" strokeWidth="1.2" />
                <line x1="44" y1="22" x2="44" y2="174" stroke="#161614" strokeWidth="1.2" />
                <polyline points={ptsC.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
                <circle cx={cx} cy={cy} r="5.5" fill="#A83324" />
                <text x="190" y="186" fontSize="11" fontFamily={SVG_MATH} fill="#5D574C">90°</text>
                <text x="342" y="186" fontSize="11" fontFamily={SVG_MATH} fill="#5D574C">180°</text>
                <text x="52" y="34" fontSize="11" fontFamily={SVG_FONT} fill="#1E4DB7" fontWeight="700">波长增量 Δλ(φ)</text>
              </svg>
            </div>
            <div className="diagram-formula-panel">
              <div className="diagram-formula-panel__title">康普顿散射核心结论</div>
              <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
                <RichInline text="$\Delta\lambda = \lambda - \lambda_0 = \lambda_C(1 - \cos\varphi)$" />
              </div>
              <div className="diagram-formula-panel__row">
                <RichInline text="$\lambda_C = \dfrac{h}{m_0c} \approx 2.426\times 10^{-12}\,\mathrm{m} = 2.426\,\mathrm{pm}$" />
              </div>
              <div className="diagram-formula-panel__row">
                <RichInline text="$\varphi = 90^\circ \to \Delta\lambda = \lambda_C$；$\varphi = 180^\circ \to \Delta\lambda = 2\lambda_C$" />
              </div>
              <div className="diagram-formula-panel__tip">
                <RichInline text="$\Delta\lambda$ 仅与散射角 $\varphi$ 有关，与入射光波长及散射物质种类均无关！" />
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="diagram-split">
          <div className="diagram-split__plot">
            <svg viewBox="0 0 385 196" className="diagram-svg" role="img" aria-label="光电效应遏止电压与频率关系">
              <rect x="0" y="0" width="385" height="196" fill="#F8F6F1" />
              <line x1="44" y1="138" x2="364" y2="138" stroke="#161614" strokeWidth="1.2" />
              <line x1="76" y1="22" x2="76" y2="182" stroke="#161614" strokeWidth="1.2" />
              <line x1="76" y1="176.5" x2="146" y2="138" stroke="#A79F8F" strokeWidth="1.6" strokeDasharray="5 3" />
              <line x1="146" y1="138" x2="346" y2="28" stroke="#1E4DB7" strokeWidth="2.4" />
              <circle cx="146" cy="138" r="4.5" fill="#A83324" />
              <text x="136" y="156" fontSize="11.5" fontFamily={SVG_FONT} fontWeight="700" fill="#A83324">ν₀ = A / h</text>
              <text x="82" y="178" fontSize="11.5" fontFamily={SVG_MATH} fill="#5D574C">-A</text>
              <text x="205" y="64" fontSize="11" fontFamily={SVG_FONT} fontWeight="700" fill="#1E4DB7">斜率 k = h（或 Ua-ν 斜率 h/e）</text>
            </svg>
          </div>
          <div className="diagram-formula-panel">
            <div className="diagram-formula-panel__title">2024 A/B 卷简答第 2 题要点</div>
            <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
              <RichInline text="$h\nu = \dfrac{1}{2}mv_m^2 + A = eU_a + A$" />
            </div>
            <div className="diagram-formula-panel__row">
              <RichInline text="1. 红限 $\nu_0 = \dfrac{A}{h}$：$\nu < \nu_0$ 无论光多强均不逸出" />
            </div>
            <div className="diagram-formula-panel__row">
              <RichInline text="2. 遏止电压 $U_a$ 仅随频率 $\nu$ 线性增大，与光强无关" />
            </div>
            <div className="diagram-formula-panel__row">
              <RichInline text="3. 饱和电流 $I_m \propto$ 光强（单位时间光子数）" />
            </div>
            <div className="diagram-formula-panel__tip">
              <RichInline text="4. 瞬时性：电子一次吸收单个光子能量 $h\nu$，无需能量积累" />
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}

/* ==================== 8. 氢原子能级跃迁与一维无限深势阱波函数 ==================== */
function HydrogenQuantumDiagram() {
  const [tab, setTab] = useState<'well' | 'bohr'>('well');
  const [nState, setNState] = useState<number>(1);

  const ptsPsi: string[] = [];
  const ptsProb: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const u = i / 120; // x / a
    const x = 48 + u * 280;
    const psi = Math.sin(nState * Math.PI * u);
    const prob = psi * psi;
    ptsPsi.push(`${x.toFixed(1)},${(102 - psi * 46).toFixed(1)}`);
    ptsProb.push(`${x.toFixed(1)},${(170 - prob * 116).toFixed(1)}`);
  }

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>
          <RichInline text="交互图解 · 一维无限深势阱波函数 $\psi_n(x)$ 与氢原子能级跃迁" />
        </span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${tab === 'well' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setTab('well')}>一维无限深势阱</button>
          <button type="button" className={`btn btn--sm ${tab === 'bohr' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setTab('bohr')}>氢原子能级谱系</button>
        </div>
      </div>
      {tab === 'well' ? (
        <>
          <div className="diagram-control-bar">
            <span>
              <RichInline text="量子数 $n$：" />
            </span>
            {[1, 2, 3, 4].map((n) => (
              <button key={n} type="button" className={`btn btn--sm ${nState === n ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setNState(n)}>
                <RichInline text={`$n = ${n}$`} />
              </button>
            ))}
            <span style={{ color: '#A83324', fontWeight: 700 }}>
              <RichInline text={`$E_${nState} = ${nState * nState}E_1$ · 内部节点数 $= ${nState - 1}$`} />
            </span>
          </div>
          <div className="diagram-split">
            <div className="diagram-split__plot">
              <svg viewBox="0 0 380 198" className="diagram-svg" role="img" aria-label="一维无限深势阱概率密度分布">
                <rect x="0" y="0" width="380" height="198" fill="#F8F6F1" />
                <line x1="48" y1="24" x2="48" y2="174" stroke="#161614" strokeWidth="2.4" />
                <line x1="328" y1="24" x2="328" y2="174" stroke="#161614" strokeWidth="2.4" />
                <line x1="44" y1="170" x2="332" y2="170" stroke="#161614" strokeWidth="1.2" />
                <line x1="48" y1="102" x2="328" y2="102" stroke="#CFC8BA" strokeWidth="1" strokeDasharray="3 3" />
                <polyline points={ptsPsi.join(' ')} fill="none" stroke="#A79F8F" strokeWidth="1.5" strokeDasharray="4 3" />
                <polyline points={ptsProb.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
                <text x="44" y="188" fontSize="11.5" fontFamily={SVG_MATH} fill="#161614">0</text>
                <text x="180" y="188" fontSize="11.5" fontFamily={SVG_MATH} fontStyle="italic" fill="#5D574C">a/2</text>
                <text x="324" y="188" fontSize="11.5" fontFamily={SVG_MATH} fontStyle="italic" fill="#161614">a</text>
                <text x="58" y="34" fontSize="11" fontFamily={SVG_FONT} fill="#1E4DB7" fontWeight="700">实线：概率密度 |ψn(x)|²</text>
                <text x="206" y="34" fontSize="11" fontFamily={SVG_FONT} fill="#5D574C">灰虚线：波函数 ψn(x)</text>
              </svg>
            </div>
            <div className="diagram-formula-panel">
              <div className="diagram-formula-panel__title">势阱高频考题速记</div>
              <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
                <RichInline text="能量量子化：$E_n = \dfrac{n^2h^2}{8ma^2}$，$\psi_n(x)=\sqrt{\dfrac{2}{a}}\sin\dfrac{n\pi x}{a}$" />
              </div>
              <div className="diagram-formula-panel__row">
                <RichInline text="最大概率位置：$n=1$ 在 $\frac{a}{2}$；$n=2$ 在 $\frac{a}{4}, \frac{3a}{4}$" />
              </div>
              <div className="diagram-formula-panel__row diagram-formula-panel__row--accent">
                <RichInline text="经典积分（$n=1$）：$P\left(\frac{a}{4}\sim\frac{3a}{4}\right) = \dfrac{1}{2}+\dfrac{1}{\pi} \approx 81.8\%$" />
              </div>
              <div className="diagram-formula-panel__tip">
                <RichInline text="归一化条件：$\displaystyle\int_0^a |\psi_n(x)|^2\,\mathrm{d}x = 1$" />
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="diagram-split">
          <div className="diagram-split__plot">
            <svg viewBox="0 0 380 198" className="diagram-svg" role="img" aria-label="氢原子能级跃迁图">
              <rect x="0" y="0" width="380" height="198" fill="#F8F6F1" />
              {[
                { n: 1, e: '-13.60 eV', y: 168 },
                { n: 2, e: '-3.40 eV', y: 78 },
                { n: 3, e: '-1.51 eV', y: 54 },
                { n: 4, e: '-0.85 eV', y: 39 },
                { n: 0, e: '0 eV 电离', y: 24 },
              ].map((lv) => (
                <g key={lv.n}>
                  <line x1="56" y1={lv.y} x2="356" y2={lv.y} stroke={lv.n === 0 ? '#A79F8F' : '#161614'} strokeWidth={lv.n === 0 ? 1 : 1.5} strokeDasharray={lv.n === 0 ? '4 3' : undefined} />
                  <text x="16" y={lv.y + 4} fontSize="10.8" fontFamily={SVG_MATH} fill="#5D574C">{lv.n ? `n=${lv.n}` : 'n=∞'}</text>
                  <text x="278" y={lv.y - 3} fontSize="10.2" fontFamily={SVG_FONT} fill="#373632">{lv.e}</text>
                </g>
              ))}
              <line x1="108" y1="78" x2="108" y2="160" stroke="#A83324" strokeWidth="2.2" />
              <polygon points="108,167 103,159 113,159" fill="#A83324" />
              <line x1="138" y1="54" x2="138" y2="160" stroke="#A83324" strokeWidth="2.2" />
              <polygon points="138,167 133,159 143,159" fill="#A83324" />
              <text x="86" y="185" fontSize="10.8" fontFamily={SVG_FONT} fontWeight="700" fill="#A83324">赖曼系 紫外</text>
              <line x1="196" y1="54" x2="196" y2="71" stroke="#1E4DB7" strokeWidth="2.2" />
              <polygon points="196,77 192,70 200,70" fill="#1E4DB7" />
              <line x1="224" y1="39" x2="224" y2="71" stroke="#1E4DB7" strokeWidth="2.2" />
              <polygon points="224,77 220,70 228,70" fill="#1E4DB7" />
              <text x="176" y="96" fontSize="10.8" fontFamily={SVG_FONT} fontWeight="700" fill="#1E4DB7">巴耳末系 可见光</text>
            </svg>
          </div>
          <div className="diagram-formula-panel">
            <div className="diagram-formula-panel__title">玻尔理论必考换算</div>
            <div className="diagram-formula-panel__row diagram-formula-panel__row--info">
              <RichInline text="$E_n = -\dfrac{13.6}{n^2}\,\mathrm{eV}$；$r_n = n^2 r_1$" />
            </div>
            <div className="diagram-formula-panel__row diagram-formula-panel__row--accent">
              <RichInline text="赖曼系最长波：$2 \to 1$，$\Delta E = 10.2\,\mathrm{eV}$" />
            </div>
            <div className="diagram-formula-panel__row">
              <RichInline text="波长关系：$\dfrac{1}{\lambda_3} = \dfrac{1}{\lambda_1} + \dfrac{1}{\lambda_2}$" />
            </div>
            <div className="diagram-formula-panel__row">
              <RichInline text="激发至 $n=3$ 最多发 $C_3^2 = 3$ 条谱线" />
            </div>
            <div className="diagram-formula-panel__tip">
              <RichInline text="2024 A 填 19 / B 填 18 / 雨课堂作业高频" />
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}
