import type { PlotlyAnnotation, PlotlyLayout, PlotlyTrace } from 'plotly.js-basic-dist-min';
import type { FormulaAtlasKind } from '../formulaAtlas/formulaQuantityData';
import {
  comptonKinematics,
  integrateMotionalRail,
  planckSpectralRadiance,
} from './physicsKernels';

export type LabEngineType = 'three' | 'canvas';

export interface LabSliderDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
}

export interface LabToggleDef {
  key: string;
  label: string;
  options: Array<{ value: number; label: string }>;
  defaultValue: number;
}

export interface LabPredictionDef {
  prompt: string;
  options: string[];
  answerIdx: number;
  explanation: string;
}

export interface LabComputedView {
  liveEquationTex: string;
  statusLine: string;
  chartTitle: string;
  traces: PlotlyTrace[];
  xAxisTitle: string;
  yAxisTitle: string;
  barmode?: PlotlyLayout['barmode'];
  annotations?: PlotlyAnnotation[];
}

export interface LabPalette {
  ink: string;
  muted: string;
  grid: string;
  paper: string;
  a: string; // amber / ochre
  b: string; // steel blue
  c: string; // brick / crimson
  d: string; // forest green / teal
}

export interface PhysLabSpec {
  kind: FormulaAtlasKind;
  engine: LabEngineType;
  title: string;
  subtitle: string;
  prediction: LabPredictionDef;
  sliders: LabSliderDef[];
  toggle?: LabToggleDef;
  compute: (params: Record<string, number>, pal: LabPalette) => LabComputedView;
}

function linspace(start: number, end: number, n: number): number[] {
  const arr = new Array<number>(n);
  const step = (end - start) / Math.max(n - 1, 1);
  for (let i = 0; i < n; i++) arr[i] = start + i * step;
  return arr;
}

export const PHYS_LAB_CATALOG: Record<FormulaAtlasKind, PhysLabSpec> = {
  ch11_coulomb_superpos: {
    kind: 'ch11_coulomb_superpos',
    engine: 'three',
    title: '均匀带电细圆环三维场强叠加实验台',
    subtitle: '拖动场点轴线位置，实时观察三维电荷元矢量分解、垂直分量对称抵消与轴线场强极值点',
    prediction: {
      prompt: '均匀带电细圆环半径为 $R$，其轴线上电场强度达到最大值的位置位于何处？',
      options: [
        '圆环圆心 $x = 0$ 处',
        '轴线上 $x = \\pm R / \\sqrt{2}$ 处',
        '轴线上 $x = \\pm R$ 处',
        '随距离增大单调递增',
      ],
      answerIdx: 1,
      explanation: '圆心处各电荷元场强两两对称抵消使合场强为零，对 $E(x)$ 求导令一阶导数为零解得极值点为 $x = \\pm R/\\sqrt{2}$。',
    },
    sliders: [
      { key: 'xRatio', label: '轴线位置 x / R', min: 0, max: 3.0, step: 0.05, defaultValue: 0.71, unit: 'R' },
    ],
    compute: (p, pal) => {
      const x = p.xRatio ?? 0.71;
      const xs = linspace(0, 3.2, 120);
      const ys = xs.map((v) => v / Math.pow(1 + v * v, 1.5));
      const yCur = x / Math.pow(1 + x * x, 1.5);
      const yMax = 2 / (3 * Math.sqrt(3));
      const cosTheta = x / Math.sqrt(1 + x * x);
      return {
        liveEquationTex:
          `\\frac{x}{R} = ${x.toFixed(2)},\\quad \\cos\\theta = ${cosTheta.toFixed(3)},\\quad E(x) = ${yCur.toFixed(3)}\\,\\frac{q}{4\\pi\\varepsilon_0 R^2}`,
        statusLine: `当前场点位于轴线 x = ${x.toFixed(2)} R，场强达到峰值 ${((yCur / yMax) * 100).toFixed(1)}% 水平，极大值出现在 x = 0.707 R 处。`,
        chartTitle: '圆环轴线场强分布曲线',
        xAxisTitle: '轴线距离 x / R',
        yAxisTitle: '无量纲场强 E / E₀',
        traces: [
          {
            type: 'scatter',
            mode: 'lines',
            name: '轴线合场强 E(x)',
            x: xs,
            y: ys,
            line: { color: pal.c, width: 2.6 },
            fill: 'tozeroy',
            fillcolor: 'rgba(184, 74, 39, 0.12)',
          },
          {
            type: 'scatter',
            mode: 'lines',
            name: '远场点电荷近似 1/x²',
            x: xs.filter((v) => v >= 1.15),
            y: xs.filter((v) => v >= 1.15).map((v) => 1 / (v * v)),
            line: { color: pal.b, width: 1.6, dash: 'dash' },
          },
          {
            type: 'scatter',
            mode: 'markers',
            name: '当前场点 P',
            x: [x],
            y: [yCur],
            marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } },
          },
        ],
      };
    },
  },

  ch11_gauss_radial: {
    kind: 'ch11_gauss_radial',
    engine: 'three',
    title: '球对称高斯面与径向场强电势三维实验台',
    subtitle: '实时缩放三维同心高斯球面半径 r，区分实心均匀带电球体与空心薄球壳的内外分段场强与电势',
    prediction: {
      prompt: '均匀带电实心绝缘球体半径为 $R$，若球内距球心 $r < R$ 处作同心高斯面，该处电场强度随 $r$ 如何变化？',
      options: [
        '与 $r$ 成正比线性增大',
        '处处等于零',
        '与 $1/r^2$ 成反比减小',
        '保持为非零常量',
      ],
      answerIdx: 0,
      explanation: '球内高斯面包裹的电荷量 $q_{\\text{内}} = Q(r/R)^3$，代入 $E\\cdot 4\\pi r^2 = q_{\\text{内}}/\\varepsilon_0$ 得 $E \\propto r$ 线性增大。',
    },
    sliders: [
      { key: 'rRatio', label: '高斯面半径 r / R', min: 0.15, max: 2.8, step: 0.05, defaultValue: 1.35, unit: 'R' },
    ],
    toggle: {
      key: 'shellMode',
      label: '带电体模型',
      options: [
        { value: 0, label: '均匀实心绝缘球' },
        { value: 1, label: '均匀带电薄球壳' },
      ],
      defaultValue: 0,
    },
    compute: (p, pal) => {
      const r = p.rRatio ?? 1.35;
      const isShell = (p.shellMode ?? 0) === 1;
      const rs = linspace(0.05, 3.0, 140);
      const eCurve = rs.map((v) => (v < 1 ? (isShell ? 0 : v) : 1 / (v * v)));
      const uCurve = rs.map((v) => (v < 1 ? (isShell ? 1 : 1.5 - 0.5 * v * v) : 1 / v));
      const eCur = r < 1 ? (isShell ? 0 : r) : 1 / (r * r);
      const uCur = r < 1 ? (isShell ? 1 : 1.5 - 0.5 * r * r) : 1 / r;
      const qFrac = r < 1 ? (isShell ? 0 : r * r * r) : 1;
      return {
        liveEquationTex:
          `\\frac{r}{R} = ${r.toFixed(2)},\\quad q_{\\text{内}} = ${qFrac.toFixed(3)}\\,Q,\\quad E = ${eCur.toFixed(3)}\\,E_R,\\quad U = ${uCur.toFixed(3)}\\,U_R`,
        statusLine: isShell
          ? `薄球壳模型在 r = ${r.toFixed(2)} R 处：壳内场强为零且电势保持常量，壳外场强按平方反比衰减。`
          : `实心球模型在 r = ${r.toFixed(2)} R 处：面内净电荷占比 ${(qFrac * 100).toFixed(1)}%，球心电势达到表面电势的 1.5 倍。`,
        chartTitle: '径向场强与电势双曲线分布',
        xAxisTitle: '径向距离 r / R',
        yAxisTitle: '归一化幅值',
        traces: [
          { type: 'scatter', mode: 'lines', name: '径向场强 E(r)', x: rs, y: eCurve, line: { color: pal.c, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '径向电势 U(r)', x: rs, y: uCurve, line: { color: pal.b, width: 2.2, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前高斯面 r', x: [r, r], y: [eCur, uCur], marker: { color: pal.a, size: 10, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch11_cavity_flux: {
    kind: 'ch11_cavity_flux',
    engine: 'three',
    title: '偏心球腔割补叠加三维实验台',
    subtitle: '调节球心偏心距 a，三维透视正体电荷满球与负体电荷补偿球叠加产生的腔内匀强电场',
    prediction: {
      prompt: '均匀带电球内挖去一个偏心小球腔后，球腔内部各点的电场强度呈现何种特征？',
      options: [
        '处处等于零',
        '大小与方向处处相同，且沿两球心连线方向',
        '沿腔壁径向指向球腔中心',
        '随距大球球心距离线性增大',
      ],
      answerIdx: 1,
      explanation: '腔内任意点叠加场强为 $\\vec{E}_{\\text{腔}} = \\frac{\\rho}{3\\varepsilon_0}(\\vec{r}_1 - \\vec{r}_2) = \\frac{\\rho\\vec{a}}{3\\varepsilon_0}$，仅取决于两球心连线矢量 $\\vec{a}$。',
    },
    sliders: [
      { key: 'aRatio', label: '球心偏心距 a / R', min: 0.05, max: 0.55, step: 0.05, defaultValue: 0.35, unit: 'R' },
    ],
    compute: (p, pal) => {
      const a = p.aRatio ?? 0.35;
      const xs = linspace(-0.35, 0.35, 40);
      const ys = xs.map(() => a);
      const aGrid = linspace(0, 0.6, 50);
      return {
        liveEquationTex:
          `\\frac{a}{R} = ${a.toFixed(2)},\\quad \\vec{E}_{\\text{腔}} = \\frac{\\rho\\vec{a}}{3\\varepsilon_0} = ${a.toFixed(2)}\\,\\frac{\\rho R}{3\\varepsilon_0}\\,\\hat{a}`,
        statusLine: `偏心距 a = ${a.toFixed(2)} R 时，球腔内任意一点的合场强大小均锁定为 ${a.toFixed(2)} 倍特征场强，方向恒平行于中心连线矢量。`,
        chartTitle: '腔内匀强场强随偏心距变化关系',
        xAxisTitle: '偏心距 a / R',
        yAxisTitle: '腔内场强 E腔 / (ρR/3ε₀)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '理论线性关系 E腔(a)', x: aGrid, y: aGrid, line: { color: pal.c, width: 2.5 } },
          { type: 'scatter', mode: 'markers', name: '当前偏心状态', x: [a], y: [a], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
          { type: 'scatter', mode: 'lines', name: '当前腔内恒定水平', x: [0, 0.6], y: [ys[0], ys[0]], line: { color: pal.b, width: 1.5, dash: 'dot' } },
        ],
      };
    },
  },

  ch11_potential_grad: {
    kind: 'ch11_potential_grad',
    engine: 'canvas',
    title: '二维等势面热图与电场线梯度实验台',
    subtitle: '实时求解双电荷系统的二维电势等值线与四阶 Runge-Kutta 电场线，直观验证电场指向电势降落最陡方向',
    prediction: {
      prompt: '静电场中某区域等势面越密集，该区域电场强度的大小具有什么特点？',
      options: [
        '电场强度越小',
        '电场强度越大，且方向垂直等势面指向低电势侧',
        '电场强度等于零',
        '电场方向与等势面相切',
      ],
      answerIdx: 1,
      explanation: '由 $\\vec{E} = -\\nabla U$ 可知场强大小等于单位法向距离上的电势降落，等势面间距越小则场强越大。',
    },
    sliders: [
      { key: 'qRatio', label: '右电荷比值 q₂ / q₁', min: -2.0, max: 2.0, step: 0.25, defaultValue: -1.0, unit: '' },
      { key: 'probeX', label: '观测点横向位置', min: -1.6, max: 1.6, step: 0.1, defaultValue: 0.0, unit: 'a' },
    ],
    compute: (p, pal) => {
      const q2 = p.qRatio ?? -1.0;
      const px = p.probeX ?? 0.0;
      const xs = linspace(-2.2, 2.2, 140);
      const uLine = xs.map((x) => {
        const d1 = Math.sqrt((x + 0.9) ** 2 + 0.28 ** 2);
        const d2 = Math.sqrt((x - 0.9) ** 2 + 0.28 ** 2);
        return 1 / d1 + q2 / d2;
      });
      const eLine = xs.map((x) => {
        const e1 = (x + 0.9) / Math.pow((x + 0.9) ** 2 + 0.28 ** 2, 1.5);
        const e2 = (q2 * (x - 0.9)) / Math.pow((x - 0.9) ** 2 + 0.28 ** 2, 1.5);
        return Math.max(-6, Math.min(6, e1 + e2));
      });
      const uCur = 1 / Math.sqrt((px + 0.9) ** 2 + 0.28 ** 2) + q2 / Math.sqrt((px - 0.9) ** 2 + 0.28 ** 2);
      const exCur =
        (px + 0.9) / Math.pow((px + 0.9) ** 2 + 0.28 ** 2, 1.5) +
        (q2 * (px - 0.9)) / Math.pow((px - 0.9) ** 2 + 0.28 ** 2, 1.5);
      return {
        liveEquationTex:
          `q_2 = ${q2.toFixed(2)}\\,q_1,\\quad U(x) = ${uCur.toFixed(2)}\\,U_0,\\quad E_x = -\\frac{\\partial U}{\\partial x} = ${exCur.toFixed(2)}\\,E_0`,
        statusLine: `在观测横坐标 x = ${px.toFixed(1)} a 处，电势斜率为负值时电场沿正 x 方向，斜率为正值时电场沿负 x 方向。`,
        chartTitle: '近轴线电势 U(x) 与负梯度场强 Ex(x)',
        xAxisTitle: '横坐标 x / a',
        yAxisTitle: '归一化幅值',
        traces: [
          { type: 'scatter', mode: 'lines', name: '电势曲线 U(x)', x: xs, y: uLine, line: { color: pal.b, width: 2.5 } },
          { type: 'scatter', mode: 'lines', name: '梯度场强 Ex(x)', x: xs, y: eLine, line: { color: pal.c, width: 2, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前观测点', x: [px], y: [uCur], marker: { color: pal.a, size: 10, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch12_conductor_shield: {
    kind: 'ch12_conductor_shield',
    engine: 'three',
    title: '空腔金属球壳静电平衡与接地屏蔽三维实验台',
    subtitle: '三维剖视金属导体球壳内外表面感应电荷分配，切换孤立与接地状态对比壳外电场与球壳电势变化',
    prediction: {
      prompt: '空腔金属球壳原带电量 $Q$，在腔内放入正电荷 $+q$ 并将球壳外壁接地后，金属球壳外表面的电荷量等于多少？',
      options: [
        '等于 $Q + q$',
        '等于 $0$，外壳外部电场完全被屏蔽',
        '等于 $-q$',
        '等于 $Q$',
      ],
      answerIdx: 1,
      explanation: '球壳接地后电势强制为零，由于腔内电荷与内壁感应电荷 $-q$ 之和为零，外表面必须不带电荷才能使外壳外电势恒为零。',
    },
    sliders: [
      { key: 'qInner', label: '腔内源电荷 q', min: -3, max: 3, step: 0.5, defaultValue: 2, unit: 'μC' },
      { key: 'qShell', label: '球壳原带电量 Q', min: -3, max: 3, step: 0.5, defaultValue: 1, unit: 'μC' },
    ],
    toggle: {
      key: 'grounded',
      label: '外壳边界状态',
      options: [
        { value: 0, label: '孤立绝缘球壳' },
        { value: 1, label: '外壳接地屏蔽' },
      ],
      defaultValue: 0,
    },
    compute: (p, pal) => {
      const q = p.qInner ?? 2;
      const Q = p.qShell ?? 1;
      const grounded = (p.grounded ?? 0) === 1;
      const qInWall = -q;
      const qOutWall = grounded ? 0 : Q + q;
      const rSeg1 = linspace(0.42, 0.995, 42);
      const rSeg2 = linspace(1.005, 1.495, 24);
      const rSeg3 = linspace(1.505, 2.8, 56);
      const xVals: Array<number | null> = [...rSeg1, null, ...rSeg2, null, ...rSeg3];
      const yVals: Array<number | null> = [
        ...rSeg1.map((r) => q / (r * r)),
        null,
        ...rSeg2.map(() => 0),
        null,
        ...rSeg3.map((r) => qOutWall / (r * r)),
      ];
      return {
        liveEquationTex:
          `q_{\\text{内壁}} = ${qInWall.toFixed(1)}\\,\\mu\\mathrm{C},\\quad q_{\\text{外壁}} = ${qOutWall.toFixed(1)}\\,\\mu\\mathrm{C},\\quad \\vec{E}_{R_1<r<R_2} = 0`,
        statusLine: grounded
          ? `球壳接地后，内壁保持感应电荷 ${qInWall.toFixed(1)} μC，外壁电荷经大地导走归零，壳外空间场强处处为零。`
          : `孤立球壳按电荷守恒分配电荷：内壁 ${qInWall.toFixed(1)} μC，外壁 ${qOutWall.toFixed(1)} μC，导体壁厚内部场强始终为零。`,
        chartTitle: '同心导体球壳径向场强分段分布',
        xAxisTitle: '径向距离 r / R₁',
        yAxisTitle: '归一化径向场强 E(r)',
        traces: [
          {
            type: 'scatter',
            mode: 'lines',
            name: '径向电场 E(r)',
            x: xVals as number[],
            y: yVals as number[],
            connectgaps: false,
            line: { color: pal.c, width: 2.6 },
            fill: 'tozeroy',
            fillcolor: 'rgba(184, 74, 39, 0.10)',
          },
        ],
      };
    },
  },

  ch12_dielectric_cap: {
    kind: 'ch12_dielectric_cap',
    engine: 'three',
    title: '电介质极化与电容器断电接电对比三维实验台',
    subtitle: '三维演示电介质板插入平行板电容器后的偶极子极化取向、电位移矢量与断电定电量或接电定电压五项物理量变化',
    prediction: {
      prompt: '平行板电容器充满相对介电常数为 $\\varepsilon_r > 1$ 的均匀电介质时，若始终断开电源保持自由电荷 $Q$ 不变，板间储存的电场总能量如何变化？',
      options: [
        '增大为原来的 $\\varepsilon_r$ 倍',
        '减小为原来的 $1/\\varepsilon_r$，外力被极板吸入做负功',
        '保持完全不变',
        '减小为原来的 $1/\\varepsilon_r^2$',
      ],
      answerIdx: 1,
      explanation: '断开电源保持 $Q$ 恒定，插入介质后电容 $C$ 增大为 $\\varepsilon_r C_0$，由 $W_e = Q^2/(2C)$ 可得总电场能量降为原来的 $1/\\varepsilon_r$。',
    },
    sliders: [
      { key: 'epsR', label: '相对介电常数 εr', min: 1.0, max: 6.0, step: 0.25, defaultValue: 3.0, unit: '' },
    ],
    toggle: {
      key: 'constU',
      label: '电源连接方式',
      options: [
        { value: 0, label: '断开电源保持自由电荷 Q 不变' },
        { value: 1, label: '接通电源保持极板电压 U 不变' },
      ],
      defaultValue: 0,
    },
    compute: (p, pal) => {
      const eps = p.epsR ?? 3.0;
      const constU = (p.constU ?? 0) === 1;
      const cRatio = eps;
      const qRatio = constU ? eps : 1;
      const uRatio = constU ? 1 : 1 / eps;
      const eRatio = constU ? 1 : 1 / eps;
      const wRatio = constU ? eps : 1 / eps;
      const labels = ['电容 C/C₀', '电荷 Q/Q₀', '电压 U/U₀', '场强 E/E₀', '能量 W/W₀'];
      const vals = [cRatio, qRatio, uRatio, eRatio, wRatio];
      return {
        liveEquationTex: constU
          ? `\\varepsilon_r = ${eps.toFixed(2)},\\; U = U_0 \\text{ 恒定}:\\quad C = ${cRatio.toFixed(2)}C_0,\\; Q = ${qRatio.toFixed(2)}Q_0,\\; W_e = ${wRatio.toFixed(2)}W_0`
          : `\\varepsilon_r = ${eps.toFixed(2)},\\; Q = Q_0 \\text{ 恒定}:\\quad C = ${cRatio.toFixed(2)}C_0,\\; E = ${eRatio.toFixed(2)}E_0,\\; W_e = ${wRatio.toFixed(2)}W_0`,
        statusLine: constU
          ? `接通电源恒压状态下，插入 εr = ${eps.toFixed(2)} 介质使自由电荷与储能同步放大 ${eps.toFixed(2)} 倍，场强保持不变。`
          : `断开电源恒荷状态下，插入 εr = ${eps.toFixed(2)} 介质使极化电荷削弱场强、电压与储能均降为原值的 ${(100 / eps).toFixed(1)}%。`,
        chartTitle: '插入介质前后五项物理量倍数对比',
        xAxisTitle: '物理量项目',
        yAxisTitle: '相对真空原值倍数',
        barmode: 'group',
        traces: [
          { type: 'bar', name: '真空原值', x: labels, y: [1, 1, 1, 1, 1], marker: { color: pal.muted } },
          { type: 'bar', name: `充入 εr=${eps.toFixed(1)} 后`, x: labels, y: vals, marker: { color: [pal.b, pal.a, pal.d, pal.c, pal.c] } },
        ],
      };
    },
  },

  ch13_biotsavart_arc: {
    kind: 'ch13_biotsavart_arc',
    engine: 'three',
    title: '毕奥-萨伐尔定律三维载流圆弧实验台',
    subtitle: '动态旋转三维载流圆弧，调节圆弧圆心张角 θ 与观察轴向距离 x，实时追踪中心及轴线磁感应强度矢量叠加',
    prediction: {
      prompt: '一根载流导线由两段沿半径方向的延长直线与一段圆心角为 $90^\\circ$ 的圆弧组成，其中两段径向直导线在圆心处激发的磁感应强度为多少？',
      options: [
        '与圆弧贡献相等',
        '各自严格等于零，因为电流元与位矢平行共线',
        '大小相等且相互增强',
        '大小取决于直导线长度',
      ],
      answerIdx: 1,
      explanation: '沿径向直导线的电流元 $\\mathrm{d}\\vec{l}$ 与指向圆心的位矢 $\\hat{r}$ 平行或反平行，叉乘 $\\mathrm{d}\\vec{l}\\times\\hat{r} = 0$，因此对圆心磁场贡献为零。',
    },
    sliders: [
      { key: 'arcDeg', label: '载流圆弧张角 θ', min: 30, max: 360, step: 15, defaultValue: 180, unit: '°' },
      { key: 'zRatio', label: '轴线观测距离 z / R', min: 0, max: 2.5, step: 0.1, defaultValue: 0, unit: 'R' },
    ],
    compute: (p, pal) => {
      const deg = p.arcDeg ?? 180;
      const z = p.zRatio ?? 0;
      const frac = deg / 360;
      const zs = linspace(0, 2.6, 110);
      const bCurve = zs.map((v) => frac / Math.pow(1 + v * v, 1.5));
      const bCur = frac / Math.pow(1 + z * z, 1.5);
      return {
        liveEquationTex:
          `\\theta = ${deg}^\\circ,\\quad z = ${z.toFixed(1)}R,\\quad B = ${bCur.toFixed(3)}\\,\\frac{\\mu_0 I}{2R}`,
        statusLine: `张角 ${deg}° 圆弧占整圆比例 ${(frac * 100).toFixed(1)}%，在轴线 z = ${z.toFixed(1)} R 处磁感应强度为整圆圆心磁场的 ${(bCur * 100).toFixed(1)}%。`,
        chartTitle: '载流圆弧轴线磁感应强度衰减曲线',
        xAxisTitle: '轴线距离 z / R',
        yAxisTitle: '归一化磁场 B / (μ₀I/2R)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '整圆环基准', x: zs, y: zs.map((v) => 1 / Math.pow(1 + v * v, 1.5)), line: { color: pal.muted, width: 1.5, dash: 'dot' } },
          { type: 'scatter', mode: 'lines', name: `当前 ${deg}° 圆弧`, x: zs, y: bCurve, line: { color: pal.c, width: 2.6 }, fill: 'tozeroy', fillcolor: 'rgba(184, 74, 39, 0.11)' },
          { type: 'scatter', mode: 'markers', name: '当前场点 P', x: [z], y: [bCur], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch13_ampere_loop: {
    kind: 'ch13_ampere_loop',
    engine: 'three',
    title: '安培环路定理与同轴圆柱磁场三维实验台',
    subtitle: '缩放三维同心安培环路半径 r，直观区分载流实心圆柱内部线性增长磁场与外部反比衰减磁场',
    prediction: {
      prompt: '均匀载流无限长直实心圆柱导体半径为 $R$，其内部距轴线距离 $r < R$ 处的磁感应强度 $B$ 随 $r$ 如何变化？',
      options: [
        '处处等于零',
        '与 $r$ 成正比线性增大，在柱面 $r = R$ 处达到最大',
        '与 $1/r$ 成反比减小',
        '与 $r^2$ 成正比增大',
      ],
      answerIdx: 1,
      explanation: '半径 $r < R$ 环路包围的电流为 $I_{\\text{内}} = I(r/R)^2$，由 $B\\cdot 2\\pi r = \\mu_0 I_{\\text{内}}$ 解得 $B = \\frac{\\mu_0 I}{2\\pi R^2} r$，在导体内线性增大。',
    },
    sliders: [
      { key: 'rRatio', label: '安培环路半径 r / R', min: 0.15, max: 2.8, step: 0.05, defaultValue: 0.75, unit: 'R' },
    ],
    toggle: {
      key: 'coaxReturn',
      label: '导体构型',
      options: [
        { value: 0, label: '单根均匀载流实心圆柱' },
        { value: 1, label: '同轴电缆外层等值反向回流' },
      ],
      defaultValue: 0,
    },
    compute: (p, pal) => {
      const r = p.rRatio ?? 0.75;
      const coax = (p.coaxReturn ?? 0) === 1;
      const rs = linspace(0.05, 3.0, 140);
      const bs = rs.map((v) => {
        if (v < 1) return v;
        if (coax && v >= 1.9) return 0;
        return 1 / v;
      });
      const bCur = r < 1 ? r : coax && r >= 1.9 ? 0 : 1 / r;
      const iFrac = r < 1 ? r * r : coax && r >= 1.9 ? 0 : 1;
      return {
        liveEquationTex:
          `\\frac{r}{R} = ${r.toFixed(2)},\\quad I_{\\text{内}} = ${iFrac.toFixed(3)}\\,I,\\quad B(r) = ${bCur.toFixed(3)}\\,\\frac{\\mu_0 I}{2\\pi R}`,
        statusLine: coax
          ? `同轴电缆模型在 r = ${r.toFixed(2)} R 处：外屏蔽层外侧净电流代数和为零，从而实现对外磁屏蔽。`
          : `实心载流圆柱在 r = ${r.toFixed(2)} R 处包围 ${(iFrac * 100).toFixed(1)}% 电流，磁感线沿切向同心闭合。`,
        chartTitle: '轴对称载流导体径向磁感应强度分布',
        xAxisTitle: '距轴距离 r / R',
        yAxisTitle: '归一化磁场强度',
        traces: [
          { type: 'scatter', mode: 'lines', name: '磁感应强度 B(r)', x: rs, y: bs, line: { color: pal.b, width: 2.6 }, fill: 'tozeroy', fillcolor: 'rgba(38, 92, 143, 0.12)' },
          { type: 'scatter', mode: 'markers', name: '当前环路半径 r', x: [r], y: [bCur], marker: { color: pal.c, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch13_lorentz_orbit: {
    kind: 'ch13_lorentz_orbit',
    engine: 'three',
    title: '洛伦兹力三维螺旋回旋 RK4 数值实验台',
    subtitle: '采用四阶 Runge-Kutta 实时积分三维带电粒子螺旋轨迹，拖拽改变垂直分速度、平行分速度与磁场强度',
    prediction: {
      prompt: '带电粒子以垂直于匀强磁场的速率 $v_\\perp$ 做匀速圆周回旋，若把入射速率加倍为 $2v_\\perp$，其回旋周期 $T$ 将如何变化？',
      options: [
        '缩短为原来的一半',
        '保持完全不变，仅轨道半径加倍',
        '增大为原来的两倍',
        '增大为原来的四倍',
      ],
      answerIdx: 1,
      explanation: '轨道半径 $R = mv_\\perp / (|q|B)$ 随速率成正比加倍，周长与速率同比例加倍，周期 $T = 2\\pi m / (|q|B)$ 独立于速率大小。',
    },
    sliders: [
      { key: 'vPerp', label: '垂直分速度 v⊥', min: 0.4, max: 2.4, step: 0.1, defaultValue: 1.2, unit: 'v₀' },
      { key: 'vPar', label: '平行分速度 v∥', min: 0.0, max: 1.8, step: 0.1, defaultValue: 0.6, unit: 'v₀' },
      { key: 'B', label: '磁感应强度 B', min: 0.5, max: 2.5, step: 0.1, defaultValue: 1.2, unit: 'B₀' },
    ],
    compute: (p, pal) => {
      const vp = p.vPerp ?? 1.2;
      const vz = p.vPar ?? 0.6;
      const B = p.B ?? 1.2;
      const R = vp / B;
      const T = (2 * Math.PI) / B;
      const pitch = vz * T;
      const vs = linspace(0.2, 2.5, 60);
      return {
        liveEquationTex:
          `R = \\frac{mv_\\perp}{|q|B} = ${R.toFixed(2)}\\,R_0,\\quad T = \\frac{2\\pi m}{|q|B} = ${T.toFixed(2)}\\,T_0,\\quad h = v_\\parallel T = ${pitch.toFixed(2)}\\,R_0`,
        statusLine: `回旋半径 R = ${R.toFixed(2)} R₀，周期 T = ${T.toFixed(2)} T₀ 保持与速率独立，螺旋前进一圈螺距 h = ${pitch.toFixed(2)} R₀。`,
        chartTitle: '回旋半径 R 与周期 T 随垂直速率变化对比',
        xAxisTitle: '垂直分速率 v⊥ / v₀',
        yAxisTitle: '归一化尺度',
        traces: [
          { type: 'scatter', mode: 'lines', name: '轨道半径 R(v⊥)', x: vs, y: vs.map((v) => v / B), line: { color: pal.c, width: 2.5 } },
          { type: 'scatter', mode: 'lines', name: '回旋周期 T / 2π', x: vs, y: vs.map(() => 1 / B), line: { color: pal.b, width: 2.2, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前运行点', x: [vp], y: [R], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch13_hall_effect: {
    kind: 'ch13_hall_effect',
    engine: 'three',
    title: '霍尔效应三维载流薄片偏转实验台',
    subtitle: '三维旋转观察沿磁场厚度 d、横向宽度 b、载流子偏转轨迹及正负电荷侧面积累，实时切换电子与空穴极性',
    prediction: {
      prompt: '保持电流 $I$、磁场 $B$ 与载流子浓度 $n$ 不变，若把半导体薄片沿磁场方向的厚度 $d$ 减半，测得的霍尔电压 $U_H$ 将如何变化？',
      options: [
        '减半为原来的 1/2',
        '增大为原来的 2 倍',
        '保持不变',
        '增大为原来的 4 倍',
      ],
      answerIdx: 1,
      explanation: '由霍尔电压公式 $U_H = IB/(nqd)$ 可知，$U_H$ 与沿磁场方向的厚度 $d$ 成反比，厚度减半使霍尔电压翻倍，并与横向宽度 $b$ 相互抵消。',
    },
    sliders: [
      { key: 'B', label: '外磁场强度 B', min: 0.2, max: 2.0, step: 0.1, defaultValue: 1.0, unit: 'T' },
      { key: 'dThick', label: '沿磁场厚度 d', min: 0.4, max: 2.0, step: 0.1, defaultValue: 0.8, unit: 'mm' },
    ],
    toggle: {
      key: 'carrierType',
      label: '载流子类型',
      options: [
        { value: -1, label: 'N 型自由电子载流子' },
        { value: 1, label: 'P 型正电空穴载流子' },
      ],
      defaultValue: -1,
    },
    compute: (p, pal) => {
      const B = p.B ?? 1.0;
      const d = p.dThick ?? 0.8;
      const isHole = (p.carrierType ?? -1) > 0;
      const uH = (1.6 * B) / d; // mV normalized
      const bGrid = linspace(0, 2.2, 60);
      return {
        liveEquationTex:
          `U_H = \\frac{IB}{nqd} = ${uH.toFixed(2)}\\,\\mathrm{mV},\\quad \\text{载流子：}${isHole ? '\\text{正空穴，前侧 (+z) 高电势}' : '\\text{负电子，前侧 (+z) 低电势}'}`,
        statusLine: `电流向右 (+x)、磁场向上 (+y) 时，${isHole ? '正空穴向右运动受洛伦兹力向前侧 (+z) 偏转，前侧积累正电荷呈高电势' : '负电子向左逆流漂移同样受洛伦兹力向前侧 (+z) 偏转，前侧积累负电荷呈低电势'}。`,
        chartTitle: '霍尔电压 UH 随磁场 B 线性响应曲线',
        xAxisTitle: '磁感应强度 B (T)',
        yAxisTitle: '霍尔电压 UH (mV)',
        traces: [
          { type: 'scatter', mode: 'lines', name: `当前厚度 d = ${d.toFixed(1)} mm`, x: bGrid, y: bGrid.map((b) => (1.6 * b) / d), line: { color: pal.c, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '参照厚片 d = 1.6 mm', x: bGrid, y: bGrid.map((b) => (1.6 * b) / 1.6), line: { color: pal.b, width: 1.8, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前测量点', x: [B], y: [uH], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch13_ampere_force_media: {
    kind: 'ch13_ampere_force_media',
    engine: 'three',
    title: '载流线圈三维磁矩与磁力矩实验台',
    subtitle: '三维旋转载流矩形线圈相对外磁场的法线夹角 θ，实时观测磁矩矢量、回复磁力矩大小与势能平衡位置',
    prediction: {
      prompt: '平面载流线圈的磁矩 $\\vec{p}_m$ 与匀强外磁场 $\\vec{B}$ 夹角为 $\\theta$，线圈所受磁力矩达到最大值的角度是哪一个？',
      options: [
        '$\\theta = 0^\\circ$，即线圈平面垂直于磁场',
        '$\\theta = 90^\\circ$，即线圈平面平行于磁场',
        '$\\theta = 180^\\circ$，即磁矩反向于磁场',
        '任意角度力矩均相等',
      ],
      answerIdx: 1,
      explanation: '磁力矩大小 $M = p_m B \\sin\\theta$，当磁矩垂直磁场、线圈平面平行于磁场时 $\\sin\\theta = 1$，磁力矩达到最大。',
    },
    sliders: [
      { key: 'thetaDeg', label: '磁矩与磁场夹角 θ', min: 0, max: 180, step: 5, defaultValue: 60, unit: '°' },
    ],
    compute: (p, pal) => {
      const deg = p.thetaDeg ?? 60;
      const rad = (deg * Math.PI) / 180;
      const mVal = Math.sin(rad);
      const uVal = -Math.cos(rad);
      const degs = linspace(0, 180, 90);
      return {
        liveEquationTex:
          `\\theta = ${deg}^\\circ,\\quad M = p_m B\\sin\\theta = ${mVal.toFixed(3)}\\,p_m B,\\quad W_m = -p_m B\\cos\\theta = ${uVal.toFixed(3)}\\,p_m B`,
        statusLine: `夹角 ${deg}° 时磁力矩为最大值的 ${(mVal * 100).toFixed(1)}%，θ = 0° 为势能最低的稳定平衡态，θ = 180° 为非稳定平衡态。`,
        chartTitle: '磁力矩与磁势能角度曲线',
        xAxisTitle: '夹角 θ (°)',
        yAxisTitle: '归一化幅值',
        traces: [
          { type: 'scatter', mode: 'lines', name: '磁力矩 M = sinθ', x: degs, y: degs.map((d) => Math.sin((d * Math.PI) / 180)), line: { color: pal.c, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '磁势能 Wm = -cosθ', x: degs, y: degs.map((d) => -Math.cos((d * Math.PI) / 180)), line: { color: pal.b, width: 2.1, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前取向', x: [deg, deg], y: [mVal, uVal], marker: { color: pal.a, size: 10, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch14_motional_rail: {
    kind: 'ch14_motional_rail',
    engine: 'three',
    title: '动生电动势滑轨切割三维 RK4 动力学实验台',
    subtitle: '三维演示导体棒在磁场导轨上运动切割磁感线，通过四阶 Runge-Kutta 实时计算速度衰减、感应电流与焦耳热转化',
    prediction: {
      prompt: '光滑水平导轨上的导体棒获得初速度 $v_0$ 后仅受安培阻力自由滑行直至静止，整个过程回路电阻产生的总焦耳热等于多少？',
      options: [
        '大于初始动能 $\\frac{1}{2}mv_0^2$',
        '严格等于初始动能 $\\frac{1}{2}mv_0^2$，与磁场强弱和电阻大小均保持独立',
        '与磁场平方 $B^2$ 成正比',
        '与电阻 $R$ 成反比',
      ],
      answerIdx: 1,
      explanation: '无外力做功时，棒的初始机械动能通过安培力做负功全部转化为回路焦耳热，磁场和电阻仅决定衰减快慢。',
    },
    sliders: [
      { key: 'B', label: '磁感应强度 B', min: 0.4, max: 2.2, step: 0.1, defaultValue: 1.2, unit: 'T' },
      { key: 'R', label: '回路电阻 R', min: 0.4, max: 3.0, step: 0.2, defaultValue: 1.2, unit: 'Ω' },
    ],
    toggle: {
      key: 'driven',
      label: '运动驱动条件',
      options: [
        { value: 0, label: '初速自由滑行阻尼减速' },
        { value: 1, label: '恒定外力拉动趋近收尾速度' },
      ],
      defaultValue: 0,
    },
    compute: (p, pal) => {
      const B = p.B ?? 1.2;
      const R = p.R ?? 1.2;
      const driven = (p.driven ?? 0) === 1;
      const samples = integrateMotionalRail(B, 1.0, R, 2.0, driven, 72);
      const tau = R / (B * B);
      const emf0 = B * 1.0 * 2.0;
      const i0 = emf0 / R;
      return {
        liveEquationTex:
          `\\varepsilon_0 = BLv_0 = ${emf0.toFixed(2)}\\,\\mathrm{V},\\quad I_0 = ${i0.toFixed(2)}\\,\\mathrm{A},\\quad \\tau = \\frac{mR}{B^2 L^2} = ${tau.toFixed(2)}\\,\\mathrm{s}`,
        statusLine: driven
          ? `恒力拉动下导体棒速度按指数逼近收尾速度 v = 2.0 m/s，特征时间常数 τ = ${tau.toFixed(2)} s。`
          : `自由阻尼滑行下速度按 exp(-t/τ) 衰减，初始动能 2.00 J 全部转化为电阻焦耳热，τ = ${tau.toFixed(2)} s。`,
        chartTitle: 'RK4 数值求解导体棒速度与累计焦耳热曲线',
        xAxisTitle: '时间 t (s)',
        yAxisTitle: '速度 (m/s) / 焦耳热 (J)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '导体棒速度 v(t)', x: samples.map((s) => s.t), y: samples.map((s) => s.v), line: { color: pal.b, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '累计焦耳热 Q(t)', x: samples.map((s) => s.t), y: samples.map((s) => s.jouleHeat), line: { color: pal.c, width: 2.2, dash: 'dash' } },
        ],
      };
    },
  },

  ch14_vortex_efield: {
    kind: 'ch14_vortex_efield',
    engine: 'three',
    title: '变化磁场激发涡旋感生电场三维实验台',
    subtitle: '调节圆柱磁场变化率 dB/dt 与探测环路半径 r，三维观察同心闭合涡旋电场线及柱内线性、柱外反比分布',
    prediction: {
      prompt: '半径为 $R$ 的无限长圆柱形匀强磁场区域内磁场均匀增强，圆柱外部距轴线 $r > R$ 处的感生电场强大小如何随 $r$ 变化？',
      options: [
        '柱外无磁场因此感生电场为零',
        '与 $1/r$ 成反比衰减，因为包围的磁通变化率锁定在 $\\pi R^2 \\dot{B}$',
        '与 $r$ 成正比线性增大',
        '与 $1/r^2$ 成反比衰减',
      ],
      answerIdx: 1,
      explanation: '尽管柱外 $B = 0$，半径 $r > R$ 的同心圆环路依然包围了整个 $\\pi R^2$ 的变化磁通，故 $E_i\\cdot 2\\pi r = \\pi R^2 |\\dot{B}|$，解得 $E_i = \\frac{R^2}{2r}|\\dot{B}|$。',
    },
    sliders: [
      { key: 'rRatio', label: '探测环半径 r / R', min: 0.15, max: 2.8, step: 0.05, defaultValue: 1.25, unit: 'R' },
      { key: 'dBdt', label: '磁场变化率 dB/dt', min: -2.0, max: 2.0, step: 0.2, defaultValue: 1.2, unit: 'T/s' },
    ],
    compute: (p, pal) => {
      const r = p.rRatio ?? 1.25;
      const rate = p.dBdt ?? 1.2;
      const rs = linspace(0.05, 3.0, 140);
      const absRate = Math.abs(rate);
      const ys = rs.map((v) => (v < 1 ? 0.5 * v * absRate : (0.5 / v) * absRate));
      const yCur = r < 1 ? 0.5 * r * absRate : (0.5 / r) * absRate;
      return {
        liveEquationTex:
          `\\frac{r}{R} = ${r.toFixed(2)},\\quad \\frac{\\mathrm{d}B}{\\mathrm{d}t} = ${rate.toFixed(1)}\\,\\mathrm{T/s},\\quad E_i = ${yCur.toFixed(3)}\\,R\\,\\mathrm{V/m}`,
        statusLine:
          Math.abs(rate) < 1e-3
            ? `在 r = ${r.toFixed(2)} R 处，磁场变化率为零（dB/dt = 0），空间中不激发感生涡旋电场（Ei = 0）。`
            : `在 r = ${r.toFixed(2)} R 处，感生电场在柱面 r = R 处达到峰值 ${(0.5 * absRate).toFixed(2)} R V/m，${rate > 0 ? '向上磁场增强时，按楞次定律俯视涡旋电场沿顺时针绕行' : '向上磁场减弱时，按楞次定律俯视涡旋电场沿逆时针绕行'}。`,
        chartTitle: '涡旋感生电场强度径向分布 Ei(r)',
        xAxisTitle: '径向距离 r / R',
        yAxisTitle: '感生场强 Ei / R (V/m)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '感生场强 Ei(r)', x: rs, y: ys, line: { color: pal.c, width: 2.6 }, fill: 'tozeroy', fillcolor: 'rgba(184, 74, 39, 0.12)' },
          { type: 'scatter', mode: 'markers', name: '当前环路半径 r', x: [r], y: [yCur], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch14_inductance_rl: {
    kind: 'ch14_inductance_rl',
    engine: 'three',
    title: '螺线管自感互感耦合与 RL 暂态三维实验台',
    subtitle: '三维演示主副共轴螺线管磁链耦合，调节自感系数与回路电阻实时模拟通断电指数电流及储能积累曲线',
    prediction: {
      prompt: '含自感线圈的 RL 直流电路接通电源瞬间，由于磁场能量不能突变，回路电流的初始值与时间常数分别为多少？',
      options: [
        '初始电流立即跃变至 $\\mathcal{E}/R$，时间常数为 $LR$',
        '初始电流为 $0$，随后以时间常数 $\\tau = L/R$ 指数逼近稳态电流 $\\mathcal{E}/R$',
        '初始电流为 $0$，时间常数为 $R/L$',
        '电流始终保持为零',
      ],
      answerIdx: 1,
      explanation: '自感磁能 $W_m = \\frac{1}{2}LI^2$ 连续变化使电流从零平滑上升，求解微分方程 $L\\frac{\\mathrm{d}I}{\\mathrm{d}t}+IR=\\mathcal{E}$ 得时间常数 $\\tau = L/R$。',
    },
    sliders: [
      { key: 'L', label: '自感系数 L', min: 0.4, max: 4.0, step: 0.2, defaultValue: 1.6, unit: 'H' },
      { key: 'R', label: '回路电阻 R', min: 0.5, max: 4.0, step: 0.25, defaultValue: 1.0, unit: 'Ω' },
    ],
    toggle: {
      key: 'discharge',
      label: '暂态过程',
      options: [
        { value: 0, label: '接通电源建立电流' },
        { value: 1, label: '短接断电衰减放能' },
      ],
      defaultValue: 0,
    },
    compute: (p, pal) => {
      const L = p.L ?? 1.6;
      const R = p.R ?? 1.0;
      const discharge = (p.discharge ?? 0) === 1;
      const tau = L / R;
      const iMax = 4.0 / R;
      const wMax = 0.5 * L * iMax * iMax;
      const ts = linspace(0, Math.max(4, 4.5 * tau), 100);
      const is = ts.map((t) => (discharge ? iMax * Math.exp(-t / tau) : iMax * (1 - Math.exp(-t / tau))));
      const ws = is.map((i) => 0.5 * L * i * i);
      return {
        liveEquationTex:
          `\\tau = \\frac{L}{R} = ${tau.toFixed(2)}\\,\\mathrm{s},\\quad I_{\\max} = ${iMax.toFixed(2)}\\,\\mathrm{A},\\quad W_{m,\\max} = \\frac{1}{2}LI_{\\max}^2 = ${wMax.toFixed(2)}\\,\\mathrm{J}`,
        statusLine: `时间常数 τ = ${tau.toFixed(2)} s，经过一个时间常数后电流变化完成 63.2%，稳态储存在线圈磁场空间的能量为 ${wMax.toFixed(2)} J。`,
        chartTitle: 'RL 回路电流 I(t) 与自感磁能 Wm(t) 暂态曲线',
        xAxisTitle: '时间 t (s)',
        yAxisTitle: '电流 (A) / 磁能 (J)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '回路电流 I(t)', x: ts, y: is, line: { color: pal.b, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '储存磁能 Wm(t)', x: ts, y: ws, line: { color: pal.c, width: 2.2, dash: 'dash' } },
        ],
      };
    },
  },

  ch14_maxwell_wave: {
    kind: 'ch14_maxwell_wave',
    engine: 'three',
    title: '平面电磁波三维正交传播实验台',
    subtitle: '三维实时传播正交电磁横波，观察同相振动的电场梳、磁场梳、右手螺旋能流矢量及瞬时能流密度波形',
    prediction: {
      prompt: '真空中沿 $+x$ 方向传播的平面简谐电磁波，若某时刻某点电场 $\\vec{E}$ 指向 $+y$ 方向，则该点磁场 $\\vec{B}$ 的方向与相位特点是什么？',
      options: [
        '$\\vec{B}$ 沿 $+z$ 方向，且与 $\\vec{E}$ 同相位',
        '$\\vec{B}$ 沿 $-z$ 方向，且落后 $\\vec{E}$ 四分之一周期',
        '$\\vec{B}$ 沿 $+x$ 方向，且与 $\\vec{E}$ 同相位',
        '$\\vec{B}$ 沿 $+z$ 方向，且相位相差 $90^\\circ$',
      ],
      answerIdx: 0,
      explanation: '平面电磁波为横波且满足 $\\vec{E}\\times\\vec{B}$ 沿传播方向 $+x$，由右手螺旋知 $\\vec{B}$ 沿 $+z$，且二者同相振动满足 $E = cB$。',
    },
    sliders: [
      { key: 'nIndex', label: '介质折射率 n', min: 1.0, max: 2.5, step: 0.1, defaultValue: 1.0, unit: '' },
      { key: 'amp', label: '电场振幅 E₀', min: 0.5, max: 2.0, step: 0.1, defaultValue: 1.2, unit: 'E₁' },
    ],
    compute: (p, pal) => {
      const n = p.nIndex ?? 1.0;
      const amp = p.amp ?? 1.2;
      const xs = linspace(0, 2 * Math.PI, 120);
      const eWave = xs.map((x) => amp * Math.sin(n * x));
      const sWave = xs.map((x) => amp * amp * n * Math.sin(n * x) ** 2);
      const speedFrac = 1 / n;
      return {
        liveEquationTex:
          `v = \\frac{c}{n} = ${speedFrac.toFixed(3)}\\,c,\\quad \\frac{E}{B} = v,\\quad w_e = w_m,\\quad \\langle S \\rangle = \\frac{1}{2}n\\varepsilon_0 c E_0^2`,
        statusLine: `在折射率 n = ${n.toFixed(1)} 介质中，波速降为 ${speedFrac.toFixed(3)} c，波长缩短为真空波长的 ${(100 / n).toFixed(1)}%，电场能与磁场能瞬时密度时刻相等。`,
        chartTitle: '电场波形 E(x) 与瞬时坡印廷能流 S(x)',
        xAxisTitle: '空间相位 kx (rad)',
        yAxisTitle: '相对幅值',
        traces: [
          { type: 'scatter', mode: 'lines', name: '电场分量 E(x)', x: xs, y: eWave, line: { color: pal.c, width: 2.5 } },
          { type: 'scatter', mode: 'lines', name: '能流密度 S(x) ∝ E²', x: xs, y: sWave, line: { color: pal.d, width: 2.2 }, fill: 'tozeroy', fillcolor: 'rgba(46, 111, 64, 0.14)' },
        ],
      };
    },
  },

  ch15_spacetime_lorentz: {
    kind: 'ch15_spacetime_lorentz',
    engine: 'canvas',
    title: '狭义相对论光钟、尺缩与闵可夫斯基时空实验台',
    subtitle: '拖动惯性系相对速率 β = v/c，同步观察动尺沿运动方向收缩、动钟光路倾斜变慢及洛伦兹因子非线性飙升',
    prediction: {
      prompt: '一艘飞船相对地面以速率 $0.8c$ 飞过，飞船内与运动方向垂直放置的一根标尺原长为 $1.0\\,\\mathrm{m}$，地面观测者测得该标尺长度是多少？',
      options: [
        '收缩为 $0.6\\,\\mathrm{m}$',
        '仍为 $1.0\\,\\mathrm{m}$，垂直于相对运动方向的尺寸保持不变',
        '伸长为 $1.67\\,\\mathrm{m}$',
        '收缩为 $0.8\\,\\mathrm{m}$',
      ],
      answerIdx: 1,
      explanation: '洛伦兹变换中 $y\' = y$、$z\' = z$，长度收缩只发生在平行于相对速度的方向上，横向几何尺寸完全不变。',
    },
    sliders: [
      { key: 'beta', label: '相对速率 β = v / c', min: 0.0, max: 0.96, step: 0.02, defaultValue: 0.80, unit: 'c' },
    ],
    compute: (p, pal) => {
      const beta = p.beta ?? 0.8;
      const gamma = 1 / Math.sqrt(Math.max(1e-6, 1 - beta * beta));
      const invGamma = 1 / gamma;
      const bs = linspace(0, 0.96, 120);
      return {
        liveEquationTex:
          `\\beta = ${beta.toFixed(2)},\\quad \\gamma = \\frac{1}{\\sqrt{1-\\beta^2}} = ${gamma.toFixed(3)},\\quad l = ${invGamma.toFixed(3)}\\,l_0,\\quad \\Delta t = ${gamma.toFixed(3)}\\,\\Delta\\tau`,
        statusLine: `在相对速率 ${beta.toFixed(2)} c 下，沿运动方向长度收缩至原长的 ${(invGamma * 100).toFixed(1)}%，异地观测时间间隔膨胀为原时的 ${gamma.toFixed(2)} 倍。`,
        chartTitle: '洛伦兹膨胀因子 γ(β) 与长度收缩比 1/γ(β)',
        xAxisTitle: '相对速率 β = v / c',
        yAxisTitle: '因子数值',
        traces: [
          { type: 'scatter', mode: 'lines', name: '时间膨胀因子 γ', x: bs, y: bs.map((b) => 1 / Math.sqrt(1 - b * b)), line: { color: pal.c, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '长度收缩比 1/γ', x: bs, y: bs.map((b) => Math.sqrt(1 - b * b)), line: { color: pal.b, width: 2.3, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前速率点', x: [beta, beta], y: [gamma, invGamma], marker: { color: pal.a, size: 10, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch15_vel_doppler: {
    kind: 'ch15_vel_doppler',
    engine: 'canvas',
    title: '洛伦兹速度变换与相对论多普勒波前实验台',
    subtitle: '实时拖动双参考系速度，对比经典伽利略叠加与相对论亚光速饱和极限，同步观察光源高速逼近远离的波前疏密变化',
    prediction: {
      prompt: '两艘飞船相对地面分别以 $0.8c$ 迎面相向飞行，一艘飞船测得另一艘飞船逼近自己的相对速率为多少？',
      options: [
        '$1.60c$',
        '$\\dfrac{1.60}{1 + 0.64}c \\approx 0.976c$，严格小于光速 $c$',
        '严格等于光速 $c$',
        '$0.80c$',
      ],
      answerIdx: 1,
      explanation: '代入洛伦兹速度变换 $u = (v_1 + v_2)/(1 + v_1 v_2/c^2) = 1.60c / 1.64 \\approx 0.976c$，任何亚光速合成结果均不会超过真空光速。',
    },
    sliders: [
      { key: 'v1', label: '飞船速率 v / c', min: -0.9, max: 0.9, step: 0.05, defaultValue: 0.6, unit: 'c' },
      { key: 'uPrime', label: '系内速率 u\' / c', min: -0.9, max: 0.9, step: 0.05, defaultValue: 0.6, unit: 'c' },
    ],
    compute: (p, pal) => {
      const v = p.v1 ?? 0.6;
      const up = p.uPrime ?? 0.6;
      const uRel = (up + v) / (1 + up * v);
      const uClassic = up + v;
      const doppler = Math.sqrt((1 + v) / Math.max(1e-4, 1 - v));
      const xs = linspace(-0.95, 0.95, 100);
      return {
        liveEquationTex:
          `u_x = \\frac{${up.toFixed(2)} + (${v.toFixed(2)})}{1 + (${up.toFixed(2)})(${v.toFixed(2)})}c = ${uRel.toFixed(3)}\\,c,\\quad \\frac{\\nu}{\\nu_0} = ${doppler.toFixed(3)}`,
        statusLine: `伽利略直接相加给出 ${uClassic.toFixed(2)} c，而洛伦兹合成严格约束在 ${uRel.toFixed(3)} c；光源纵向多普勒频率比为 ${doppler.toFixed(3)}。`,
        chartTitle: '相对论速度合成与经典叠加对比曲线',
        xAxisTitle: '系内速度 u\' / c',
        yAxisTitle: '合成速度 u / c',
        traces: [
          { type: 'scatter', mode: 'lines', name: '洛伦兹速度变换', x: xs, y: xs.map((x) => (x + v) / (1 + x * v)), line: { color: pal.c, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '经典伽利略叠加', x: xs, y: xs.map((x) => Math.max(-1.4, Math.min(1.4, x + v))), line: { color: pal.muted, width: 1.8, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前合成点', x: [up], y: [uRel], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch15_energy_momentum: {
    kind: 'ch15_energy_momentum',
    engine: 'canvas',
    title: '相对论能量-动量直角三角形与质速动能实验台',
    subtitle: '拖动粒子高速比率 β，实时缩放能量动量几何三角形，直观比较相对论动能与经典动能公式在高速区的巨大分歧',
    prediction: {
      prompt: '当粒子运动速率达到 $0.8c$ 时，其相对论动能 $E_k$ 与静止能量 $m_0 c^2$ 的比值是多少？',
      options: [
        '等于 $0.32$（套用经典公式 $\\frac{1}{2}\\beta^2$）',
        '等于 $2/3 \\approx 0.667$（由 $\\gamma = 5/3$ 与 $\\gamma - 1$ 求得）',
        '等于 $5/3 \\approx 1.667$',
        '等于 $1.00$',
      ],
      answerIdx: 1,
      explanation: '当 $\\beta = 0.8$ 时 $\\gamma = 1/0.6 = 5/3$，相对论动能 $E_k = (\\gamma - 1)m_0 c^2 = \\frac{2}{3}m_0 c^2$，远大于经典公式给出的 $0.32 m_0 c^2$。',
    },
    sliders: [
      { key: 'beta', label: '粒子速率 β = v / c', min: 0.05, max: 0.96, step: 0.01, defaultValue: 0.80, unit: 'c' },
    ],
    compute: (p, pal) => {
      const beta = p.beta ?? 0.8;
      const gamma = 1 / Math.sqrt(Math.max(1e-6, 1 - beta * beta));
      const pc = gamma * beta;
      const ekRel = gamma - 1;
      const ekCls = 0.5 * beta * beta;
      const bs = linspace(0, 0.95, 110);
      return {
        liveEquationTex:
          `\\gamma = ${gamma.toFixed(3)},\\quad E = ${gamma.toFixed(3)}\\,E_0,\\quad pc = ${pc.toFixed(3)}\\,E_0,\\quad E_k = ${ekRel.toFixed(3)}\\,E_0`,
        statusLine: `在 v = ${beta.toFixed(2)} c 时，相对论动能为 ${ekRel.toFixed(3)} E₀，经典公式仅给出 ${ekCls.toFixed(3)} E₀，相对偏差已达 ${(((ekRel - ekCls) / Math.max(ekRel, 1e-6)) * 100).toFixed(1)}%。`,
        chartTitle: '相对论动能与经典动能曲线分歧对比',
        xAxisTitle: '速率比 β = v / c',
        yAxisTitle: '动能 Ek / (m₀c²)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '相对论动能 (γ-1)E₀', x: bs, y: bs.map((b) => 1 / Math.sqrt(1 - b * b) - 1), line: { color: pal.c, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '经典动能 ½β²E₀', x: bs, y: bs.map((b) => 0.5 * b * b), line: { color: pal.b, width: 2.0, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前速率点', x: [beta], y: [ekRel], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch16_blackbody_photo: {
    kind: 'ch16_blackbody_photo',
    engine: 'canvas',
    title: '光电效应光电管与普朗克黑体辐射实验台',
    subtitle: '连续调节入射光波长 λ 与金属逸出功 W₀，实时查看真彩光子撞击阴极逸出光电子，或切换查看普朗克黑体辐射谱',
    prediction: {
      prompt: '入射单色光频率已高于金属截止频率 $\\nu_0$，若保持光频率不变而把入射光强增大为原来的 3 倍，遏止电压 $U_a$ 将如何变化？',
      options: [
        '增大为原来的 3 倍',
        '保持完全不变，仅饱和光电流增大为 3 倍',
        '增大为原来的 $\\sqrt{3}$ 倍',
        '减小为原来的 1/3',
      ],
      answerIdx: 1,
      explanation: '单个光子能量 $h\\nu$ 仅由频率决定，因此光电子最大初动能 $eU_a = h\\nu - W_0$ 与光强独立；增大光强仅增加单位时间入射光子数从而提高饱和光电流。',
    },
    sliders: [
      { key: 'lambdaNm', label: '入射光波长 λ', min: 180, max: 680, step: 10, defaultValue: 300, unit: 'nm' },
      { key: 'workEv', label: '金属逸出功 W₀', min: 1.8, max: 5.0, step: 0.1, defaultValue: 2.3, unit: 'eV' },
      { key: 'tempK', label: '黑体温度 T', min: 2500, max: 6500, step: 250, defaultValue: 5000, unit: 'K' },
    ],
    toggle: {
      key: 'subTab',
      label: '实验视图',
      options: [
        { value: 0, label: '光电效应光电管与直线' },
        { value: 1, label: '黑体辐射普朗克光谱' },
      ],
      defaultValue: 0,
    },
    compute: (p, pal) => {
      const lam = p.lambdaNm ?? 300;
      const w0 = p.workEv ?? 2.3;
      const tempK = p.tempK ?? 5000;
      const isBlackbody = (p.subTab ?? 0) === 1;
      if (isBlackbody) {
        const lams = linspace(180, 2200, 120);
        const mCur = lams.map((l) => planckSpectralRadiance(l, tempK));
        const peakCur = Math.max(...mCur, 1e-30);
        const mRefRaw = lams.map((l) => planckSpectralRadiance(l, 4000));
        const peakRef = Math.max(...mRefRaw, 1e-30);
        const powerRatio = Math.pow(tempK / 4000, 4);
        const lamPeak = 2.89777e6 / tempK;
        return {
          liveEquationTex:
            `T = ${tempK}\\,\\mathrm{K},\\quad \\lambda_m = \\frac{b}{T} = ${lamPeak.toFixed(0)}\\,\\mathrm{nm},\\quad \\frac{M_B(T)}{M_B(4000\\,\\mathrm{K})} = ${powerRatio.toFixed(2)}`,
          statusLine: `温度 ${tempK} K 对应维恩峰值波长 ${lamPeak.toFixed(0)} nm，总辐出度为 4000 K 基准的 ${powerRatio.toFixed(2)} 倍；下方曲线各自按峰值归一化，清晰对照谱峰蓝移与红移。`,
          chartTitle: '普朗克黑体辐射峰值归一化相对谱形',
          xAxisTitle: '波长 λ (nm)',
          yAxisTitle: '峰值归一化相对辐出度',
          traces: [
            { type: 'scatter', mode: 'lines', name: `当前 T = ${tempK} K`, x: lams, y: mCur.map((v) => v / peakCur), line: { color: pal.c, width: 2.6 }, fill: 'tozeroy', fillcolor: 'rgba(184, 74, 39, 0.12)' },
            { type: 'scatter', mode: 'lines', name: '对比 4000 K', x: lams, y: mRefRaw.map((v) => v / peakRef), line: { color: pal.b, width: 1.8, dash: 'dash' } },
          ],
        };
      }
      const ePhoton = 1239.84 / lam;
      const ekMax = Math.max(0, ePhoton - w0);
      const lam0 = 1239.84 / w0;
      const nu14 = 2997.92 / lam; // 10^14 Hz
      const nu0_14 = 2997.92 / lam0;
      const nus = linspace(2, 18, 80);
      const eks = nus.map((nu) => Math.max(0, 0.41357 * nu - w0));
      return {
        liveEquationTex:
          `h\\nu = ${ePhoton.toFixed(2)}\\,\\mathrm{eV},\\quad W_0 = ${w0.toFixed(1)}\\,\\mathrm{eV},\\quad E_{k,\\max} = eU_a = ${ekMax.toFixed(2)}\\,\\mathrm{eV}`,
        statusLine:
          ekMax > 0
            ? `入射波长 ${lam} nm 小于红限波长 ${lam0.toFixed(0)} nm，成功逸出光电子，遏止电压为 ${ekMax.toFixed(2)} V。`
            : `入射波长 ${lam} nm 大于金属红限波长 ${lam0.toFixed(0)} nm，光子能量不足以克服逸出功，无光电子逸出。`,
        chartTitle: '光电子最大初动能随入射频率变化直线',
        xAxisTitle: '入射光频率 ν (×10¹⁴ Hz)',
        yAxisTitle: '最大初动能 Ek,max (eV)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '爱因斯坦方程曲线', x: nus, y: eks, line: { color: pal.c, width: 2.6 } },
          { type: 'scatter', mode: 'markers', name: '截止红限 ν₀', x: [nu0_14], y: [0], marker: { color: pal.d, size: 9 } },
          { type: 'scatter', mode: 'markers', name: '当前入射光', x: [nu14], y: [ekMax], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch16_compton: {
    kind: 'ch16_compton',
    engine: 'canvas',
    title: '康普顿散射二维相对论碰撞实验台',
    subtitle: '拖动光子散射角 φ，实时解算康普顿波长偏移、散射光子能量损失、反冲电子动能以及精确反冲角 θ',
    prediction: {
      prompt: 'X 射线发生康普顿散射时，若探测到散射光子相对于入射方向的散射角 $\\varphi = 180^\\circ$（正背向散射），波长改变量 $\\Delta\\lambda$ 达到什么数值？',
      options: [
        '等于 $0$',
        '等于 $2\\lambda_C \\approx 4.85\\,\\mathrm{pm}$，此时反冲电子获得最大动能',
        '等于 $\\lambda_C \\approx 2.43\\,\\mathrm{pm}$',
        '等于入射波长 $\\lambda_0$',
      ],
      answerIdx: 1,
      explanation: '将 $\\varphi = 180^\\circ$ 代入 $\\Delta\\lambda = \\lambda_C(1 - \\cos\\varphi)$ 得 $2\\lambda_C \\approx 4.852\\,\\mathrm{pm}$，光子损失能量最大，反冲电子沿正前方飞出。',
    },
    sliders: [
      { key: 'phiDeg', label: '光子散射角 φ', min: 0, max: 180, step: 5, defaultValue: 90, unit: '°' },
      { key: 'lambda0', label: '入射波长 λ₀', min: 10, max: 100, step: 5, defaultValue: 50, unit: 'pm' },
    ],
    compute: (p, pal) => {
      const phi = p.phiDeg ?? 90;
      const lam0 = p.lambda0 ?? 50;
      const k = comptonKinematics(phi, lam0);
      const phis = linspace(0, 180, 91);
      return {
        liveEquationTex:
          `\\Delta\\lambda = 2.426(1-\\cos ${phi}^\\circ) = ${k.deltaLambdaPm.toFixed(2)}\\,\\mathrm{pm},\\quad E_{k,e} = ${k.ekKev.toFixed(2)}\\,\\mathrm{keV},\\quad \\theta = ${k.thetaDeg.toFixed(1)}^\\circ`,
        statusLine: `散射角 ${phi}° 时波长由 ${lam0} pm 增至 ${k.lambdaPm.toFixed(2)} pm，反冲电子沿下方 ${k.thetaDeg.toFixed(1)}° 方向带走 ${k.ekKev.toFixed(2)} keV 动能。`,
        chartTitle: '康普顿波长偏移 Δλ(φ) 与反冲电子动能曲线',
        xAxisTitle: '光子散射角 φ (°)',
        yAxisTitle: 'Δλ (pm) / 反冲动能 Ek (keV)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '波长改变量 Δλ (pm)', x: phis, y: phis.map((d) => comptonKinematics(d, lam0).deltaLambdaPm), line: { color: pal.c, width: 2.6 } },
          { type: 'scatter', mode: 'lines', name: '反冲电子动能 Ek (keV)', x: phis, y: phis.map((d) => comptonKinematics(d, lam0).ekKev), line: { color: pal.d, width: 2.1, dash: 'dash' } },
          { type: 'scatter', mode: 'markers', name: '当前散射角', x: [phi], y: [k.deltaLambdaPm], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch16_bohr_hydrogen: {
    kind: 'ch16_bohr_hydrogen',
    engine: 'canvas',
    title: '玻尔氢原子定态轨道与光谱跃迁实验台',
    subtitle: '选择初态主量子数 n 与末态主量子数 k，动态显示电子轨道半径跳变、真实光谱颜色辐射光子及能级跃迁柱图',
    prediction: {
      prompt: '大量氢原子处于 $n = 4$ 激发态，向低能级自发跃迁的过程中最多能辐射出多少条不同波长的谱线？',
      options: [
        '3 条',
        '6 条，由组合数 $C_4^2 = 4\\times 3 / 2 = 6$ 给出',
        '4 条',
        '12 条',
      ],
      answerIdx: 1,
      explanation: '大量原子可沿所有可能的两两能级组合向下跃迁，总谱线条数为 $n(n-1)/2 = 6$ 条，包括 3 条赖曼系、2 条巴耳末系和 1 条帕邢系。',
    },
    sliders: [
      { key: 'nHigh', label: '初态高能级 n', min: 2, max: 6, step: 1, defaultValue: 4, unit: '' },
      { key: 'nLow', label: '末态低能级 k', min: 1, max: 5, step: 1, defaultValue: 2, unit: '' },
    ],
    compute: (p, pal) => {
      const nH = Math.max(2, Math.round(p.nHigh ?? 4));
      const nL = Math.min(nH - 1, Math.max(1, Math.round(p.nLow ?? 2)));
      const eH = -13.6 / (nH * nH);
      const eL = -13.6 / (nL * nL);
      const dE = eH - eL;
      const lamNm = 1239.84 / Math.max(dE, 1e-6);
      const series = nL === 1 ? '赖曼系紫外区' : nL === 2 ? '巴耳末系可见光区' : '帕邢及红外谱系';
      const ns = [1, 2, 3, 4, 5, 6];
      return {
        liveEquationTex:
          `E_${nH} = ${eH.toFixed(2)}\\,\\mathrm{eV},\\; E_${nL} = ${eL.toFixed(2)}\\,\\mathrm{eV},\\; \\Delta E = ${dE.toFixed(2)}\\,\\mathrm{eV},\\; \\lambda = ${lamNm.toFixed(1)}\\,\\mathrm{nm}`,
        statusLine: `从 n = ${nH} 跃迁至 k = ${nL} 释放 ${dE.toFixed(2)} eV 光子，波长 ${lamNm.toFixed(1)} nm，归属${series}；大量 n = ${nH} 原子共辐射 ${(nH * (nH - 1)) / 2} 条谱线。`,
        chartTitle: '氢原子前六个定态能级深度对比',
        xAxisTitle: '主量子数 n',
        yAxisTitle: '定态能量 En (eV)',
        traces: [
          {
            type: 'bar',
            name: '定态能级 En',
            x: ns.map((n) => `n=${n}`),
            y: ns.map((n) => -13.6 / (n * n)),
            marker: {
              color: ns.map((n) => (n === nH ? pal.a : n === nL ? pal.c : pal.b)),
            },
          },
        ],
      };
    },
  },

  ch16_wave_uncertainty: {
    kind: 'ch16_wave_uncertainty',
    engine: 'canvas',
    title: '电子单缝衍射与海森堡不确定关系实验台',
    subtitle: '动态收缩单缝宽度 Δx，直观观察单粒子电子束衍射屏斑点展宽与横向动量不确定度 Δpx 的反比互克律',
    prediction: {
      prompt: '将电子单缝衍射实验的狭缝宽度 $\\Delta x$ 缩小为原来的一半，荧光屏上中央明纹的角宽度以及横向动量不确定度 $\\Delta p_x$ 将如何变化？',
      options: [
        '狭缝变窄使光斑同步变窄一半',
        '横向动量不确定度加倍，中央衍射亮纹显著变宽',
        '衍射花样保持完全不变',
        '衍射花样消失',
      ],
      answerIdx: 1,
      explanation: '由海森堡不确定关系 $\\Delta x \\cdot \\Delta p_x \\ge \\hbar/2$ 以及单缝衍射条件 $a\\sin\\theta = \\lambda$，狭缝收窄必然使横向动量展宽成反比增大。',
    },
    sliders: [
      { key: 'slitA', label: '狭缝宽度 Δx', min: 0.4, max: 3.0, step: 0.1, defaultValue: 1.0, unit: 'nm' },
      { key: 'accVolt', label: '电子加速电压 U', min: 50, max: 500, step: 25, defaultValue: 150, unit: 'V' },
    ],
    compute: (p, pal) => {
      const a = p.slitA ?? 1.0;
      const U = p.accVolt ?? 150;
      const lamNm = 1.2264 / Math.sqrt(U); // electron de Broglie wavelength in nm
      const sinTheta = Math.min(0.95, lamNm / a);
      const dpMin = 0.5 / a; // hbar / nm
      const us = linspace(-3.5, 3.5, 160);
      const intensity = us.map((u) => {
        const arg = Math.PI * a * u;
        const s = Math.abs(arg) < 1e-4 ? 1 : Math.sin(arg) / arg;
        return s * s;
      });
      return {
        liveEquationTex:
          `\\lambda = \\frac{1.226}{\\sqrt{${U}}} = ${lamNm.toFixed(3)}\\,\\mathrm{nm},\\quad \\sin\\theta_1 = \\frac{\\lambda}{a} = ${sinTheta.toFixed(3)},\\quad \\Delta p_{x,\\min} = ${dpMin.toFixed(2)}\\,\\frac{\\hbar}{\\mathrm{nm}}`,
        statusLine: `加速电压 ${U} V 对应电子德布罗意波长 ${lamNm.toFixed(3)} nm，当前狭缝宽度 ${a.toFixed(1)} nm 产生的一级极小正弦角为 ${sinTheta.toFixed(3)}。`,
        chartTitle: '单缝衍射横向动量概率分布 |sinc(π a u)|²',
        xAxisTitle: '横向空间频率 u (nm⁻¹)',
        yAxisTitle: '相对概率密度',
        traces: [
          { type: 'scatter', mode: 'lines', name: '衍射强度包络', x: us, y: intensity, line: { color: pal.b, width: 2.6 }, fill: 'tozeroy', fillcolor: 'rgba(38, 92, 143, 0.14)' },
        ],
      };
    },
  },

  ch16_well_tunnel_osc: {
    kind: 'ch16_well_tunnel_osc',
    engine: 'canvas',
    title: '一维定态势阱与分裂算符 FFT 量子隧穿实验台',
    subtitle: '内嵌基-2 快速傅里叶变换含时薛定谔求解器，60 帧实时演示高斯波包撞击势垒发生反射、指数衰减与量子隧穿，支持切换一维无限深势阱驻波',
    prediction: {
      prompt: '质量为 $m$、能量 $E < U_0$ 的微观粒子穿过有限宽矩形势垒发生量子隧穿后，透射到势垒右侧的德布罗意波长与左侧入射波长相比如何？',
      options: [
        '透射后能量损失，因此波长明显变长',
        '波长与能量完全不变，仅振幅和概率密度大幅衰减',
        '波长缩短为原来的一半',
        '透射后粒子静止不动',
      ],
      answerIdx: 1,
      explanation: '势垒两侧势能均为零，定态隧穿过程总能量 $E$ 守恒，因此透射粒子动量与德布罗意波长保持原值，衰减的仅是波函数幅值与透射概率。',
    },
    sliders: [
      { key: 'eRatio', label: '能量势垒比 E / U₀', min: 0.35, max: 1.30, step: 0.05, defaultValue: 0.75, unit: '' },
      { key: 'barWidth', label: '势垒厚度 / 势阱量子数', min: 1, max: 5, step: 1, defaultValue: 2, unit: '' },
    ],
    toggle: {
      key: 'wellMode',
      label: '量子模型切换',
      options: [
        { value: 0, label: 'FFT 实时含时波包隧穿' },
        { value: 1, label: '一维无限深势阱定态驻波' },
      ],
      defaultValue: 0,
    },
    compute: (p, pal) => {
      const ratio = p.eRatio ?? 0.75;
      const nOrW = Math.round(p.barWidth ?? 2);
      const isWell = (p.wellMode ?? 0) === 1;
      if (isWell) {
        const n = Math.max(1, Math.min(5, nOrW));
        const xs = linspace(0, 1, 140);
        const psi = xs.map((x) => Math.sqrt(2) * Math.sin(n * Math.PI * x));
        const prob = psi.map((v) => v * v);
        return {
          liveEquationTex:
            `n = ${n},\\quad E_${n} = ${n * n}\\,E_1 = \\frac{${n * n}h^2}{8ma^2},\\quad \\text{节点数} = ${n - 1}`,
          statusLine: `一维无限深势阱第 ${n} 定态能级能量为基态的 ${n * n} 倍，波函数在区间 (0, a) 内恰有 ${n - 1} 个零概率节点。`,
          chartTitle: `势阱第 n = ${n} 态波函数 ψ(x) 与概率密度 |ψ|²`,
          xAxisTitle: '阱内位置 x / a',
          yAxisTitle: '幅值 / 概率密度',
          traces: [
            { type: 'scatter', mode: 'lines', name: '波函数 ψn(x)', x: xs, y: psi, line: { color: pal.b, width: 2.2, dash: 'dash' } },
            { type: 'scatter', mode: 'lines', name: '概率密度 |ψn(x)|²', x: xs, y: prob, line: { color: pal.c, width: 2.6 }, fill: 'tozeroy', fillcolor: 'rgba(184, 74, 39, 0.14)' },
          ],
        };
      }
      const rs = linspace(0.2, 1.4, 100);
      const widthScale = 0.8 + 0.55 * nOrW;
      const calcT = (r: number) => {
        if (r < 0.999) {
          const kappaA = widthScale * Math.sqrt(1 / r - 1);
          const sh = Math.sinh(kappaA);
          return 1 / (1 + (sh * sh) / (4 * r * (1 - r)));
        }
        if (r > 1.001) {
          const kA = widthScale * Math.sqrt(1 - 1 / r);
          const sn = Math.sin(kA);
          return 1 / (1 + (sn * sn) / (4 * r * (r - 1)));
        }
        return 1 / (1 + (widthScale * widthScale) / 4);
      };
      const tCur = calcT(ratio);
      return {
        liveEquationTex:
          `\\frac{E}{U_0} = ${ratio.toFixed(2)},\\quad \\text{精确透射系数 } T = ${(tCur * 100).toFixed(1)}\\%,\\quad \\text{反射系数 } R = ${((1 - tCur) * 100).toFixed(1)}\\%`,
        statusLine: `当前 E/U₀ = ${ratio.toFixed(2)}，势垒档位 ${nOrW}，精确稳态透射概率为 ${(tCur * 100).toFixed(1)}%，左侧画布正在用分裂算符 FFT 实时推进波包。`,
        chartTitle: '一维矩形势垒透射系数 T(E/U₀) 曲线',
        xAxisTitle: '能量与势垒高度比 E / U₀',
        yAxisTitle: '透射概率 T',
        traces: [
          { type: 'scatter', mode: 'lines', name: '精确透射概率 T', x: rs, y: rs.map(calcT), line: { color: pal.c, width: 2.6 }, fill: 'tozeroy', fillcolor: 'rgba(184, 74, 39, 0.12)' },
          { type: 'scatter', mode: 'markers', name: '当前参数点', x: [ratio], y: [tCur], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },

  ch16_operators_qnum: {
    kind: 'ch16_operators_qnum',
    engine: 'three',
    title: '轨道角动量空间量子化锥面与四个量子数三维实验台',
    subtitle: '三维旋转观察角动量矢量 L 绕外磁场 z 轴的进动锥面、2l+1 个分立投影圆环及氢原子各主壳层简并度对比',
    prediction: {
      prompt: '计入电子自旋后，氢原子主量子数 $n = 3$ 壳层最多能容纳多少个不同量子态的电子？',
      options: [
        '9 个',
        '18 个，由计自旋简并度公式 $2n^2 = 2\\times 3^2 = 18$ 确定',
        '6 个',
        '32 个',
      ],
      answerIdx: 1,
      explanation: '对 $n=3$，角量子数取 $l=0,1,2$，每个支壳层容纳 $2(2l+1)$ 个态，合计 $2+6+10 = 18 = 2n^2$ 个态。',
    },
    sliders: [
      { key: 'nQ', label: '主量子数 n', min: 1, max: 4, step: 1, defaultValue: 3, unit: '' },
      { key: 'lQ', label: '角量子数 l', min: 0, max: 3, step: 1, defaultValue: 2, unit: '' },
    ],
    compute: (p, pal) => {
      const n = Math.max(1, Math.round(p.nQ ?? 3));
      const l = Math.min(n - 1, Math.max(0, Math.round(p.lQ ?? 2)));
      const Lmag = Math.sqrt(l * (l + 1));
      const subNames = ['s', 'p', 'd', 'f'];
      const subCap = 2 * (2 * l + 1);
      const ns = [1, 2, 3, 4];
      return {
        liveEquationTex:
          `n=${n},\\; l=${l}\\,(\\text{${n}${subNames[l]}}),\\quad L = \\sqrt{${l * (l + 1)}}\\,\\hbar = ${Lmag.toFixed(2)}\\,\\hbar,\\quad g_n = 2n^2 = ${2 * n * n}`,
        statusLine: `${n}${subNames[l]} 支壳层共有 ${2 * l + 1} 个空间取向锥面，计自旋可容纳 ${subCap} 个电子；正则对易关系 [x̂, p̂x] = iħ 保证位置与动量不对易。`,
        chartTitle: '氢原子壳层轨道简并度 n² 与含自旋容量 2n²',
        xAxisTitle: '主壳层 n',
        yAxisTitle: '量子态数目',
        barmode: 'group',
        traces: [
          { type: 'bar', name: '不计自旋 n²', x: ns.map((k) => `n=${k}`), y: ns.map((k) => k * k), marker: { color: pal.b } },
          { type: 'bar', name: '计入自旋 2n²', x: ns.map((k) => `n=${k}`), y: ns.map((k) => 2 * k * k), marker: { color: pal.c } },
        ],
      };
    },
  },

  ch17_laser: {
    kind: 'ch17_laser',
    engine: 'canvas',
    title: '激光粒子数反转与光学谐振腔纵模实验台',
    subtitle: '拖动泵浦激励强度与谐振腔长 L，实时演示亚稳态粒子数反转超越阈值后触发受激辐射雪崩放大与纵模选频',
    prediction: {
      prompt: '光学谐振腔由两块间距为 $L$ 的平行反射镜组成，它在激光器中的两个核心作用是什么？',
      options: [
        '仅用于阻挡杂散环境光',
        '同时实现沿腔轴定向选向放大的极好方向性，以及驻波条件选频带来的极好单色性',
        '用于降低光子能量',
        '仅提供泵浦激励能源',
      ],
      answerIdx: 1,
      explanation: '偏离腔轴的光子很快逸出腔外，只有沿轴光子反复受激放大获得高方向性；同时腔长驻波条件 $L = k\\lambda/2$ 筛选纵模频率提升单色性与相干性。',
    },
    sliders: [
      { key: 'pump', label: '泵浦激励强度', min: 0.2, max: 2.0, step: 0.1, defaultValue: 1.4, unit: 'Pth' },
      { key: 'cavityCm', label: '谐振腔长 L', min: 15, max: 100, step: 5, defaultValue: 50, unit: 'cm' },
    ],
    compute: (p, pal) => {
      const pump = p.pump ?? 1.4;
      const Lcm = p.cavityCm ?? 50;
      const deltaNuMhz = 15000 / Lcm; // c / (2L) in MHz
      // Align exact inversion threshold N2 = N1 = 50% at pump = 1.0 Pth
      const n2 = Math.min(0.92, Math.max(0.08, 0.10 + 0.40 * pump));
      const n1 = Math.max(0.08, 1 - n2);
      const inverted = pump > 1.0;
      const modes = [-3, -2, -1, 0, 1, 2, 3];
      const gainEnv = modes.map((k) => Math.exp(-0.22 * k * k) * (inverted ? pump : 0.25));
      return {
        liveEquationTex:
          `\\frac{N_2}{N} = ${(n2 * 100).toFixed(0)}\\%,\\; \\frac{N_1}{N} = ${(n1 * 100).toFixed(0)}\\%,\\quad \\Delta\\nu = \\frac{c}{2L} = ${deltaNuMhz.toFixed(0)}\\,\\mathrm{MHz}`,
        statusLine: inverted
          ? `已实现粒子数反转 N₂ > N₁，受激辐射占主导并输出相干激光；腔长 ${Lcm} cm 对应相邻纵模间隔 ${deltaNuMhz.toFixed(0)} MHz。`
          : `当前泵浦低于阈值，处于正常分布 N₁ ≥ N₂，仅产生微弱自发辐射荧光。`,
        chartTitle: '谐振腔纵模梳状选频谱',
        xAxisTitle: '相对纵模序号 Δk',
        yAxisTitle: '相对输出光强',
        traces: [
          { type: 'bar', name: '纵模输出强度', x: modes.map((k) => `${k >= 0 ? '+' : ''}${k}Δν`), y: gainEnv, marker: { color: inverted ? pal.c : pal.muted } },
        ],
      };
    },
  },

  ch17_band: {
    kind: 'ch17_band',
    engine: 'canvas',
    title: '固体能带结构与 N/P 型半导体激发实验台',
    subtitle: '切换本征、N 型与 P 型半导体并调节入射光子能量或温度，实时观察载流子跨禁带跃迁及电子空穴对定向导电',
    prediction: {
      prompt: '硅基半导体掺入微量五价磷原子形成 N 型半导体后，新增的施主能级 $E_d$ 位于能带图的哪个位置？',
      options: [
        '紧靠价带顶部上方，容易俘获价带电子产生空穴',
        '位于禁带中紧靠导带底部下方，常温下极易电离向导带提供多数载流子自由电子',
        '位于导带最顶端以上',
        '位于满带最底端以下',
      ],
      answerIdx: 1,
      explanation: '五价杂质多余的第五个价电子束缚很弱，其施主能级 $E_d$ 紧贴导带底下方约 $0.01$ 至 $0.05\\,\\mathrm{eV}$，室温热激发即可跃入导带成为导电电子。',
    },
    sliders: [
      { key: 'egEv', label: '禁带宽度 Eg', min: 0.6, max: 3.2, step: 0.1, defaultValue: 1.1, unit: 'eV' },
      { key: 'tempK', label: '工作温度 T', min: 150, max: 550, step: 25, defaultValue: 300, unit: 'K' },
    ],
    toggle: {
      key: 'semiType',
      label: '半导体类型',
      options: [
        { value: 0, label: '本征半导体' },
        { value: 1, label: 'N 型施主掺杂' },
        { value: 2, label: 'P 型受主掺杂' },
      ],
      defaultValue: 1,
    },
    compute: (p, pal) => {
      const eg = p.egEv ?? 1.1;
      const T = p.tempK ?? 300;
      const st = p.semiType ?? 1;
      const lamMaxNm = 1239.84 / eg;
      const ts = linspace(150, 550, 80);
      const kB_eV = 8.6173e-5;
      const relCond = (tk: number) => {
        const intrinsic = 1e19 * Math.exp(-eg / (2 * kB_eV * tk));
        const doped = st === 0 ? 0 : 1e15 / (1 + Math.exp(0.045 / (kB_eV * tk)));
        return Math.log10(Math.max(1e6, intrinsic + doped));
      };
      const curCond = relCond(T);
      const labelType = st === 0 ? '本征半导体电子与空穴等数' : st === 1 ? 'N 型半导体多数载流子为自由电子' : 'P 型半导体多数载流子为价带空穴';
      return {
        liveEquationTex:
          `E_g = ${eg.toFixed(1)}\\,\\mathrm{eV},\\quad \\lambda_{\\max} = \\frac{hc}{E_g} = ${lamMaxNm.toFixed(0)}\\,\\mathrm{nm},\\quad \\lg n \\approx ${curCond.toFixed(2)}\\,(\\mathrm{cm}^{-3})`,
        statusLine: `${labelType}：本征光电导长波限为 ${lamMaxNm.toFixed(0)} nm；常温 300 K 时掺杂杂质电离提供的载流子远高于本征激发，高温区本征激发迅速攀升。`,
        chartTitle: '半导体载流子浓度对数 lg(n/cm⁻³) 随温度变化曲线',
        xAxisTitle: '温度 T (K)',
        yAxisTitle: '载流子浓度对数 lg(n)',
        traces: [
          { type: 'scatter', mode: 'lines', name: '相对电导率趋势', x: ts, y: ts.map(relCond), line: { color: pal.d, width: 2.6 }, fill: 'tozeroy', fillcolor: 'rgba(46, 111, 64, 0.14)' },
          { type: 'scatter', mode: 'markers', name: '当前工作温度', x: [T], y: [curCond], marker: { color: pal.a, size: 11, symbol: 'diamond', line: { color: pal.ink, width: 1.5 } } },
        ],
      };
    },
  },
};
