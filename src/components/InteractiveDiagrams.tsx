import { useState } from 'react';
import type { DiagramType } from '../types';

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

/* ==================== 1. 高斯定理对称场强与电势分布 ==================== */
function GaussSymmetryDiagram() {
  const [model, setModel] = useState<'shell' | 'solid' | 'cylinder'>('solid');
  const [probe, setProbe] = useState<number>(1.0); // r / R in [0.1, 3.0]

  const ptsE: string[] = [];
  const ptsU: string[] = [];
  for (let i = 1; i <= 120; i++) {
    const r = (i / 120) * 3.0;
    const x = 44 + (r / 3.0) * 320;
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
      uVal = r < 1 ? 1.2 - 0.35 * r * r : Math.max(0.05, 0.85 - 0.55 * Math.log(r));
    }
    const yE = 172 - Math.min(1.5, eVal) * 86;
    const yU = 172 - Math.min(1.6, uVal) * 80;
    ptsE.push(`${x.toFixed(1)},${yE.toFixed(1)}`);
    ptsU.push(`${x.toFixed(1)},${yU.toFixed(1)}`);
  }

  const probeX = 44 + (probe / 3.0) * 320;
  const eAt =
    model === 'shell'
      ? probe < 1 ? 0 : 1 / (probe * probe)
      : model === 'solid'
        ? probe < 1 ? probe : 1 / (probe * probe)
        : probe < 1 ? probe : 1 / probe;

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>交互图解 · 高斯定理对称静电场 E(r) 与电势 U(r) 分布</span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${model === 'shell' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setModel('shell')}>均匀带电球面</button>
          <button type="button" className={`btn btn--sm ${model === 'solid' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setModel('solid')}>均匀带电球体</button>
          <button type="button" className={`btn btn--sm ${model === 'cylinder' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setModel('cylinder')}>无限长圆柱</button>
        </div>
      </div>
      <div style={{ padding: '6px 12px', display: 'flex', gap: '12px', alignItems: 'center', fontSize: '13px', flexWrap: 'wrap' }}>
        <span>场点半径 r / R = <strong>{probe.toFixed(2)}</strong>：</span>
        <input type="range" min={0.1} max={3.0} step={0.05} value={probe} onChange={(e) => setProbe(parseFloat(e.target.value))} style={{ width: 150 }} />
        <span style={{ color: '#1E4DB7', fontWeight: 700 }}>E / E(R) = {eAt.toFixed(2)}</span>
        <span style={{ color: '#66635B' }}>（{probe < 1 ? '内部区域 r < R' : '外部区域 r ≥ R'}）</span>
      </div>
      <svg viewBox="0 0 640 202" className="diagram-svg" role="img" aria-label="高斯定理对称场强分布曲线">
        <rect x="0" y="0" width="640" height="202" fill="#F8F6F1" />
        <line x1="44" y1="172" x2="376" y2="172" stroke="#161614" strokeWidth="1.2" />
        <line x1="44" y1="22" x2="44" y2="176" stroke="#161614" strokeWidth="1.2" />
        <line x1={44 + 320 / 3} y1="24" x2={44 + 320 / 3} y2="172" stroke="#A79F8F" strokeWidth="1" strokeDasharray="4 3" />
        <line x1={probeX} y1="24" x2={probeX} y2="172" stroke="#A83324" strokeWidth="1.2" strokeDasharray="3 3" />
        <polyline points={ptsU.join(' ')} fill="none" stroke="#2B6B46" strokeWidth="1.8" strokeDasharray="5 3" />
        <polyline points={ptsE.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
        <text x={44 + 320 / 3 - 5} y="188" fontSize="11" fill="#66635B">R</text>
        <text x={44 + 640 / 3 - 6} y="188" fontSize="11" fill="#66635B">2R</text>
        <text x="366" y="188" fontSize="11" fill="#161614">r</text>
        <text x="52" y="34" fontSize="11" fill="#1E4DB7" fontWeight="700">实线：电场强度 E(r)</text>
        <text x="52" y="50" fontSize="11" fill="#2B6B46">虚线：电势分布 U(r)</text>
        <rect x="396" y="20" width="226" height="162" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
        <text x="410" y="44" fontSize="12.5" fontWeight="700" fill="#161614">
          {model === 'shell' ? '均匀带电球面 (q, R)' : model === 'solid' ? '均匀带电实心球 (q, R)' : '无限长均匀圆柱 (ρ, R)'}
        </text>
        <text x="410" y="70" fontSize="11.2" fill="#A83324" fontWeight="600">
          • 内部 (r &lt; R)：{model === 'shell' ? 'E = 0（等势体！）' : model === 'solid' ? 'E = qr / (4πε₀R³) ∝ r' : 'E = ρr / (2ε₀) ∝ r'}
        </text>
        <text x="410" y="96" fontSize="11.2" fill="#1E4DB7" fontWeight="600">
          • 外部 (r &gt; R)：{model === 'cylinder' ? 'E = λ / (2πε₀r) ∝ 1/r' : 'E = q / (4πε₀r²) ∝ 1/r²'}
        </text>
        <text x="410" y="122" fontSize="10.8" fill="#373632">
          {model === 'shell' ? '球面内电势恒等于表面电势 q/(4πε₀R)' : model === 'solid' ? '球心电势最高：U(0) = 1.5·U(R)' : '无界电荷分布需选有限处作零势点'}
        </text>
        <text x="410" y="152" fontSize="10.5" fill="#66635B">口诀：先判对称画高斯面，只算面内净电量 Σqi</text>
      </svg>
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
        <span>交互图解 · 平行板电容器插入电介质（高频易错：断电定 Q vs 接电定 U）</span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${conn === 'disconnected' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setConn('disconnected')}>断开电源（Q 不变）</button>
          <button type="button" className={`btn btn--sm ${conn === 'connected' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setConn('connected')}>始终接电源（U 不变）</button>
        </div>
      </div>
      <div style={{ padding: '6px 12px', display: 'flex', gap: '12px', alignItems: 'center', fontSize: '13px', flexWrap: 'wrap' }}>
        <span>相对介电常数 ε<sub>r</sub> = <strong>{er.toFixed(1)}</strong>：</span>
        <input type="range" min={1.0} max={5.0} step={0.5} value={er} onChange={(e) => setEr(parseFloat(e.target.value))} style={{ width: 150 }} />
        <span style={{ color: '#A83324', fontWeight: 700 }}>
          {conn === 'disconnected' ? 'W = Q²/(2C) ∝ 1/εr（能量减小）' : 'W = ½CU² ∝ εr（能量增大）'}
        </span>
      </div>
      <svg viewBox="0 0 640 198" className="diagram-svg" role="img" aria-label="插入电介质物理量变化对比">
        <rect x="0" y="0" width="640" height="198" fill="#F8F6F1" />
        <line x1="115" y1="20" x2="115" y2="180" stroke="#161614" strokeWidth="1.2" />
        <line x1={115 + 72} y1="20" x2={115 + 72} y2="180" stroke="#A79F8F" strokeWidth="1" strokeDasharray="4 3" />
        <text x={115 + 62} y="192" fontSize="10" fill="#66635B">初始值 1.0×</text>
        {bars.map((b, i) => {
          const y = 26 + i * 31;
          const bw = Math.min(340, Math.max(8, b.val * 72));
          return (
            <g key={b.label}>
              <text x="20" y={y + 15} fontSize="12" fontWeight="700" fill="#161614">{b.label}</text>
              <rect x="116" y={y} width={bw} height="20" fill={b.color} opacity="0.86" />
              <text x={124 + bw} y={y + 14} fontSize="11" fontWeight="600" fill="#161614">{b.note}</text>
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
    const x = 44 + (r / 3.2) * 320;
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

  const px = 44 + (rVal / 3.2) * 320;
  const regionText =
    geo === 'wire'
      ? rVal <= 1 ? '柱内 r < R：B = μ₀Ir/(2πR²) 线性上升' : '柱外 r > R：B = μ₀I/(2πr) 反比下降'
      : rVal <= 1 ? '内芯 r < a：B = μ₀Ir/(2πa²)'
      : rVal <= 2 ? '芯壳间隙 a < r < b：B = μ₀I/(2πr)'
      : rVal <= 2.6 ? '外管壁 b < r < c：反向回流逐步抵消'
      : '电缆外 r > c：ΣIi = I - I = 0 → B = 0（磁屏蔽！）';

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>交互图解 · 安培环路定理 B(r) 分布（2024 A 卷计算第 22 题母题）</span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${geo === 'wire' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setGeo('wire')}>无限长实心圆柱</button>
          <button type="button" className={`btn btn--sm ${geo === 'coax' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setGeo('coax')}>同轴电缆 (a, b, c)</button>
        </div>
      </div>
      <div style={{ padding: '6px 12px', display: 'flex', gap: '12px', alignItems: 'center', fontSize: '13px', flexWrap: 'wrap' }}>
        <span>半径探针 r / a = <strong>{rVal.toFixed(2)}</strong>：</span>
        <input type="range" min={0.05} max={3.15} step={0.05} value={rVal} onChange={(e) => setRVal(parseFloat(e.target.value))} style={{ width: 150 }} />
        <span style={{ color: '#A83324', fontWeight: 700 }}>{regionText}</span>
      </div>
      <svg viewBox="0 0 640 200" className="diagram-svg" role="img" aria-label="同轴电缆磁场分布曲线">
        <rect x="0" y="0" width="640" height="200" fill="#F8F6F1" />
        <line x1="44" y1="172" x2="374" y2="172" stroke="#161614" strokeWidth="1.2" />
        <line x1="44" y1="22" x2="44" y2="176" stroke="#161614" strokeWidth="1.2" />
        {[1.0, ...(geo === 'coax' ? [2.0, 2.6] : [])].map((mark, idx) => {
          const mx = 44 + (mark / 3.2) * 320;
          const lbl = geo === 'wire' ? 'R' : ['a', 'b', 'c'][idx];
          return (
            <g key={lbl}>
              <line x1={mx} y1="26" x2={mx} y2="172" stroke="#A79F8F" strokeWidth="1" strokeDasharray="4 3" />
              <text x={mx - 4} y="188" fontSize="11" fill="#66635B">{lbl}</text>
            </g>
          );
        })}
        <line x1={px} y1="24" x2={px} y2="172" stroke="#A83324" strokeWidth="1.2" strokeDasharray="3 3" />
        <polyline points={pts.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
        <rect x="396" y="20" width="226" height="162" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
        <text x="410" y="44" fontSize="12.5" fontWeight="700" fill="#161614">同轴电缆四区得分模板</text>
        <text x="410" y="68" fontSize="11" fill="#373632">1. r &lt; a：I内 = I·(r²/a²)</text>
        <text x="410" y="90" fontSize="11" fill="#1E4DB7" fontWeight="600">2. a &lt; r &lt; b：I内 = I → B = μ₀I/(2πr)</text>
        <text x="410" y="112" fontSize="11" fill="#373632">3. b &lt; r &lt; c：I内 = I·(c²-r²)/(c²-b²)</text>
        <text x="410" y="134" fontSize="11" fill="#2B6B46" fontWeight="600">4. r &gt; c：I内 = I - I = 0 → B = 0</text>
        <text x="410" y="162" fontSize="10.5" fill="#A83324">切记：安培环路定理仅看穿过回路的净电流！</text>
      </svg>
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
        <span>交互图解 · 动生电动势（转动导体棒）与感生涡旋电场 E<sub>i</sub>(r)</span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${mode === 'motional' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setMode('motional')}>偏心转动导体棒</button>
          <button type="button" className={`btn btn--sm ${mode === 'induced' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setMode('induced')}>圆柱变磁场感生电场</button>
        </div>
      </div>
      {mode === 'motional' ? (
        <>
          <div style={{ padding: '6px 12px', display: 'flex', gap: '12px', alignItems: 'center', fontSize: '13px', flexWrap: 'wrap' }}>
            <span>转轴位置 |ac| / L = <strong>{pivotRatio.toFixed(2)}</strong>（2024 A 卷填空 15 为 1/3）：</span>
            <input type="range" min={0} max={0.5} step={0.01} value={pivotRatio} onChange={(e) => setPivotRatio(parseFloat(e.target.value))} style={{ width: 140 }} />
            <span style={{ color: '#1E4DB7', fontWeight: 700 }}>|U_a - U_b| = {Math.abs(uab).toFixed(3)} BωL²</span>
          </div>
          <svg viewBox="0 0 640 190" className="diagram-svg" role="img" aria-label="偏心转动导体棒动生电动势">
            <rect x="0" y="0" width="640" height="190" fill="#F8F6F1" />
            <rect x="24" y="20" width="330" height="150" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1" />
            {[60, 120, 180, 240, 300].map((x) =>
              [48, 94, 140].map((y) => (
                <text key={`${x}-${y}`} x={x} y={y} fontSize="13" fill="#A79F8F">×</text>
              )),
            )}
            <line x1="60" y1="95" x2="320" y2="95" stroke="#161614" strokeWidth="5" />
            <circle cx={60 + pivotRatio * 260} cy="95" r="7" fill="#A83324" />
            <text x="52" y="120" fontSize="12" fontWeight="700" fill="#161614">a</text>
            <text x={55 + pivotRatio * 260} y="80" fontSize="12" fontWeight="700" fill="#A83324">c (转轴 ω)</text>
            <text x="316" y="120" fontSize="12" fontWeight="700" fill="#161614">b</text>
            <text x="36" y="40" fontSize="11" fill="#66635B">均匀磁场 B 垂直纸面向里 (×)</text>
            <rect x="372" y="20" width="248" height="150" fill="#FAF6EC" stroke="#CFC8BA" strokeWidth="1.2" />
            <text x="386" y="44" fontSize="12.5" fontWeight="700" fill="#161614">分段积分公式 ε = ½Bωl²</text>
            <text x="386" y="70" fontSize="11.2" fill="#1E4DB7">• ac 段：|U_c - U_a| = {uca.toFixed(3)} BωL²</text>
            <text x="386" y="94" fontSize="11.2" fill="#2B6B46">• cb 段：|U_c - U_b| = {ucb.toFixed(3)} BωL²</text>
            <text x="386" y="120" fontSize="11.2" fill="#A83324" fontWeight="700">• 两端差：|U_a - U_b| = {Math.abs(uab).toFixed(3)} BωL²</text>
            <text x="386" y="148" fontSize="10.5" fill="#66635B">电势高低由 v×B 指向正极判定，两端符号相同！</text>
          </svg>
        </>
      ) : (
        <svg viewBox="0 0 640 190" className="diagram-svg" role="img" aria-label="圆柱变化磁场激发的感生涡旋电场">
          <rect x="0" y="0" width="640" height="190" fill="#F8F6F1" />
          <circle cx="170" cy="96" r="56" fill="#E9EFFB" stroke="#1E4DB7" strokeWidth="1.8" />
          <circle cx="170" cy="96" r="32" fill="none" stroke="#A83324" strokeWidth="1.4" strokeDasharray="4 3" />
          <circle cx="170" cy="96" r="76" fill="none" stroke="#2B6B46" strokeWidth="1.4" strokeDasharray="4 3" />
          <text x="163" y="100" fontSize="13" fontWeight="700" fill="#1E4DB7">⊗ dB/dt&gt;0</text>
          <text x="148" y="28" fontSize="11" fill="#2B6B46">逆时针涡旋 Ei</text>
          <text x="230" y="100" fontSize="11" fill="#1E4DB7">R</text>
          <rect x="310" y="20" width="308" height="150" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
          <text x="324" y="44" fontSize="12.5" fontWeight="700" fill="#161614">圆柱区变化磁场感生电场 Ei(r)</text>
          <text x="324" y="70" fontSize="11.2" fill="#A83324" fontWeight="600">• 圆柱内 (r &lt; R)：Ei = (r/2)·|dB/dt| ∝ r</text>
          <text x="324" y="94" fontSize="11.2" fill="#2B6B46" fontWeight="600">• 圆柱外 (r &gt; R)：Ei = [R²/(2r)]·|dB/dt| ∝ 1/r</text>
          <text x="324" y="120" fontSize="11" fill="#373632">• 2024 A卷第23题等腰梯形：直接算闭合回路</text>
          <text x="334" y="138" fontSize="11" fill="#1E4DB7" fontWeight="700">ε = |dΦ/dt| = (S扇形 - S△Oab) · (dB/dt)</text>
          <text x="324" y="160" fontSize="10.5" fill="#66635B">感生电场为非保守涡旋场，不能定义电势！</text>
        </svg>
      )}
    </figure>
  );
}

/* ==================== 5. 麦克斯韦方程组与平面电磁波 ==================== */
function MaxwellEmWaveDiagram() {
  const [phase, setPhase] = useState<number>(0);

  const ptsE: string[] = [];
  const ptsB: string[] = [];
  for (let i = 0; i <= 100; i++) {
    const x = 44 + i * 3.1;
    const rad = (i / 100) * Math.PI * 4 - (phase * Math.PI) / 180;
    const s = Math.sin(rad);
    ptsE.push(`${x.toFixed(1)},${(100 - s * 56).toFixed(1)}`);
    ptsB.push(`${(x + s * 18).toFixed(1)},${(100 + s * 28).toFixed(1)}`);
  }

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>交互图解 · 平面电磁波横波结构（E ⊥ B ⊥ u，同相传播）</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px' }}>
          <span>相位推进：</span>
          <input type="range" min={0} max={360} step={15} value={phase} onChange={(e) => setPhase(parseInt(e.target.value, 10))} style={{ width: 120 }} />
          <strong>{phase}°</strong>
        </div>
      </div>
      <svg viewBox="0 0 640 198" className="diagram-svg" role="img" aria-label="平面电磁波横波相位图">
        <rect x="0" y="0" width="640" height="198" fill="#F8F6F1" />
        <line x1="36" y1="100" x2="368" y2="100" stroke="#161614" strokeWidth="1.2" />
        <polyline points={ptsB.join(' ')} fill="none" stroke="#2B6B46" strokeWidth="2.0" strokeDasharray="4 2" />
        <polyline points={ptsE.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
        <text x="44" y="30" fontSize="11" fill="#1E4DB7" fontWeight="700">E 矢量（竖直偏振）</text>
        <text x="44" y="46" fontSize="11" fill="#2B6B46" fontWeight="700">B 矢量（水平垂直于 E）</text>
        <text x="342" y="116" fontSize="11" fill="#161614">传播 u</text>
        <rect x="386" y="18" width="236" height="164" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
        <text x="400" y="40" fontSize="12.2" fontWeight="700" fill="#161614">电磁波五大必考性质</text>
        <text x="400" y="64" fontSize="10.8" fill="#373632">1. 横波：E ⊥ B ⊥ u，E × H 与 u 同向</text>
        <text x="400" y="86" fontSize="10.8" fill="#1E4DB7" fontWeight="600">2. 同相：E 与 B 同时达峰/过零</text>
        <text x="400" y="108" fontSize="10.8" fill="#373632">3. 振幅比：E / B = u = 1/√(εμ)（真空 c）</text>
        <text x="400" y="130" fontSize="10.8" fill="#2B6B46" fontWeight="600">4. 能量均分：we = wm = ½εE²</text>
        <text x="400" y="152" fontSize="10.8" fill="#A83324" fontWeight="600">5. 坡印廷矢量：S = E × H（能流密度）</text>
      </svg>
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
        <span>交互图解 · 狭义相对论洛伦兹因子 γ、时钟延缓、尺缩与质能计算器</span>
        <div className="mock-pager">
          <button type="button" className="btn btn--sm btn--quiet" onClick={() => setBeta(0.6)}>0.6c (γ=5/4)</button>
          <button type="button" className="btn btn--sm btn--quiet" onClick={() => setBeta(0.8)}>0.8c (γ=5/3)</button>
          <button type="button" className="btn btn--sm btn--quiet" onClick={() => setBeta(0.866)}>√3/2 c (γ=2)</button>
        </div>
      </div>
      <div style={{ padding: '6px 12px', display: 'flex', gap: '12px', alignItems: 'center', fontSize: '13px', flexWrap: 'wrap' }}>
        <span>速率比 β = v / c = <strong>{beta.toFixed(3)}</strong>：</span>
        <input type="range" min={0.0} max={0.98} step={0.01} value={beta} onChange={(e) => setBeta(parseFloat(e.target.value))} style={{ width: 150 }} />
        <span style={{ color: '#A83324', fontWeight: 700 }}>γ = {gamma.toFixed(3)}</span>
      </div>
      <svg viewBox="0 0 640 198" className="diagram-svg" role="img" aria-label="洛伦兹因子随速度变化曲线">
        <rect x="0" y="0" width="640" height="198" fill="#F8F6F1" />
        <line x1="44" y1="172" x2="368" y2="172" stroke="#161614" strokeWidth="1.2" />
        <line x1="44" y1="22" x2="44" y2="176" stroke="#161614" strokeWidth="1.2" />
        <polyline points={pts.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
        <circle cx={px} cy={py} r="5.5" fill="#A83324" />
        <text x="52" y="34" fontSize="11" fill="#1E4DB7" fontWeight="700">相对论动能 Ek / (m₀c²) = γ - 1</text>
        <text x="342" y="188" fontSize="11" fill="#161614">v/c</text>
        <rect x="386" y="18" width="236" height="164" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
        <text x="400" y="42" fontSize="12.2" fontWeight="700" fill="#161614">当前速率 v = {beta.toFixed(2)}c 读数</text>
        <text x="400" y="68" fontSize="11.2" fill="#1E4DB7" fontWeight="600">• 洛伦兹因子：γ = {gamma.toFixed(3)}</text>
        <text x="400" y="92" fontSize="11.2" fill="#2B6B46">• 时钟延缓：Δt = {gamma.toFixed(3)} Δτ</text>
        <text x="400" y="116" fontSize="11.2" fill="#8B5A12">• 长度收缩：l = {lRatio.toFixed(3)} l₀</text>
        <text x="400" y="140" fontSize="11.2" fill="#A83324" fontWeight="700">• 加速做功：W = Ek = {ekRatio.toFixed(3)} m₀c²</text>
        <text x="400" y="166" fontSize="10.4" fill="#66635B">2024 A卷填16：v=0.8c → W = (5/3-1)m₀c² = 2/3 m₀c²</text>
      </svg>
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
        <span>交互图解 · 康普顿散射 Δλ(φ) 与爱因斯坦光电效应方程</span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${mode === 'compton' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setMode('compton')}>康普顿散射</button>
          <button type="button" className={`btn btn--sm ${mode === 'photo' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setMode('photo')}>光电效应曲线</button>
        </div>
      </div>
      {mode === 'compton' ? (
        <>
          <div style={{ padding: '6px 12px', display: 'flex', gap: '12px', alignItems: 'center', fontSize: '13px', flexWrap: 'wrap' }}>
            <span>散射角 φ = <strong>{phiDeg}°</strong>：</span>
            <input type="range" min={0} max={180} step={5} value={phiDeg} onChange={(e) => setPhiDeg(parseInt(e.target.value, 10))} style={{ width: 150 }} />
            <span style={{ color: '#A83324', fontWeight: 700 }}>Δλ = {deltaLambdaPm.toFixed(3)} pm（{(deltaLambdaPm / 2.426).toFixed(2)} λ<sub>C</sub>）</span>
          </div>
          <svg viewBox="0 0 640 196" className="diagram-svg" role="img" aria-label="康普顿散射波长偏移曲线">
            <rect x="0" y="0" width="640" height="196" fill="#F8F6F1" />
            <line x1="44" y1="170" x2="366" y2="170" stroke="#161614" strokeWidth="1.2" />
            <line x1="44" y1="22" x2="44" y2="174" stroke="#161614" strokeWidth="1.2" />
            <polyline points={ptsC.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
            <circle cx={cx} cy={cy} r="5.5" fill="#A83324" />
            <text x="192" y="186" fontSize="11" fill="#66635B">90°</text>
            <text x="342" y="186" fontSize="11" fill="#66635B">180°</text>
            <rect x="386" y="18" width="236" height="162" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
            <text x="400" y="42" fontSize="12.2" fontWeight="700" fill="#161614">康普顿散射核心结论</text>
            <text x="400" y="68" fontSize="11" fill="#1E4DB7" fontWeight="600">Δλ = λ - λ₀ = λc(1 - cos φ)</text>
            <text x="400" y="92" fontSize="10.8" fill="#373632">• λc = h/(m₀c) = 2.426×10⁻¹² m</text>
            <text x="400" y="114" fontSize="10.8" fill="#2B6B46">• φ = 90° → Δλ = λc；φ = 180° → Δλ = 2λc</text>
            <text x="400" y="138" fontSize="10.8" fill="#A83324" fontWeight="600">• Δλ 仅与散射角 φ 有关，与入光波长、</text>
            <text x="408" y="156" fontSize="10.8" fill="#A83324" fontWeight="600">散射物质种类均无关！</text>
          </svg>
        </>
      ) : (
        <svg viewBox="0 0 640 196" className="diagram-svg" role="img" aria-label="光电效应遏止电压与频率关系">
          <rect x="0" y="0" width="640" height="196" fill="#F8F6F1" />
          <line x1="44" y1="138" x2="364" y2="138" stroke="#161614" strokeWidth="1.2" />
          <line x1="76" y1="22" x2="76" y2="182" stroke="#161614" strokeWidth="1.2" />
          <line x1="76" y1="176" x2="340" y2="32" stroke="#1E4DB7" strokeWidth="2.4" />
          <circle cx="146" cy="138" r="4.5" fill="#A83324" />
          <text x="136" y="154" fontSize="11" fontWeight="700" fill="#A83324">ν₀ = A/h</text>
          <text x="82" y="178" fontSize="10.8" fill="#66635B">-A</text>
          <text x="230" y="68" fontSize="11" fontWeight="700" fill="#1E4DB7">斜率 k = h（或 Ua-ν 斜率 h/e）</text>
          <rect x="386" y="18" width="236" height="162" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
          <text x="400" y="42" fontSize="12.2" fontWeight="700" fill="#161614">2024 A/B 卷简答第 2 题要点</text>
          <text x="400" y="68" fontSize="11" fill="#1E4DB7" fontWeight="600">hν = ½mvm² + A = eUa + A</text>
          <text x="400" y="92" fontSize="10.8" fill="#373632">1. 红限 ν₀=A/h：ν&lt;ν₀ 无论光多强不逸出</text>
          <text x="400" y="114" fontSize="10.8" fill="#373632">2. 遏止电压 Ua 仅随 ν 线性增大，与光强无关</text>
          <text x="400" y="136" fontSize="10.8" fill="#2B6B46">3. 饱和电流 Im ∝ 光强（单位时间光子数）</text>
          <text x="400" y="158" fontSize="10.8" fill="#A83324">4. 瞬时性：电子一次吸收单个光子能量</text>
        </svg>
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
    const x = 60 + u * 280;
    const psi = Math.sin(nState * Math.PI * u);
    const prob = psi * psi;
    ptsPsi.push(`${x.toFixed(1)},${(102 - psi * 46).toFixed(1)}`);
    ptsProb.push(`${x.toFixed(1)},${(170 - prob * 116).toFixed(1)}`);
  }

  return (
    <figure className="diagram-card">
      <div className="diagram-card__head">
        <span>交互图解 · 一维无限深势阱波函数与氢原子能级跃迁</span>
        <div className="mock-pager">
          <button type="button" className={`btn btn--sm ${tab === 'well' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setTab('well')}>一维无限深势阱</button>
          <button type="button" className={`btn btn--sm ${tab === 'bohr' ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setTab('bohr')}>氢原子能级谱系</button>
        </div>
      </div>
      {tab === 'well' ? (
        <>
          <div style={{ padding: '6px 12px', display: 'flex', gap: '10px', alignItems: 'center', fontSize: '13px', flexWrap: 'wrap' }}>
            <span>量子数 n：</span>
            {[1, 2, 3, 4].map((n) => (
              <button key={n} type="button" className={`btn btn--sm ${nState === n ? 'btn--primary' : 'btn--quiet'}`} onClick={() => setNState(n)}>
                n = {n}
              </button>
            ))}
            <span style={{ color: '#A83324', fontWeight: 700 }}>E<sub>{nState}</sub> = {nState * nState} E<sub>1</sub> · 内部节点数 = {nState - 1}</span>
          </div>
          <svg viewBox="0 0 640 198" className="diagram-svg" role="img" aria-label="一维无限深势阱概率密度分布">
            <rect x="0" y="0" width="640" height="198" fill="#F8F6F1" />
            <line x1="60" y1="24" x2="60" y2="174" stroke="#161614" strokeWidth="2.4" />
            <line x1="340" y1="24" x2="340" y2="174" stroke="#161614" strokeWidth="2.4" />
            <line x1="56" y1="170" x2="344" y2="170" stroke="#161614" strokeWidth="1.2" />
            <polyline points={ptsPsi.join(' ')} fill="none" stroke="#A79F8F" strokeWidth="1.5" strokeDasharray="4 3" />
            <polyline points={ptsProb.join(' ')} fill="none" stroke="#1E4DB7" strokeWidth="2.4" />
            <text x="56" y="188" fontSize="11" fill="#161614">0</text>
            <text x="194" y="188" fontSize="11" fill="#66635B">a/2</text>
            <text x="336" y="188" fontSize="11" fill="#161614">a</text>
            <text x="68" y="36" fontSize="11" fill="#1E4DB7" fontWeight="700">实线：概率密度 |ψ_n(x)|² = (2/a) sin²(nπx/a)</text>
            <rect x="372" y="20" width="248" height="158" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
            <text x="386" y="44" fontSize="12.2" fontWeight="700" fill="#161614">势阱高频考题速记</text>
            <text x="386" y="70" fontSize="11" fill="#1E4DB7" fontWeight="600">• 能量量子化：En = n²h² / (8ma²)</text>
            <text x="386" y="94" fontSize="11" fill="#373632">• 最大概率位置：n=1 在 a/2；n=2 在 a/4, 3a/4</text>
            <text x="386" y="118" fontSize="11" fill="#A83324" fontWeight="600">• 经典积分（PPT 例题）：n=1 时</text>
            <text x="394" y="138" fontSize="11" fill="#A83324">P(a/4 ~ 3a/4) = ½ + 1/π ≈ 81.8%</text>
            <text x="386" y="162" fontSize="10.5" fill="#66635B">归一化：∫₀ᵃ |ψ(x)|² dx = 1</text>
          </svg>
        </>
      ) : (
        <svg viewBox="0 0 640 198" className="diagram-svg" role="img" aria-label="氢原子能级跃迁图">
          <rect x="0" y="0" width="640" height="198" fill="#F8F6F1" />
          {[
            { n: 1, e: '-13.60 eV', y: 168 },
            { n: 2, e: '-3.40 eV', y: 98 },
            { n: 3, e: '-1.51 eV', y: 66 },
            { n: 4, e: '-0.85 eV', y: 46 },
            { n: 0, e: '0 eV (电离)', y: 24 },
          ].map((lv) => (
            <g key={lv.n}>
              <line x1="56" y1={lv.y} x2="348" y2={lv.y} stroke={lv.n === 0 ? '#A79F8F' : '#161614'} strokeWidth={lv.n === 0 ? 1 : 1.5} strokeDasharray={lv.n === 0 ? '4 3' : undefined} />
              <text x="20" y={lv.y + 4} fontSize="10.5" fill="#66635B">{lv.n ? `n=${lv.n}` : 'n=∞'}</text>
              <text x="276" y={lv.y - 4} fontSize="10" fill="#373632">{lv.e}</text>
            </g>
          ))}
          <line x1="108" y1="98" x2="108" y2="165" stroke="#A83324" strokeWidth="2.2" />
          <line x1="138" y1="66" x2="138" y2="165" stroke="#A83324" strokeWidth="2.2" />
          <text x="92" y="185" fontSize="10.5" fontWeight="700" fill="#A83324">赖曼系(紫外)</text>
          <line x1="196" y1="66" x2="196" y2="95" stroke="#1E4DB7" strokeWidth="2.2" />
          <line x1="224" y1="46" x2="224" y2="95" stroke="#1E4DB7" strokeWidth="2.2" />
          <text x="178" y="114" fontSize="10.5" fontWeight="700" fill="#1E4DB7">巴耳末系(可见光)</text>
          <rect x="372" y="20" width="248" height="158" fill="#EFECE4" stroke="#CFC8BA" strokeWidth="1.2" />
          <text x="386" y="44" fontSize="12.2" fontWeight="700" fill="#161614">玻尔理论必考换算</text>
          <text x="386" y="70" fontSize="11" fill="#1E4DB7" fontWeight="600">• En = -13.6 / n² eV；rn = n² r₁</text>
          <text x="386" y="94" fontSize="11" fill="#A83324" fontWeight="600">• 赖曼系最长波：2→1，ΔE = 10.2 eV</text>
          <text x="386" y="118" fontSize="11" fill="#2B6B46">• 波长关系：1/λ₃ = 1/λ₁ + 1/λ₂</text>
          <text x="386" y="142" fontSize="11" fill="#373632">• 激发至 n=3 最多发 C₃² = 3 条谱线</text>
          <text x="386" y="164" fontSize="10.5" fill="#66635B">2024 A填19 / B填18 / 雨课堂作业高频</text>
        </svg>
      )}
    </figure>
  );
}
