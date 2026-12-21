import type { CramChapterId } from './examCramDataCore';

export interface CramTemplateItem {
  id: string;
  chapterId: Exclude<CramChapterId, 'all'>;
  examSlot: string;
  title: string;
  prototype: string;
  steps: string[];
  mustWriteEquations: string;
  deductionTraps: string;
}

export interface CramEssayItem {
  id: string;
  chapterId: Exclude<CramChapterId, 'all'>;
  examSlot: string;
  question: string;
  keyPoints: Array<{ lead: string; body: string }>;
  mnemonic: string;
}

export interface CramTriggerItem {
  id: string;
  chapterId: Exclude<CramChapterId, 'all'>;
  cue: string;
  action: string;
  formula: string;
  watchOut: string;
}

export interface CramTrapItem {
  id: string;
  chapterId: Exclude<CramChapterId, 'all'>;
  title: string;
  wrongWay: string;
  rightWay: string;
  why: string;
}

export const CRAM_TEMPLATES: CramTemplateItem[] = [
  {
    id: 'tpl-21-dielectric-sphere',
    chapterId: 'ch12',
    examSlot: '第 21 题常驻 · 10 分',
    title: '模板 1：带电导体球 + 同心电介质球壳（求场强 $E(r)$ 与球心电势 $U_O$）',
    prototype: '2024 A 卷第 21 题：半径 $R$、带电 $Q$ 的导体球，外套厚 $d$、相对介电常数 $\\varepsilon_r$ 的均匀介质球壳',
    steps: [
      '**Step 1 分区画同心球高斯面**：明确写出 3 个区域：$r < R$（导体球内）、$R < r < R+d$（介质内）、$r > R+d$（真空外）。',
      '**Step 2 有介质高斯定理求 $D(r)$**：$\\oint \\vec{D}\\cdot\\mathrm{d}\\vec{S} = 4\\pi r^2 D = \\sum q_0$；导体内 $D=0$，导体外各区 $D = \\dfrac{Q}{4\\pi r^2}$。',
      '**Step 3 由 $\\vec{E} = \\vec{D}/(\\varepsilon_0\\varepsilon_r)$ 写分段 $E(r)$**：介质区多一个 $\\varepsilon_r$（$E_2 = \\dfrac{Q}{4\\pi\\varepsilon_0\\varepsilon_r r^2}$），真空外区 $E_3 = \\dfrac{Q}{4\\pi\\varepsilon_0 r^2}$。',
      '**Step 4 分段路径积分求球心电势 $U_O$**：由 $U_\\infty=0$，写 $U_O = \\int_0^\\infty E\\,\\mathrm{d}r = \\int_0^R 0 + \\int_R^{R+d} E_2\\,\\mathrm{d}r + \\int_{R+d}^\\infty E_3\\,\\mathrm{d}r$，代入上下限化简！',
    ],
    mustWriteEquations: '$4\\pi r^2 D = Q$；$E = \\dfrac{D}{\\varepsilon_0\\varepsilon_r}$；$U_O = \\dfrac{Q}{4\\pi\\varepsilon_0}\\left[\\dfrac{1}{\\varepsilon_r}\\left(\\dfrac{1}{R}-\\dfrac{1}{R+d}\\right) + \\dfrac{1}{R+d}\\right]$',
    deductionTraps: '切勿在介质区忘记除以 $\\varepsilon_r$！积分下限是 $R$ 到 $R+d$ 再到 $\\infty$，别把 $R+d$ 抄成 $d$！',
  },
  {
    id: 'tpl-21-concentric-shell',
    chapterId: 'ch12',
    examSlot: '第 21 题常驻 · 10 分',
    title: '模板 2：同心金属球 + 同心金属球壳（求电荷分布、电势与接地/连线变化）',
    prototype: '2024 B 卷第 21 题：半径 $R_1$ 带电 $q_1$ 金属球，外套内外半径 $R_2, R_3$、带电 $q_2$ 的同心金属球壳',
    steps: [
      '**Step 1 写出三层表面电荷**：内球外表 $q_1$；在球壳导体壁内作高斯面（$E=0 \\Rightarrow \\sum q=0$），得壳内壁 $-q_1$；由电荷守恒，壳外壁 $q_1 + q_2$。',
      '**Step 2 逐层叠加写出电势 $U_1, U_2$**：每一均匀带电球面在自身内部贡献常数 $\\dfrac{q}{4\\pi\\varepsilon_0 R}$、在外部贡献 $\\dfrac{q}{4\\pi\\varepsilon_0 r}$。',
      '**Step 3 求电势差 $U_1 - U_2$**：外球壳两层表面在内部贡献抵消，直接得 $U_1 - U_2 = \\dfrac{q_1}{4\\pi\\varepsilon_0}\\left(\\dfrac{1}{R_1}-\\dfrac{1}{R_2}\\right)$。',
      '**Step 4 应对附加问（接地/导线连接）**：外壳接地 $\\Rightarrow$ 外壁电量变 $0$、$U_2=0$；用导线连球与壳 $\\Rightarrow$ 内球和壳内壁电量全变 $0$，电荷全跑到最外壁 $q_1+q_2$！',
    ],
    mustWriteEquations: '$U_1 = \\dfrac{1}{4\\pi\\varepsilon_0}\\left(\\dfrac{q_1}{R_1}-\\dfrac{q_1}{R_2}+\\dfrac{q_1+q_2}{R_3}\\right)$；$U_2 = \\dfrac{q_1+q_2}{4\\pi\\varepsilon_0 R_3}$',
    deductionTraps: '求 $U_1$ 时千万别漏掉壳内壁 $-q_1$ 和壳外壁 $q_1+q_2$ 各自在球心产生的电势项！',
  },
  {
    id: 'tpl-22-coaxial-ampere',
    chapterId: 'ch13',
    examSlot: '第 22 题常驻 · 10 分',
    title: '模板 3：无限长同轴电缆 / 载流圆柱磁场分布 $B(r)$ 与磁能/自感',
    prototype: '2024 A 卷第 22 题：内圆柱半径 $a$ 通电流 $I$，同轴外圆管（内径 $b$、外径 $c$）沿相反方向回流 $I$',
    steps: [
      '**Step 1 划分 4 个同心圆环路区域**：$r < a$、$a < r < b$、$b < r < c$、$r > c$。',
      '**Step 2 逐区列出环路包围净电流 $I_{\\text{内}}$**：(1) $I\\dfrac{r^2}{a^2}$；(2) $I$；(3) $I - I\\dfrac{r^2-b^2}{c^2-b^2} = I\\dfrac{c^2-r^2}{c^2-b^2}$；(4) $I - I = 0$。',
      '**Step 3 套安培环路定理 $2\\pi r B = \\mu_0 I_{\\text{内}}$**：直接除 $2\\pi r$ 得出四段 $B(r)$ 表达式，并说明方向沿圆周切线（右手螺旋）。',
      '**Step 4 若加问单位长磁通/自感**：取长 $l$、宽 $\\mathrm{d}r$ 径向矩形面元 $\\mathrm{d}S = l\\,\\mathrm{d}r$，积分 $\\Phi = \\int_a^b B\\,l\\,\\mathrm{d}r = \\dfrac{\\mu_0 I l}{2\\pi}\\ln\\dfrac{b}{a}$，$L/l = \\dfrac{\\mu_0}{2\\pi}\\ln\\dfrac{b}{a}$。',
    ],
    mustWriteEquations: '$2\\pi r B = \\mu_0 I_{\\text{内}}$；$b<r<c$ 时 $B = \\dfrac{\\mu_0 I}{2\\pi r}\\cdot\\dfrac{c^2-r^2}{c^2-b^2}$；$r>c$ 时 $B=0$',
    deductionTraps: '外管截面积是 $\\pi(c^2 - b^2)$ 不是 $\\pi c^2$！必须写清电流方向相反，因此 $r>c$ 净电流抵消为 $0$。',
  },
  {
    id: 'tpl-22-biotsavart-mix',
    chapterId: 'ch13',
    examSlot: '第 22 题常驻 · 10 分',
    title: '模板 4：半无限长直导线 + 圆弧弯折载流导线求圆心 $\\vec{B}$',
    prototype: '2024 B 卷第 22 题 / 24A 选 5：直导线 $AB, CD$ 与半径 $R$、张角 $\\theta$ 的圆弧 $BC$ 串联通电流 $I$',
    steps: [
      '**Step 1 拆分基本段**：按几何拆成若干直线段 + 圆弧段，写明「由磁场叠加原理 $\\vec{B}_O = \\vec{B}_1 + \\vec{B}_2 + \\vec{B}_3$」。',
      '**Step 2 识别零贡献段**：若某直导线延长线通过 $O$ 点，直接写出 $\\mathrm{d}\\vec{l}\\times\\hat{r} = 0 \\Rightarrow B = 0$（送采分点！）。',
      '**Step 3 代入标准子公式**：半无限长垂线距 $d$ 用 $\\dfrac{\\mu_0 I}{4\\pi d}$；有限直导线用 $\\dfrac{\\mu_0 I}{4\\pi d}(\\cos\\theta_1 - \\cos\\theta_2)$；圆弧用 $\\dfrac{\\mu_0 I\\theta}{4\\pi R}$。',
      '**Step 4 右手定则标出各段方向（$\\otimes$ 入纸 / $\\odot$ 出纸）**：同向相加、反向相减，最后必须明确写出合磁场的大小与方向！',
    ],
    mustWriteEquations: '$B_{\\text{半无限}} = \\dfrac{\\mu_0 I}{4\\pi d}$；$B_{\\text{圆弧}} = \\dfrac{\\mu_0 I\\theta}{4\\pi R}$',
    deductionTraps: '$\\theta$ 必须用弧度（半圆 $\\pi$、$1/4$ 圆 $\\pi/2$）！不标明最终方向（垂直纸面向里/向外）常扣 1–2 分！',
  },
  {
    id: 'tpl-23-induced-cylinder',
    chapterId: 'ch14',
    examSlot: '第 23 题常驻 · 10 分',
    title: '模板 5：圆柱形均匀变化磁场 $\\mathrm{d}B/\\mathrm{d}t$ 求涡旋电场与斜棒感应电动势',
    prototype: '2024 A 卷第 23 题：半径 $R$ 圆柱内均匀磁场以 $\\mathrm{d}B/\\mathrm{d}t$ 均匀增大，求内外 $E_i(r)$ 及棒 $ab$ 的感应电动势',
    steps: [
      '**Step 1 写对称性**：由轴对称性，感生电场线为以轴为圆心的同心圆，各点大小相等。',
      '**Step 2 分区套法拉第环路式**：$r \\le R$ 时 $2\\pi r E_i = \\pi r^2 \\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right| \\Rightarrow E_i = \\dfrac{r}{2}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$；$r > R$ 时磁通面积封顶为 $\\pi R^2 \\Rightarrow E_i = \\dfrac{R^2}{2r}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$。',
      '**Step 3 用楞次定律判方向**：若 $B$ 垂直纸面向里且增大，感生磁场应向外 $\\Rightarrow \\vec{E}_i$ 为逆时针切向。',
      '**Step 4 求直棒 $ab$ 电动势（三角形面积法）**：作辅助半径 $Oa, Ob$，径向 $\\vec{E}_i \\perp \\mathrm{d}\\vec{l}$ 积分为 $0$，直接写出 $|\\varepsilon_{ab}| = S_{\\triangle Oab}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$，再依 $\\vec{E}_i$ 方向指出哪端电势高！',
    ],
    mustWriteEquations: '$E_{i,\\text{内}} = \\dfrac{r}{2}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$；$E_{i,\\text{外}} = \\dfrac{R^2}{2r}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$；$|\\varepsilon_{ab}| = S_{\\triangle Oab}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$',
    deductionTraps: '棒 $ab$ 在磁区外时，面积只取三角形与半径 $R$ 磁区的**交集面积**（切勿把磁区外无磁场部分算进去）！',
  },
  {
    id: 'tpl-23-rect-frame-induction',
    chapterId: 'ch14',
    examSlot: '第 23 题常驻 · 10 分',
    title: '模板 6：长直导线与共面矩形线框（求磁通 $\\Phi$、互感 $M$、平动/变流感应电动势）',
    prototype: '2024 B 卷第 23 题：长直导线通电流 $I(t)$，旁有高 $b$、宽 $a$、左边相距 $d$ 的矩形线框（或线框以速度 $v$ 远离）',
    steps: [
      '**Step 1 写长直导线磁场**：在距导线 $x$ 处 $B(x) = \\dfrac{\\mu_0 I}{2\\pi x}$（垂直框面）。',
      '**Step 2 取平行窄条面元积分求 $\\Phi_m$**：取宽 $\\mathrm{d}x$、高 $b$ 窄条，$\\mathrm{d}\\Phi = B(x) b\\,\\mathrm{d}x$，积 $\\Phi = \\int_d^{d+a} \\dfrac{\\mu_0 I b}{2\\pi x}\\,\\mathrm{d}x = \\dfrac{\\mu_0 I b}{2\\pi}\\ln\\dfrac{d+a}{d}$。',
      '**Step 3 求互感或电动势**：(a) 互感直接消去 $I$：$M = \\dfrac{\\Phi}{I} = \\dfrac{\\mu_0 b}{2\\pi}\\ln\\dfrac{d+a}{d}$；(b) 变流用 $\\varepsilon = -M\\dfrac{\\mathrm{d}I}{\\mathrm{d}t}$；(c) 线框平动远离（$d = d_0 + vt$）用 $\\varepsilon = -\\dfrac{\\mathrm{d}\\Phi}{\\mathrm{d}t} = \\dfrac{\\mu_0 I b v}{2\\pi}\\left(\\dfrac{1}{d} - \\dfrac{1}{d+a}\\right)$（也可用左右两条边动生电动势之差验证！）。',
      '**Step 4 楞次定律标电流绕向**：磁通减小 $\\Rightarrow$ 感应磁场与原磁场同向 $\\Rightarrow$ 顺/逆时针。',
    ],
    mustWriteEquations: '$\\Phi = \\dfrac{\\mu_0 I b}{2\\pi}\\ln\\dfrac{d+a}{d}$；平动法验证：$\\varepsilon = (B_{\\text{左}} - B_{\\text{右}})bv = \\dfrac{\\mu_0 I b v}{2\\pi}\\left(\\dfrac{1}{d}-\\dfrac{1}{d+a}\\right)$',
    deductionTraps: '平动求导时 $\\dfrac{\\mathrm{d}}{\\mathrm{d}t}\\ln\\dfrac{d+a}{d} = \\left(\\dfrac{1}{d+a}-\\dfrac{1}{d}\\right)v$，注意负号与上下两横边不切割磁感线！',
  },
  {
    id: 'tpl-23-motional-rod',
    chapterId: 'ch14',
    examSlot: '高频压轴 · 10 分',
    title: '模板 7：非均匀磁场中导体棒平动/转动动生电动势积分法',
    prototype: 'PPT 经典例题：长 $L$ 导体棒在长直导线磁场 $B(x)=\\dfrac{\\mu_0 I}{2\\pi x}$ 中以速度 $v$ 平动，或均匀磁场中转动',
    steps: [
      '**Step 1 建坐标取微元 $\\mathrm{d}\\vec{l}$**：沿棒建立坐标 $x$，标出 $\\vec{v}$、$\\vec{B}$、$\\mathrm{d}\\vec{l}$ 三者方向。',
      '**Step 2 写微元电动势 $\\mathrm{d}\\varepsilon = (\\vec{v}\\times\\vec{B})\\cdot\\mathrm{d}\\vec{l}$**：判断 $\\vec{v}\\times\\vec{B}$ 方向（即高电势端方向）。',
      '**Step 3 代入 $B(x)$ 或 $v(x)=\\omega x$ 定积分**：按棒两端坐标积分求总 $\\varepsilon$。',
      '**Step 4 给出高低电势结论**：明确写出「$a$ 端电势高于 $b$ 端，$U_a - U_b = \\dots$」。',
    ],
    mustWriteEquations: '$\\varepsilon = \\int_a^b (\\vec{v}\\times\\vec{B})\\cdot\\mathrm{d}\\vec{l}$；非均匀场平动 $\\varepsilon = \\int_d^{d+L} \\dfrac{\\mu_0 I v}{2\\pi x}\\,\\mathrm{d}x = \\dfrac{\\mu_0 I v}{2\\pi}\\ln\\dfrac{d+L}{d}$',
    deductionTraps: '切记在电源（切割棒）内部，非静电力把正电荷从**低电势推向高电势**，所以 $\\vec{v}\\times\\vec{B}$ 指向**高电势正极**！',
  },
];

export const CRAM_ESSAYS: CramEssayItem[] = [
  {
    id: 'ess-ch15-postulates',
    chapterId: 'ch15',
    examSlot: '24A/B 第 24 题原题 · 5 分必背',
    question: '表述狭义相对论的两条基本假设，以及在不同惯性系中对空间（与时间）测量结果的影响。',
    keyPoints: [
      {
        lead: '1. 狭义相对性原理',
        body: '物理定律在一切惯性参考系中都具有相同的数学形式（所有惯性系平权，不存在绝对静止的优越惯性系）。',
      },
      {
        lead: '2. 光速不变原理',
        body: '在一切惯性参考系中，真空中的光速 $c$ 都是一个常量，与光源和观察者的相对运动无关。',
      },
      {
        lead: '3. 对空间测量的影响（长度收缩）',
        body: '空间长度测量具有相对性：物体相对观察者沿自身长度方向以速度 $v$ 运动时，测得的长度 $l = l_0\\sqrt{1-v^2/c^2} < l_0$（动尺变短）；其中静止系测得的固有长度 $l_0$ 最长，垂直于运动方向的长度不变。',
      },
      {
        lead: '4. 对时间测量的影响（补充防变问）',
        body: '同时性具有相对性；运动的时钟变慢（时间延缓 $\\Delta t = \\gamma\\Delta\\tau > \\Delta\\tau$），同地测得的固有时间 $\\Delta\\tau$ 最短。',
      },
    ],
    mnemonic: '两条假设「相对性 + 光速不变」＋ 空间结论「沿运动方向动尺收缩 $l = l_0/\\gamma$，固有长度最长，垂直方向不变」。',
  },
  {
    id: 'ess-ch16-photoelectric',
    chapterId: 'ch16',
    examSlot: '24A/B 第 25 题原题 · 5 分必背',
    question: '陈述什么是光电效应，以及爱因斯坦对光电效应的量子解释。',
    keyPoints: [
      {
        lead: '1. 光电效应定义',
        body: '当适当频率的光（电磁波）照射到金属表面时，金属中的电子吸收光能而从表面逸出的现象称为光电效应，逸出的电子称为光电子。',
      },
      {
        lead: '2. 爱因斯坦光量子假设',
        body: '电磁辐射由一份份不可分割的能量子（光子）组成，每个光子能量为 $\\varepsilon = h\\nu$；金属中一个电子只能**一次性全部吸收**一个光子的能量。',
      },
      {
        lead: '3. 爱因斯坦光电效应方程',
        body: '$h\\nu = \\dfrac{1}{2}m_e v_m^2 + A = eU_a + A$，其中 $A$ 为金属逸出功，$eU_a$ 为光电子最大初动能。',
      },
      {
        lead: '4. 圆满解释四条实验规律',
        body: '① **红限频率**：仅当 $h\\nu > A$（$\\nu > \\nu_0 = A/h$）电子才能逸出；② **遏止电压线性律**：$eU_a = h\\nu - A$ 仅与频率 $\\nu$ 有关而与光强无关；③ **瞬时性**：单光子一次碰撞即刻释放，无需能量积累；④ **饱和光电流**：光强越大单位时间光子数越多，故饱和光电流与光强成正比。',
      },
    ],
    mnemonic: '「定义 + 光子 $\\varepsilon=h\\nu$ 一次全吸收 + 写方程 $h\\nu=eU_a+A$ + 红限/遏止电压/瞬时/饱和电流四点全收！」',
  },
  {
    id: 'ess-ch16-compton',
    chapterId: 'ch16',
    examSlot: '高频备选 5 分简答',
    question: '简述康普顿效应的实验现象及其量子力学解释（为何散射光中出现波长变长的成分？）。',
    keyPoints: [
      {
        lead: '1. 实验现象',
        body: '单色 X 射线经石墨等轻元素散射后，散射光中除了原波长 $\\lambda_0$ 外，还出现波长变长的新成分 $\\lambda > \\lambda_0$，且波长增量 $\\Delta\\lambda = \\lambda_C(1-\\cos\\varphi)$ 仅随散射角 $\\varphi$ 增大而增大，与散射物质无关。',
      },
      {
        lead: '2. 光子与自由电子弹性碰撞',
        body: '把 X 射线看作具有能量 $E=h\\nu$ 和动量 $p=h/\\lambda$ 的光子流，与原子外层弱束缚（近似自由）电子发生弹性碰撞，遵循相对论能量守恒与动量守恒。',
      },
      {
        lead: '3. 波长变长与不变的双来源',
        body: '碰撞中光子将部分能量传递给反冲电子，自身能量 $h\\nu\' < h\\nu$，故频率降低、**波长变长**；而与紧束缚内层电子（近似与整个原子）碰撞时原子质量极大几乎不带走能量，故出现**原波长 $\\lambda_0$** 成分。',
      },
    ],
    mnemonic: '「外层自由电子弹性碰（能动量双守恒→失能波长变长）+ 内层紧束缚整原子碰（原波长不变）」。',
  },
  {
    id: 'ess-ch16-bohr',
    chapterId: 'ch16',
    examSlot: '高频备选 5 分简答',
    question: '写出玻尔氢原子理论的三条基本假设，并简述其成功与局限。',
    keyPoints: [
      {
        lead: '1. 定态假设',
        body: '原子中的电子只能在若干分立的特定轨道上运动，此时原子处于稳定状态（定态），虽有加速度却**不向外辐射电磁波**，能量取分立值 $E_n$。',
      },
      {
        lead: '2. 频率条件（跃迁假设）',
        body: '只有当电子从一个定态 $E_n$ 跃迁到另一个定态 $E_k$ 时，才发射或吸收一个频率为 $\\nu = \\dfrac{|E_n - E_k|}{h}$ 的光子。',
      },
      {
        lead: '3. 角动量量子化条件',
        body: '电子轨道角动量只能取约化普朗克常量 $\\hbar$ 的整数倍：$L = mvr = n\\dfrac{h}{2\\pi} = n\\hbar$（$n=1,2,3,\\dots$）。',
      },
      {
        lead: '4. 局限性',
        body: '仅成功解释氢及类氢单电子离子光谱，无法解释多电子原子光谱、谱线强度与精细结构，本质是半经典过渡理论（保留了经典轨道概念）。',
      },
    ],
    mnemonic: '「定态不辐射 + 跃迁发/吸 $h\\nu=|\\Delta E|$ + 角动量 $L=n\\hbar$」。',
  },
  {
    id: 'ess-ch16-wavefn',
    chapterId: 'ch16',
    examSlot: '高频备选 5 分简答',
    question: '简述波函数 $\\Psi(\\vec{r},t)$ 的玻恩统计诠释及其必须满足的三个标准条件与归一化条件。',
    keyPoints: [
      {
        lead: '1. 统计诠释（概率波）',
        body: '波函数本身无直接可测物理意义，但其模的平方 $|\\Psi(\\vec{r}, t)|^2$ 代表 $t$ 时刻粒子在空间 $\\vec{r}$ 处单位体积内出现的**概率密度**，$|\\Psi(\\vec{r},t)|^2\\mathrm{d}V$ 为在体积元 $\\mathrm{d}V$ 内找到粒子的概率。',
      },
      {
        lead: '2. 归一化条件',
        body: '粒子必然出现在全空间某处，故满足 $\\displaystyle\\iiint_{\\infty} |\\Psi(\\vec{r}, t)|^2\\,\\mathrm{d}V = 1$。',
      },
      {
        lead: '3. 三个标准条件',
        body: '为保证概率密度的物理合理性，波函数必须在全空间满足：**单值**（每点概率唯一）、**有限**（概率不能发散）、**连续**（空间分布平滑无突变）。',
      },
    ],
    mnemonic: '「$|\\Psi|^2$ 是概率密度 + 全空间积分为 1 + 单值、有限、连续三标准」。',
  },
  {
    id: 'ess-ch16-uncertainty',
    chapterId: 'ch16',
    examSlot: '高频备选 5 分简答',
    question: '写出海森堡不确定关系式并解释其物理本质。',
    keyPoints: [
      {
        lead: '1. 关系式',
        body: '位置-动量不确定关系：$\\Delta x\\cdot\\Delta p_x \\ge \\dfrac{\\hbar}{2}$；能量-时间不确定关系：$\\Delta E\\cdot\\Delta t \\ge \\dfrac{\\hbar}{2}$。',
      },
      {
        lead: '2. 物理本质',
        body: '它**不是**测量仪器精度不够造成的误差，而是微观粒子具有**波粒二象性**的内在固有属性——微观粒子不可能同时具有完全确定的位置和动量，因此经典物理中“确定的轨道”概念在微观世界不再适用。',
      },
      {
        lead: '3. 定量直观',
        body: '位置限制越精确（$\\Delta x$ 越小，波包越窄），动量分布就越弥散（$\\Delta p_x$ 越大），反之亦然。',
      },
    ],
    mnemonic: '「不是仪器误差！是波粒二象性固有属性，否定经典轨道概念」。',
  },
  {
    id: 'ess-ch16-commutator-degeneracy',
    chapterId: 'ch16',
    examSlot: '2026雨课堂重点 · 简答/概念必背',
    question: '写出坐标与动量、角动量算符的基本对易关系及其物理意义，并说明什么是能级简并与简并度（给出氢原子第 $n$ 能级的简并度）。',
    keyPoints: [
      {
        lead: '1. 对易子定义与基本对易关系',
        body: '两个算符的对易子定义为 $[\\hat{A},\\hat{B}]=\\hat{A}\\hat{B}-\\hat{B}\\hat{A}$。坐标与动量满足 $[\\hat{x},\\hat{p}_x]=\\mathrm{i}\\hbar$（同方向不对易），$[\\hat{x},\\hat{p}_y]=0$、$[\\hat{p}_x,\\hat{p}_y]=0$（不同方向对易）；角动量满足 $[\\hat{L}_x,\\hat{L}_y]=\\mathrm{i}\\hbar\\hat{L}_z$（轮换成立），而 $[\\hat{L}^2,\\hat{L}_z]=0$。',
      },
      {
        lead: '2. 对易关系的物理意义',
        body: '若两个力学量算符对易（$[\\hat{A},\\hat{B}]=0$），则它们存在共同本征函数，对应力学量可**同时具有确定值**（如氢原子中 $E, L^2, L_z$）；若不对易（$\\neq 0$），则不能同时精确测定（如 $x$ 与 $p_x$，或 $L_x$ 与 $L_y$）。',
      },
      {
        lead: '3. 能级简并与简并度',
        body: '若对应于同一个能量本征值 $E_n$ 存在多个线性无关的不同量子态（不同波函数），这种现象称为**能级简并**；该能级所包含的不同量子态总数称为**简并度**。',
      },
      {
        lead: '4. 氢原子第 $n$ 能级简并度推导',
        body: '氢原子能量 $E_n$ 仅取决于主量子数 $n$，与 $l, m_l$ 无关。对给定 $n$，$l=0,1,\\dots,n-1$，每个 $l$ 有 $2l+1$ 个 $m_l$ 取值，故不计电子自旋时简并度为 $g_n=\\sum_{l=0}^{n-1}(2l+1)=n^2$；计入自旋（$m_s=\\pm\\frac{1}{2}$）后总简并度为 $2n^2$。',
      },
    ],
    mnemonic: '「对易 $=0$ 有共同本征态可同测，不对易不可同测；多态同能叫简并，氢原子无自旋 $n^2$、含自旋 $2n^2$」。',
  },
  {
    id: 'ess-ch14-maxwell',
    chapterId: 'ch14',
    examSlot: '高频备选 5 分简答',
    question: '简述位移电流概念的提出意义及麦克斯韦电磁场理论的两大核心思想。',
    keyPoints: [
      {
        lead: '1. 位移电流定义',
        body: '变化的电场等效于一种电流，称为位移电流：$I_d = \\dfrac{\\mathrm{d}\\Phi_D}{\\mathrm{d}t}$，位移电流密度 $\\vec{j}_d = \\dfrac{\\partial\\vec{D}}{\\partial t}$。',
      },
      {
        lead: '2. 与传导电流的异同',
        body: '相同点：都能激发磁场；不同点：位移电流不是自由电荷的定向移动，可存在于真空/电介质中，且**不产生焦耳热**。全电流 $I_c + I_d$ 永远连续闭合。',
      },
      {
        lead: '3. 麦克斯韦两大核心支柱',
        body: '① 变化的磁场在其周围空间激发感生涡旋电场；② 变化的电场（位移电流）在其周围空间激发涡旋磁场。二者交替激发以光速 $c=1/\\sqrt{\\varepsilon_0\\mu_0}$ 向外传播形成电磁波（光本质上是电磁波）。',
      },
    ],
    mnemonic: '「变磁生电 + 变电生磁 = 全电流闭合 + 预言电磁波（光即电磁波）」。',
  },
  {
    id: 'ess-ch17-laser',
    chapterId: 'ch17',
    examSlot: '高频备选 5 分简答',
    question: '简述激光产生的三个必要条件以及激光的四大主要特性。',
    keyPoints: [
      {
        lead: '1. 产生激光的三要素（三条件）',
        body: '① **工作物质**（具有亚稳态能级，以产生受激辐射）；② **泵浦源（激励能源）**（实现高能级粒子数大于低能级的**粒子数反转**）；③ **光学谐振腔**（提供正反馈放大并选频、限定光束方向）。',
      },
      {
        lead: '2. 激光的四大特性',
        body: '① **方向性极好**（发散角极小）；② **单色性极好**（谱线极窄）；③ **相干性极好**（激光全息照相的核心依据）；④ **高亮度（高能量密度）**。',
      },
    ],
    mnemonic: '三条件「工作物质(亚稳态) + 泵浦源(粒子数反转) + 光学谐振腔」；四特性「方向、单色、相干(全息)、高亮」。',
  },
];

export const CRAM_TRIGGERS: CramTriggerItem[] = [
  {
    id: 'trg-01',
    chapterId: 'ch11',
    cue: '看到「总电量 $Q$ 分成两份求库仑力最大」',
    action: '直接等分，无需列导数',
    formula: '$q = Q/2$',
    watchOut: '无论距离 $r$ 是多少，最大条件永远是 $1:1$ 等分',
  },
  {
    id: 'trg-02',
    chapterId: 'ch11',
    cue: '看到「正方形距中心 $a/2$ 点电荷求电通量」或「正方体顶点电荷」',
    action: '补全对称立方体高斯面，除以面数',
    formula: '中心单面 $\\dfrac{q}{6\\varepsilon_0}$；顶点整立方体 $\\dfrac{q}{8\\varepsilon_0}$、远面 $\\dfrac{q}{24\\varepsilon_0}$',
    watchOut: '电荷恰好在面内时，该面通量为 $0$',
  },
  {
    id: 'trg-03',
    chapterId: 'ch11',
    cue: '看到「带缺口的均匀带电圆环 / 球壳求中心场强」',
    action: '补全法：完整环心为 $0$，等效在缺口处放等量异号点电荷',
    formula: '$E = \\dfrac{\\lambda d}{4\\pi\\varepsilon_0 R^2} = \\dfrac{qd}{8\\pi^2\\varepsilon_0 R^3}$',
    watchOut: '正电荷圆环场强指向缺口，负电荷背离缺口',
  },
  {
    id: 'trg-04',
    chapterId: 'ch11',
    cue: '看到「两同心均匀带电球面求电势差 $U_1 - U_2$」',
    action: '直接忽略外球面电荷 $Q$，只算内球面 $q$ 产生的电势差',
    formula: '$U_1 - U_2 = \\dfrac{q}{4\\pi\\varepsilon_0}\\left(\\dfrac{1}{r}-\\dfrac{1}{R}\\right)$',
    watchOut: '问单个球面电势 $U_1$ 时不能忽略外球面 $Q$！',
  },
  {
    id: 'trg-05',
    chapterId: 'ch11',
    cue: '看到「已知电势函数 $U(x,y,z)$ 求场强」',
    action: '直接对各坐标求负偏导（电势梯度）',
    formula: '$E_x = -\\dfrac{\\partial U}{\\partial x}$，$E_y = -\\dfrac{\\partial U}{\\partial y}$，$E_z = -\\dfrac{\\partial U}{\\partial z}$',
    watchOut: '千万别漏掉前面的负号！',
  },
  {
    id: 'trg-06',
    chapterId: 'ch12',
    cue: '看到「导体接地」',
    action: '立刻写该导体电势 $U = 0$（球旁放电荷用球心电势为 $0$）',
    formula: '球心 $U_O = 0 \\Rightarrow q\' = -\\dfrac{R}{d}q$；平行板接地 $\\Rightarrow \\sigma_{\\text{外}} = 0$',
    watchOut: '接地 ≠ 电荷为 $0$！而是大地可自由供/吸电荷令 $U=0$',
  },
  {
    id: 'trg-07',
    chapterId: 'ch12',
    cue: '看到「导体球外套均匀电介质球壳求 $E, U$」',
    action: '三步法：自由电荷求 $D$ → 除 $\\varepsilon_0\\varepsilon_r$ 得 $E$ → 分段积分得 $U$',
    formula: '$D = \\dfrac{Q}{4\\pi r^2}$，$E = \\dfrac{D}{\\varepsilon_0\\varepsilon_r}$',
    watchOut: '介质内部与真空外部必须分两段积分求电势',
  },
  {
    id: 'trg-08',
    chapterId: 'ch12',
    cue: '看到「电容器始终接电源」vs「充电后断开电源」',
    action: '接电锁死 $U$，用 $W=\\frac{1}{2}CU^2$；断电锁死 $Q$，用 $W=\\frac{Q^2}{2C}$',
    formula: '$C = \\dfrac{\\varepsilon_0\\varepsilon_r S}{d}$',
    watchOut: '两板串联断电插介质，另一未插介质电容的 $Q, U, E$ 全不变',
  },
  {
    id: 'trg-09',
    chapterId: 'ch13',
    cue: '看到「直导线 + 半圆/圆弧组合求圆心 $B$」',
    action: '毕-萨分段叠加：先划掉延长线过圆心的段（$B=0$），再叠加其余段',
    formula: '$B_{\\text{半无限}} = \\dfrac{\\mu_0 I}{4\\pi d}$，$B_{\\text{圆弧}} = \\dfrac{\\mu_0 I\\theta}{4\\pi R}$',
    watchOut: '逐段右手定则查 $\\otimes/\\odot$，同向加反向减',
  },
  {
    id: 'trg-10',
    chapterId: 'ch13',
    cue: '看到「无限长同轴电缆 / 圆柱 / 空心柱 / 螺绕环」',
    action: '直接用安培环路定理分区求 $I_{\\text{内}}$',
    formula: '$2\\pi r B = \\mu_0 I_{\\text{内}}$',
    watchOut: '实心柱内 $I_{\\text{内}}\\propto r^2$，空心管内按 $(r^2-b^2)/(c^2-b^2)$ 占面积比',
  },
  {
    id: 'trg-11',
    chapterId: 'ch13',
    cue: '看到「动量 $p$ 的带电粒子穿过宽 $D$ 磁场求偏转角」',
    action: '几何画圆弧：偏转角 = 圆心角，正弦等于 $D/R$',
    formula: '$\\sin\\theta = \\dfrac{D}{R} = \\dfrac{qBD}{p}$',
    watchOut: '粒子在均匀磁场速率不变，只偏转方向',
  },
  {
    id: 'trg-12',
    chapterId: 'ch13',
    cue: '看到「弯曲载流导线在均匀磁场中求安培力」',
    action: '起点连终点画直线段（弦长等效法）',
    formula: '$\\vec{F} = I\\vec{L}_{\\text{始}\\to\\text{终}} \\times \\vec{B}$',
    watchOut: '非均匀磁场不可用弦长等效！',
  },
  {
    id: 'trg-13',
    chapterId: 'ch13',
    cue: '看到「单匝圆线圈改弯成 $N$ 匝小圆线圈」',
    action: '周长守恒 $R\'=R/N$，磁场翻 $N^2$ 倍，磁矩缩为 $1/N$',
    formula: '$B\' = N^2 B_0$，$p_m\' = p_{m0}/N$',
    watchOut: '两个倍率一正一反，极易混淆',
  },
  {
    id: 'trg-14',
    chapterId: 'ch14',
    cue: '看到「导体棒绕非端点转动」或「金属半圆绕端点转动」',
    action: '绕非端点用两段平方差；金属半圆直接等效为首尾弦长直棒',
    formula: '$|\\varepsilon| = \\dfrac{1}{2}B\\omega |L_2^2 - L_1^2|$；半圆 $\\dfrac{1}{2}B\\omega d^2$',
    watchOut: '半圆给的是直径 $d$ 还是半径 $R$？若给半径 $R$ 则弦长 $2R \\Rightarrow 2B\\omega R^2$',
  },
  {
    id: 'trg-15',
    chapterId: 'ch14',
    cue: '看到「直导线穿过矩形线圈求互感 $M$」',
    action: '左右对称 $[0, d_1]$ 磁通方向相反先抵消，只积剩余 $[d_1, d_2]$',
    formula: '$M = \\dfrac{\\mu_0 a}{2\\pi}\\ln\\dfrac{d_2}{d_1}$',
    watchOut: '若直导线恰好过矩形中轴线（$d_1=d_2$），总磁通与互感均为 $0$！',
  },
  {
    id: 'trg-16',
    chapterId: 'ch14',
    cue: '看到「圆柱形均匀变化磁场中斜放一根直棒 $ab$」',
    action: '连圆心 $O$ 凑三角形 $Oab$，面积直接乘 $|\\mathrm{d}B/\\mathrm{d}t|$',
    formula: '$|\\varepsilon_{ab}| = S_{\\triangle Oab}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$',
    watchOut: '若棒长过圆心，$S_{\\triangle}=0 \\Rightarrow \\varepsilon=0$',
  },
  {
    id: 'trg-17',
    chapterId: 'ch14',
    cue: '看到「求闭合回路通过的总感应电量 $q$」',
    action: '跳过求电动势瞬时值，直接用初末磁通变化量除以总电阻',
    formula: '$\\Delta q = \\dfrac{N|\\Phi_2 - \\Phi_1|}{R}$',
    watchOut: '线圈翻转 $180^\\circ$ 时 $\\Delta\\Phi = 2BS$，不是 $BS$！',
  },
  {
    id: 'trg-18',
    chapterId: 'ch15',
    cue: '看到「把距离 $5$ 光年缩短为 $3$ 光年」或「加速到 $0.8c$ 做功」',
    action: '3-4-5 勾股秒算 $\\gamma$，用相对论动能增量算功',
    formula: '$1/\\gamma = 3/5 \\Rightarrow v=0.8c$；$W = (\\gamma-1)m_0c^2 = \\dfrac{2}{3}m_0c^2$',
    watchOut: '先看清测量者属于哪个惯性系，避免误用变换',
  },
  {
    id: 'trg-19',
    chapterId: 'ch16',
    cue: '看到「基态氢原子发射赖曼系最长波 / 巴耳末系最短波」',
    action: '画能级图：最短波=最高能级跃迁（$\\infty\\to k$），最长波=相邻跃迁（$k+1\\to k$）',
    formula: '赖曼最长 $2\\to 1$ 需 $10.2\\,\\mathrm{eV}$；巴耳末最长 $3\\to 2$ 需 $1.89\\,\\mathrm{eV}$',
    watchOut: '基态要发射赖曼系最长波，必须先从 $n=1$ 激发到 $n=2$（给 $10.2\\,\\mathrm{eV}$）！',
  },
  {
    id: 'trg-20',
    chapterId: 'ch16',
    cue: '看到「给电势差 $U$ 求电子德布罗意波长」',
    action: '先看 $eU$ 是否远小于 $0.511\\,\\mathrm{MeV}$：非相对论直接套 $1.226/\\sqrt{U}\\,\\mathrm{nm}$',
    formula: '非相对论 $\\lambda = \\dfrac{h}{\\sqrt{2m_0 e U}}$；相对论 $p = \\dfrac{\\sqrt{eU(eU+2m_0c^2)}}{c}$',
    watchOut: '24A 填 18 写符号式时直接填 $\\dfrac{h}{\\sqrt{2m_0 e U_{12}}}$（或相对论式，看题干是否提示高速）',
  },
  {
    id: 'trg-21',
    chapterId: 'ch16',
    cue: '看到「比较两个波包图像的位置/动量不确定度」',
    action: '波包越集中（窄）$\\Rightarrow \\Delta x$ 小（位置更确定），$\\Delta p$ 大（动量更不确定）',
    formula: '$\\Delta x\\cdot\\Delta p_x \\ge \\dfrac{\\hbar}{2}$',
    watchOut: '24A 填 20 原题！谁的波形宽谁动量更确定、位置越不确定',
  },
  {
    id: 'trg-22',
    chapterId: 'ch16',
    cue: '看到「判断四个量子数 $(n, l, m_l, m_s)$ 是否合法」',
    action: '四步秒排：① 查壳层 $K/L/M/N \\to n$；② 查 $0\\le l \\le n-1$；③ 查 $|m_l|\\le l$；④ 查 $m_s=\\pm 1/2$',
    formula: '$L$ 壳层 $n=2 \\Rightarrow l\\in\\{0,1\\}$',
    watchOut: '最常设的坑是 $l = n$（错！）或 $|m_l| > l$（错！）或 $m_s = 0$（错！）',
  },
  {
    id: 'trg-24',
    chapterId: 'ch16',
    cue: '看到「算符对易 $[\\hat{A},\\hat{B}]$」或「哪组力学量可同时确定」',
    action: '同方向 $(x,p_x)$ 与角动量不同分量 $(L_x,L_y)$ 不对易；异向 $(x,p_y)$、$(L^2,L_z)$、$(H,L^2,L_z)$ 对易为 $0$',
    formula: '$[\\hat{x},\\hat{p}_x]=\\mathrm{i}\\hbar$；$[\\hat{L}_x,\\hat{L}_y]=\\mathrm{i}\\hbar\\hat{L}_z$；$[\\hat{L}^2,\\hat{L}_z]=0$',
    watchOut: '注意次序：$[\\hat{p}_x,\\hat{x}]=-\\mathrm{i}\\hbar$；动能算符是 $-\\dfrac{\\hbar^2}{2m}\\nabla^2$（带负号！）',
  },
  {
    id: 'trg-25',
    chapterId: 'ch16',
    cue: '看到「氢原子主量子数 $n$ 的能级简并度 / 不同量子态个数」',
    action: '先看题目是否计入电子自旋：不计自旋直接写 $n^2$，计入自旋写 $2n^2$',
    formula: '无自旋 $g_n = \\sum_{l=0}^{n-1}(2l+1) = n^2$；含自旋 $2n^2$',
    watchOut: '若题干只给角量子数 $l$（不计自旋），对应状态数为 $2l+1$（含自旋为 $2(2l+1)$）',
  },
  {
    id: 'trg-26',
    chapterId: 'ch16',
    cue: '看到「一维谐振子能级 / 零点能」或「方势垒隧道透射系数 $T$」',
    action: '谐振子套 $E_n=(n+\\frac{1}{2})\\hbar\\omega$（等距 $\\hbar\\omega$）；势垒套指数衰减式判断增减',
    formula: '$\\Delta E_{\\text{谐振子}} = \\hbar\\omega$；$T\\sim \\mathrm{e}^{-\\frac{2a}{\\hbar}\\sqrt{2m(U_0-E)}}$',
    watchOut: '谐振子基态是 $n=0$（$E_0=\\frac{1}{2}\\hbar\\omega$），别错代成 $n=1$！',
  },
  {
    id: 'trg-23',
    chapterId: 'ch17',
    cue: '看到「激光全息照相利用了什么特性」或「半导体 vs 绝缘体能带特点」',
    action: '直接条件反射秒选！',
    formula: '全息 $\\to$ **相干性好**；半导体 vs 绝缘体 $\\to$ **禁带宽度较窄**',
    watchOut: '激光测距/切割看方向性与高亮度，全息照相（干涉记录相位）看相干性！',
  },
];

export const CRAM_TRAPS: CramTrapItem[] = [
  {
    id: 'trp-01',
    chapterId: 'ch11',
    title: '高斯面内电荷为 $0$ ≠ 面上处处场强为 $0$',
    wrongWay: '看见 $\\sum q_{\\text{内}} = 0$ 就断定高斯面上 $\\vec{E} = 0$。',
    rightWay: '只能断定总电通量 $\\Phi_e = 0$（进出电场线条数相等），面上 $\\vec{E}$ 仍可由面外电荷激发而不为 $0$！',
    why: '反例：均匀外场中放一个空盒，总通量为 $0$ 但盒面处处 $E \\neq 0$。',
  },
  {
    id: 'trp-02',
    chapterId: 'ch11',
    title: '某点 $E = 0$ ≠ $U = 0$，反之亦然',
    wrongWay: '以为场强为零的地方电势必为零（或电势为零处场强必为零）。',
    rightWay: '带电圆环圆心 $E=0, U\\neq 0$；等量异号电荷中垂面处处 $U=0$，但 $E\\neq 0$！',
    why: '场强是电势的**空间变化率**（负梯度），与电势本身数值无必然等价关系。',
  },
  {
    id: 'trp-03',
    chapterId: 'ch12',
    title: '导体表面外侧 $E = \\sigma/\\varepsilon_0$ vs 无限大带电薄平面 $E = \\sigma/(2\\varepsilon_0)$',
    wrongWay: '求金属导体紧邻表面外侧场强时误除 $2$ 写成 $\\sigma/(2\\varepsilon_0)$。',
    rightWay: '无限大薄带电面两侧出电场线（各分一半 $\\sigma/2\\varepsilon_0$）；导体内部 $E=0$，电场线全部射向单侧，故外侧为 $\\sigma/\\varepsilon_0$！',
    why: '24A/B 与雨课堂常混考这两类模型，写公式前先看是「带电薄片」还是「静电平衡导体」。',
  },
  {
    id: 'trp-04',
    chapterId: 'ch12',
    title: '导体内场强为 $0$ ≠ 电势为 $0$',
    wrongWay: '以为“把正电荷移近不带电导体，导体内场强为 $0$ 且电势也为 $0$”。',
    rightWay: '24A 填 12 原题！移近正电荷后导体内 $E=0$，但整体处于正电荷正电势区，故导体电势 **$> 0$**（移近负电荷则电势 **$< 0$**）！',
    why: '静电平衡只要求导体是等势体（内部处处电势相等），除非接地否则电势不等于 $0$！',
  },
  {
    id: 'trp-05',
    chapterId: 'ch13',
    title: '有限长直导线不能用安培环路定理！',
    wrongWay: '对一段长 $L$ 的有限长载流导线套 $2\\pi r B = \\mu_0 I$。',
    rightWay: '有限长导线必须用毕奥-萨伐尔定律 $B = \\dfrac{\\mu_0 I}{4\\pi d}(\\cos\\theta_1 - \\cos\\theta_2)$！',
    why: '稳恒电流必然闭合，一段孤立有限直导线不满足稳恒闭合与无限长对称条件。',
  },
  {
    id: 'trp-06',
    chapterId: 'ch13',
    title: '电流元位置在延长线上 vs 垂直线上',
    wrongWay: '弯折导线求某点 $B$ 时，漏把“延长线过该点”的段置零，或把半无限长错写成 $\\dfrac{\\mu_0 I}{2\\pi d}$。',
    rightWay: '延长线过目标点 $B=0$；端点垂线（半无限长）是 $\\dfrac{\\mu_0 I}{4\\pi d}$（比无限长少一半）！',
    why: '记住 $\\cos\\theta_1 - \\cos\\theta_2$：无限长 $1-(-1)=2$，半无限长 $1-0=1$。',
  },
  {
    id: 'trp-07',
    chapterId: 'ch14',
    title: '动生电动势导体棒两端谁电势高？',
    wrongWay: '误以为非静电力 $\\vec{v}\\times\\vec{B}$ 指向低电势负极。',
    rightWay: '切割棒相当于电源，在电源**内部**非静电力推动正电荷从负极到正极，故 $\\vec{v}\\times\\vec{B}$ 指向**高电势端（正极）**！',
    why: '若接通外电路，电流在外电路从正极流回负极，在棒内沿 $\\vec{v}\\times\\vec{B}$ 从低电势流向高电势。',
  },
  {
    id: 'trp-08',
    chapterId: 'ch14',
    title: '感生电场能不能定义电势？',
    wrongWay: '对圆柱变化磁场内的感生电场写 $U_a - U_b = \\int_a^b \\vec{E}_i\\cdot\\mathrm{d}\\vec{l}$。',
    rightWay: '感生电场是**非保守有旋场**（$\\oint \\vec{E}_i\\cdot\\mathrm{d}\\vec{l}\\neq 0$），积分与路径有关，**不存在电势**！只能说感应电动势 $\\varepsilon_{ab}$。',
    why: '只有在导体棒开路静电平衡时，静电场抵消感生电场，才可谈棒两端的静电势差 $U_a - U_b = -\\varepsilon_{ab}$。',
  },
  {
    id: 'trp-09',
    chapterId: 'ch14',
    title: '线圈翻转 $180^\\circ$ 的磁通变化量',
    wrongWay: '把磁通变化量 $\\Delta\\Phi$ 错算成 $BS$ 或 $0$。',
    rightWay: '法线反向后 $\\Phi_2 = -\\Phi_1 \\Rightarrow |\\Delta\\Phi| = |-BS - BS| = 2BS$！',
    why: '磁通量是带正负号的标量（$\\vec{B}\\cdot\\vec{S}$），转 $90^\\circ$ 变 $BS$，转 $180^\\circ$ 变 $2BS$。',
  },
  {
    id: 'trp-10',
    chapterId: 'ch15',
    title: '相对论速度合成与动能误用经典公式',
    wrongWay: '高速 $0.8c$ 加速做功用 $\\frac{1}{2}m_0 v^2$；两飞船相向 $0.6c$ 相对速率直接相加得 $1.2c$。',
    rightWay: '动能必用 $E_k = (\\gamma-1)m_0c^2$；速度合成必用 $u = \\dfrac{u_1 + u_2}{1 + u_1 u_2 / c^2}$（$0.6c$ 与 $0.6c$ 合成得 $\\dfrac{1.2}{1.36}c = \\dfrac{15}{17}c < c$）！',
    why: '任何物体相对速率永远不可能超过真空光速 $c$。',
  },
  {
    id: 'trp-11',
    chapterId: 'ch16',
    title: '光电效应：光强只影响电流，频率只影响最大初动能',
    wrongWay: '以为增强入射光强度就能提高光电子最大初动能（或让低于红限的光打出电子）。',
    rightWay: '单光子能量 $h\\nu$ 只取决于频率 $\\nu$！低于红限 $\\nu < \\nu_0$ 时光再强也打不出一个电子；高于红限时增大光强只增大饱和光电流。',
    why: '爱因斯坦方程 $eU_a = h\\nu - A$ 中根本不含光强 $I$！',
  },
  {
    id: 'trp-12',
    chapterId: 'ch16',
    title: '主壳层字母与支壳层量子数错位',
    wrongWay: '把 $L$ 壳层错记成 $n=1$，或以为 $l$ 可以等于 $n$，或忘记自旋 $m_s$ 的 $2$ 倍简并。',
    rightWay: '$K=1, L=2, M=3, N=4$；$l$ 从 $0$ 到 $n-1$（共 $n$ 个支壳层）；主壳层总电子数必有系数 $2$：**$2n^2$**！',
    why: '24A 选 9 与 24B 填 20 连续两年考察，牢记 $KLMN = 1234$，$spdf = 0123$！',
  },
  {
    id: 'trp-13',
    chapterId: 'ch16',
    title: '氢原子简并度漏看「不计自旋」还是「计入自旋」',
    wrongWay: '见到氢原子 $n=3$ 的不同量子态数目不审题直接写 $18$（或含自旋时少乘 $2$ 写成 $9$）。',
    rightWay: '不计自旋仅由 $(n,l,m_l)$ 决定，简并度为 **$n^2$**（$n=3\\Rightarrow 9$）；计入自旋由 $(n,l,m_l,m_s)$ 决定，简并度为 **$2n^2$**（$n=3\\Rightarrow 18$）！',
    why: '2026 雨课堂明确强调「不考虑自旋时简并度为 $n^2$」，审题务必先圈出「是否考虑自旋」。',
  },
  {
    id: 'trp-14',
    chapterId: 'ch16',
    title: '算符对易子顺序反写 & 动能算符漏负号',
    wrongWay: '把 $[\\hat{x},\\hat{p}_x]$ 与 $[\\hat{p}_x,\\hat{x}]$ 混淆成同号，或把动能算符写成 $+\\dfrac{\\hbar^2}{2m}\\nabla^2$。',
    rightWay: '因为 $\\hat{p}_x = -\\mathrm{i}\\hbar\\dfrac{\\partial}{\\partial x}$，所以 $\\hat{T}=\\dfrac{\\hat{p}^2}{2m}=\\dfrac{(-\\mathrm{i}\\hbar\\nabla)^2}{2m}=-\\dfrac{\\hbar^2}{2m}\\nabla^2$（必带负号）；$[\\hat{x},\\hat{p}_x]=+\\mathrm{i}\\hbar$ 而 $[\\hat{p}_x,\\hat{x}]=-\\mathrm{i}\\hbar$！',
    why: '对任意试探波函数 $\\psi$ 现场展开 $\\hat{x}(-\\mathrm{i}\\hbar\\psi\') - (-\\mathrm{i}\\hbar)(x\\psi)\' = +\\mathrm{i}\\hbar\\psi$，三秒即可验算正负号。',
  },
  {
    id: 'trp-15',
    chapterId: 'ch16',
    title: '一维谐振子与一维无限深势阱基态量子数混淆',
    wrongWay: '把一维谐振子基态写成 $n=1$（误算 $E_0=\\frac{3}{2}\\hbar\\omega$）或以为一维无限深势阱相邻能级也等间距。',
    rightWay: '一维谐振子从 **$n=0$** 起步，$E_n=(n+\\frac{1}{2})\\hbar\\omega$，相邻能级等间距 $\\hbar\\omega$；一维无限深势阱从 **$n=1$** 起步，$E_n=n^2 E_1$，间距 $(2n+1)E_1$ 越往上越宽！',
    why: '两类一维定态模型在 2026 雨课堂连续出题对比，务必区分起始量子数与能级间距规律。',
  },
];
