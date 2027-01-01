import type { MockQuestion } from '../types';

export type PhysVisualKind =
  | 'ch11_coulomb_superpos'
  | 'ch11_gauss_radial'
  | 'ch11_cavity_flux'
  | 'ch11_potential_grad'
  | 'ch12_conductor_shield'
  | 'ch12_dielectric_cap'
  | 'ch13_biotsavart_arc'
  | 'ch13_ampere_loop'
  | 'ch13_lorentz_orbit'
  | 'ch13_hall_effect'
  | 'ch13_ampere_force_media'
  | 'ch14_motional_rail'
  | 'ch14_vortex_efield'
  | 'ch14_inductance_rl'
  | 'ch14_maxwell_wave'
  | 'ch15_spacetime_lorentz'
  | 'ch15_vel_doppler'
  | 'ch15_energy_momentum'
  | 'ch16_blackbody_photo'
  | 'ch16_compton'
  | 'ch16_bohr_hydrogen'
  | 'ch16_wave_uncertainty'
  | 'ch16_well_tunnel_osc'
  | 'ch16_operators_qnum'
  | 'ch17_laser_band';

export interface VisualFormulaFlow {
  given: string;
  model: string;
  equation: string;
  check: string;
}

export interface QuestionVisualSpec {
  kind: PhysVisualKind;
  title: string;
  scenario: string;
  sceneLabel: string;
  plotLabel: string;
  subMode: string;
  /** Extracted quantitative defaults from this specific question */
  params: {
    beta?: number;
    angleDeg?: number;
    nLevel?: number;
    nFrom?: number;
    nTo?: number;
    lQuantum?: number;
    epsR?: number;
    radiusRatio?: number;
    isConstantU?: boolean;
  };
  coreFormula: string;
  flow: VisualFormulaFlow;
}

interface VisualRule {
  kind: PhysVisualKind;
  chapters: string[];
  patterns: Array<[RegExp, number]>;
  title: string;
  scenario: string;
  sceneLabel: string;
  plotLabel: string;
  coreFormula: string;
  defaultFlow: VisualFormulaFlow;
}

const VISUAL_RULES: VisualRule[] = [
  // ================= Ch11 =================
  {
    kind: 'ch11_cavity_flux',
    chapters: ['ch11'],
    patterns: [
      [/偏心.*腔|挖去|割补|空腔.*球|立方体.*顶[角点]|正方体.*顶[角点]|顶[角点].*电通量|正方形.*(?:中心|平面).*(?:a\/2|\\d?frac\{a\}\{2\})|立方体.*中心|正方体.*中心|各面.*电通量|缺口.*圆环|缺口/i, 12],
    ],
    title: '割补叠加与对称电通量',
    scenario: '带电体挖去球腔或点电荷位于正方体顶角时，使用割补叠加或补齐对称封闭面求解。',
    sceneLabel: '正负叠加与对称拆分图',
    plotLabel: '空腔匀强场 / 顶角通量占比',
    coreFormula: '$\\vec{E}_{\\text{腔}} = \\dfrac{\\rho \\vec{a}}{3\\varepsilon_0}$；顶角通量 $\\Phi = \\dfrac{q}{24\\varepsilon_0}$',
    defaultFlow: {
      given: '具有空腔或顶角缺口的对称电荷分布',
      model: '补全完整带电体后叠加等值异号补偿电荷',
      equation: '$\\vec{E}=\\vec{E}_{\\text{完整}}+\\vec{E}_{\\text{补偿}}$',
      check: '偏心球腔内部合场强处处均匀且平行于球心连线',
    },
  },
  {
    kind: 'ch11_potential_grad',
    chapters: ['ch11'],
    patterns: [
      [/等势面|电势梯度|\\nabla|场强线积分|保守场|环路定理.*静电|电势差|电场力.*功|电势能|电位能/i, 10],
      [/电势|电位/i, 5],
    ],
    title: '等势面、电势梯度与静电场做功',
    scenario: '已知场强求电势差、由电势分布求场强分量，或根据电力线与等势面判断电势高低与电场力做功。',
    sceneLabel: '电力线与等势面正交图',
    plotLabel: '沿路径电势降落与做功',
    coreFormula: '$\\vec{E} = -\\nabla U$；$A_{ab} = q(U_a - U_b) = -\\Delta W_p$',
    defaultFlow: {
      given: '场强或电势分布',
      model: '静电场保守无旋',
      equation: '$U_a-U_b=\\int_a^b \\vec{E}\\cdot\\mathrm{d}\\vec{l}$',
      check: '沿电力线电势降低',
    },
  },
  {
    kind: 'ch11_gauss_radial',
    chapters: ['ch11'],
    patterns: [
      [/高斯定理|高斯面|电通量|电场强度通量|同心.*带电球|均匀带电球|非均匀.*球|体电荷密度|无限长.*带电|无限大.*(?:平面|平行板)|均匀带电.*平行板/i, 10],
    ],
    title: '高斯定理对称场强与电势分布',
    scenario: '带电体具有球对称、无限长柱对称或无限大平面对称，选取同心高斯面并只计入面内净电荷求场强。',
    sceneLabel: '对称高斯面截面图',
    plotLabel: '场强 E(r) 与电势 U(r) 分段曲线',
    coreFormula: '$\\displaystyle\\oint_S \\vec{E}\\cdot\\mathrm{d}\\vec{S} = \\dfrac{1}{\\varepsilon_0}\\sum q_{\\text{内}}$',
    defaultFlow: {
      given: '球柱面高对称分布',
      model: '选取同心对称高斯面',
      equation: '$E\\cdot S = q_{\\text{内}}/\\varepsilon_0$',
      check: '核对内外分段连续性',
    },
  },
  {
    kind: 'ch11_coulomb_superpos',
    chapters: ['ch11'],
    patterns: [
      [/库仑|电偶极子|偶极矩|带电圆环|带电圆盘|带电细棒|带电直线|正方形线框|场强.*叠加/i, 8],
      [/电场强度|点电荷|场强/i, 3],
    ],
    title: '库仑矢量叠加与轴线场强分布',
    scenario: '离散点电荷、电偶极子或带电细棒、圆环、圆盘在对称轴上求场强，通过对称抵消与积分叠加求解。',
    sceneLabel: '电荷元矢量分解示意图',
    plotLabel: '轴线场强 E(x) 极值与衰减曲线',
    coreFormula: '$\\vec{E} = \\displaystyle\\int \\dfrac{\\mathrm{d}q}{4\\pi\\varepsilon_0 r^2}\\hat{r}$',
    defaultFlow: {
      given: '离散或连续带电体',
      model: '对称抵消与分量投影',
      equation: '$E_x=\\int \\mathrm{d}E\\cos\\theta$',
      check: '检验远场退化极限',
    },
  },

  // ================= Ch12 =================
  {
    kind: 'ch12_dielectric_cap',
    chapters: ['ch12'],
    patterns: [
      [/电介质|介电常|极化|电位移|束缚电荷|电容器|平行板|球形电容|圆柱形电容|断开电源|接电源|保持.*电压|电场能量|能量密度|极板.*吸力/i, 10],
    ],
    title: '电介质极化、电容与断电/接电能量对比',
    scenario: '电容器插入电介质或改变极板间距时，判断电源断开保持电量不变，还是接通电源保持电压不变。',
    sceneLabel: '自由电荷、极化电荷与场矢量图',
    plotLabel: '介质介入前后 C、Q、U、E、W 柱状对比',
    coreFormula: '$\\displaystyle\\oint_S \\vec{D}\\cdot\\mathrm{d}\\vec{S} = \\sum q_0$；$W_e = \\dfrac{Q^2}{2C} = \\dfrac{1}{2}CU^2$',
    defaultFlow: {
      given: '介质分布情况与电源通断条件',
      model: '判别保持自由电荷 $Q$ 恒定或极板电压 $U$ 恒定',
      equation: '$\\vec{D} = \\varepsilon_0\\varepsilon_r\\vec{E},\\; U = \\int \\vec{E}\\cdot\\mathrm{d}\\vec{l}$',
      check: '核对插入介质后电场能量的增减方向',
    },
  },
  {
    kind: 'ch12_conductor_shield',
    chapters: ['ch12'],
    patterns: [
      [/静电平衡|静电屏蔽|空腔导体|金属球壳|导体球壳|导体球|金属球|与地连接|同心.*金属|细导线.*连接|平行金属板|大金属板|平行的导体板|导体大平板|导体平板|接地|感应电荷|感应电量|孤立导体/i, 10],
      [/导体/i, 4],
    ],
    title: '导体静电平衡、空腔屏蔽与电荷分配',
    scenario: '空腔导体、同心金属球壳、平行金属板或细导线相连的导体球，联合体内场强为零与导体等势求解。',
    sceneLabel: '导体表面感应电荷与等势区示意',
    plotLabel: '壳内外径向场强与电势分段图',
    coreFormula: '导体内 $\\vec{E}=0$；表面 $E=\\dfrac{\\sigma}{\\varepsilon_0}$；$q_{\\text{内}}=-q$，$q_{\\text{外}}=Q+q$',
    defaultFlow: {
      given: '导体空腔或连接导体',
      model: '体内高斯面与等势条件',
      equation: '$q_{\\text{内}}+q=0,\\; U_1=U_2$',
      check: '核对电荷守恒与零势点',
    },
  },

  // ================= Ch13 =================
  {
    kind: 'ch13_hall_effect',
    chapters: ['ch13'],
    patterns: [
      [/霍尔|载流子.*浓度|迁移率|高斯计/i, 14],
    ],
    title: '霍尔效应载流子偏转与横向电场平衡',
    scenario: '载流半导体薄片处于垂直磁场中求霍尔电压、载流子浓度、迁移率，或判断上下面电势高低。',
    sceneLabel: '三维载流薄片偏转与极性图',
    plotLabel: '霍尔电压 U_H 随磁场 B 线性曲线',
    coreFormula: '$U_H = R_H\\dfrac{IB}{d} = \\dfrac{IB}{nqd}$；$qv_d B = qE_H$',
    defaultFlow: {
      given: '薄片电流 I 与磁场 B',
      model: '洛伦兹力平衡横向电场力',
      equation: '$U_H = IB/(nqd)$',
      check: '区分电子与空穴电势高低',
    },
  },
  {
    kind: 'ch13_lorentz_orbit',
    chapters: ['ch13'],
    patterns: [
      [/洛伦兹|回旋|曲率半径|轨道半径|螺距|螺旋线|速度选择器|质谱仪|正方形边框|缺口.*电子|垂直于磁场.*圆周|(?:电子|质子|离子|带电粒子|运动电荷).*磁场|(?:入射|射入).*(?:磁场|电子)|电子流.*螺线管|带电.*粒子.*速度.*长直导线/i, 12],
    ],
    title: '带电粒子磁场回旋轨迹与速度筛选',
    scenario: '带电粒子垂直或斜射入匀强磁场做圆周与螺旋运动，或穿过正交电磁场速度选择器求轨道半径与周期。',
    sceneLabel: '圆周/螺旋轨迹与几何圆心图',
    plotLabel: '半径 R(v) 与周期 T(v) 关系图',
    coreFormula: '$R = \\dfrac{mv_\\perp}{|q|B}$；$T = \\dfrac{2\\pi m}{|q|B}$；$h = v_\\parallel T$',
    defaultFlow: {
      given: '带电粒子电荷量、初速度与匀强磁场',
      model: '洛伦兹力提供垂直平面的向心力',
      equation: '$|q|v_\\perp B = m v_\\perp^2 / R$',
      check: '回旋周期仅由荷质比与磁场决定，保持与速率独立',
    },
  },
  {
    kind: 'ch13_ampere_force_media',
    chapters: ['ch13'],
    patterns: [
      [/顺磁|抗磁|铁磁|磁介质|相对磁导率|\\mu_r|磁滞|居里|磁化/i, 9],
      [/安培力|弯曲.*导线.*磁力|圆弧.*(?:磁力|安培力)|磁力与重力平衡|两.*平行.*载流|三根.*载流.*(?:力|并排|相互作用)|载流.*导线.*(?:受力|磁力|作用力|相互作用)|载流.*线圈.*(?:力矩|转动|运动|将)|固定不动.*线圈|磁矩|磁力矩|最大磁力矩/i, 11],
    ],
    title: '安培力等效弦长、磁力矩与磁介质特性',
    scenario: '匀强磁场中弯曲载流导线求等效安培力、载流线圈求磁力矩，或区分顺磁、抗磁与铁磁介质特性。',
    sceneLabel: '弯曲导线等效受力 / 磁介质分类图',
    plotLabel: '力矩 M(θ) 与三类磁介质 B-H 曲线',
    coreFormula: '$\\vec{F}=I\\vec{L}_{\\text{弦}}\\times\\vec{B}$；$\\vec{M}=\\vec{p}_m\\times\\vec{B}$；$B=\\mu_0\\mu_r H$',
    defaultFlow: {
      given: '载流构型或磁介质参数',
      model: '等效直导线或磁化分类',
      equation: '$F=ILB\\sin\\theta,\\; M=p_m B\\sin\\theta$',
      check: '核对左手受力与右手磁矩',
    },
  },
  {
    kind: 'ch13_ampere_loop',
    chapters: ['ch13'],
    patterns: [
      [/安培环路|环路定理|闭合积分回路|闭合.*(?:回路|路径).*积分|流出纸面|流进纸面|同轴电缆|螺线管|螺绕环|载流圆柱|实心圆柱|空心圆柱|圆柱.*挖去|挖去.*圆柱|偏心.*空腔|无限大.*载流|磁场.*高斯|磁通量/i, 12],
    ],
    title: '安培环路绕向判号与轴对称磁场分布',
    scenario: '多根载流直导线、长直载流圆柱、同轴电缆或螺线管具有轴对称性，按右手螺旋判号后用环路定理求磁场。',
    sceneLabel: '闭合环路绕向与电流符号图',
    plotLabel: '圆柱/电缆径向磁感应强度 B(r) 曲线',
    coreFormula: '$\\displaystyle\\oint_L \\vec{B}\\cdot\\mathrm{d}\\vec{l} = \\mu_0\\sum I_{\\text{内}}$；$\\displaystyle\\oint_L \\vec{H}\\cdot\\mathrm{d}\\vec{l} = \\sum I_0$',
    defaultFlow: {
      given: '多股稳恒电流或轴对称载流导体',
      model: '按右手螺旋规则判定环路包围电流正负号',
      equation: '$B\\cdot 2\\pi r = \\mu_0 I_{\\text{内}}$',
      check: '环路外电流会改变各点磁场，对整圈环流净贡献为零',
    },
  },
  {
    kind: 'ch13_biotsavart_arc',
    chapters: ['ch13'],
    patterns: [
      [/毕奥|萨伐尔|圆弧|半圆|共心|长直导线|半无限长|载流圆环|圆线圈|电流密度|欧姆定律|连续性方程|旋转.*带电|亥姆霍兹/i, 9],
      [/磁感应强度|磁感强度|磁场/i, 3],
    ],
    title: '毕奥-萨伐尔分段叠加与圆弧磁场',
    scenario: '长直导线、半无限长折线、载流圆弧与共心圆环组合求中心或轴线磁场，按分段矢量叠加计算。',
    sceneLabel: '直段与圆弧分段磁场叠加图',
    plotLabel: '圆环轴线磁场 B(x) 与圆心角比例图',
    coreFormula: '$B_{\\text{弧}} = \\dfrac{\\mu_0 I\\theta}{4\\pi R}$；$B_{\\text{直}} = \\dfrac{\\mu_0 I}{4\\pi d}(\\cos\\theta_1 - \\cos\\theta_2)$',
    defaultFlow: {
      given: '折线与圆弧组合导线',
      model: '延长线过圆心段贡献为零',
      equation: '$\\vec{B}=\\sum\\vec{B}_{\\text{直}}+\\sum\\vec{B}_{\\text{弧}}$',
      check: '统一按 ⊗/⊙ 叠加方向',
    },
  },

  // ================= Ch14 =================
  {
    kind: 'ch14_maxwell_wave',
    chapters: ['ch14'],
    patterns: [
      [/位移电流|全电流|麦克斯韦|电磁波|坡印廷|能流密度|光压|辐射压|横波|电容器.*充电|充电.*电容器|磁场强度.*环流|环路.*磁场强度/i, 12],
    ],
    title: '位移电流与平面电磁波正交传播',
    scenario: '电容器充放电求解位移电流，或已知平面电磁波的电场、磁场与传播方向判断相位、能流密度与波速。',
    sceneLabel: '三维正交 E ⊥ B ⊥ c 电磁波传播图',
    plotLabel: '瞬时能流 S(x) 与电/磁能密度均分',
    coreFormula: '$I_d = \\dfrac{\\mathrm{d}\\Phi_D}{\\mathrm{d}t}$；$E = cB$；$\\vec{S}=\\vec{E}\\times\\vec{H}$',
    defaultFlow: {
      given: '充电电容或平面电磁波',
      model: 'E、B、c 满足右手螺旋且同相',
      equation: '$w_e=w_m,\\; I_d=I_c$',
      check: '介质中波速降为 c/n',
    },
  },
  {
    kind: 'ch14_inductance_rl',
    chapters: ['ch14'],
    patterns: [
      [/自感|互感|顺接|反接|RL\s*电路|时间常数|磁场能量|磁能密度|磁能|螺线管.*正方形|贮存的磁能/i, 11],
    ],
    title: '自感互感耦合、磁能密度与 RL 暂态响应',
    scenario: '长直密绕螺线管求自感系数与磁能、双线圈求互感与顺反接等效电感，或分析 RL 回路通断电暂态过程。',
    sceneLabel: '共轴线圈磁链耦合与能量存储图',
    plotLabel: 'RL 电流暂态曲线 I(t) 与磁能占比',
    coreFormula: '$L=\\mu n^2 V$；$M=\\dfrac{\\Psi_{21}}{I_1}$；$W_m=\\dfrac{1}{2}LI^2$；$w_m=\\dfrac{B^2}{2\\mu}$',
    defaultFlow: {
      given: '线圈几何尺寸、匝数与耦合位置',
      model: '由磁链定义求自感互感，或由磁场体积分求磁能',
      equation: '$\\varepsilon = -L\\,\\mathrm{d}I/\\mathrm{d}t,\\; M=N_2\\Phi_{21}/I_1$',
      check: '两线圈串联顺接等效自感加 $2M$，反接减 $2M$',
    },
  },
  {
    kind: 'ch14_vortex_efield',
    chapters: ['ch14'],
    patterns: [
      [/感生电场|感应电场|感生电动势|涡旋电场|圆柱.*磁场.*(?:变化|增大|减小)|磁场.*圆柱.*(?:变化|增大|减小)|dB\/dt|\\mathrm\{d\}B\/\\mathrm\{d\}t|贝塔加速器|电子感应加速器|变化.*磁场.*电场/i, 12],
    ],
    title: '变化磁场激发的涡旋感生电场',
    scenario: '圆柱区域内磁感应强度随时间均匀变化，利用同心圆环路求柱内外涡旋感生电场的大小与方向。',
    sceneLabel: '同心闭合涡旋电场线与楞次方向图',
    plotLabel: '感生场强 E_i(r) 柱内线性与柱外反比曲线',
    coreFormula: '$\\displaystyle\\oint_L \\vec{E}_i\\cdot\\mathrm{d}\\vec{l} = -\\dfrac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$；内 $\\dfrac{r}{2}\\left|\\dot{B}\\right|$，外 $\\dfrac{R^2}{2r}\\left|\\dot{B}\\right|$',
    defaultFlow: {
      given: '轴对称均匀变化的磁场区域',
      model: '作同心圆感生环路计算磁通变化率',
      equation: '$E_i\\cdot 2\\pi r = S_{\\text{有效}}|\\mathrm{d}B/\\mathrm{d}t|$',
      check: '涡旋感生电场线闭合且做功与路径有关，区别于静电保守场',
    },
  },
  {
    kind: 'ch14_motional_rail',
    chapters: ['ch14'],
    patterns: [
      [/动生|切割|导体棒|金属棒|滑轨|导轨|收尾速度|焦耳热|金属轮|辐条|转动.*电动势|旋转.*圆环|法拉第|楞次|感应电流|感应电动势|感应电量/i, 9],
    ],
    title: '动生电动势、滑轨动力学与转动切割',
    scenario: '导体棒在磁场中平动或绕端点转动切割磁感线，求解动生电动势极性、收尾速度、焦耳热与感应电量。',
    sceneLabel: '滑轨/转棒 v × B 极性与回路电流图',
    plotLabel: '导体棒速度 v(t) 收尾与能量转化图',
    coreFormula: '$\\varepsilon = \\displaystyle\\int(\\vec{v}\\times\\vec{B})\\cdot\\mathrm{d}\\vec{l}$；转动 $\\dfrac{1}{2}B\\omega L^2$；电量 $\\Delta q = \\dfrac{\\Delta\\Phi}{R}$',
    defaultFlow: {
      given: '运动导体与磁场分布',
      model: '动生积分与楞次判方向',
      equation: '$\\varepsilon = Blv$ 或 $\\frac{1}{2}B\\omega L^2$',
      check: 'v × B 指向高电势正极',
    },
  },

  // ================= Ch15 =================
  {
    kind: 'ch15_energy_momentum',
    chapters: ['ch15'],
    patterns: [
      [/质速|静止质量|静质量|静能|静止能|相对论动能|总能量|经典动能|加速.*做功|作多少功|动量.*能量|E\^2|衰变|碰撞|湮灭|MeV|光子/i, 11],
    ],
    title: '相对论质能关系与能量-动量直角三角形',
    scenario: '高速粒子速率可与光速相比时，使用洛伦兹因子计算相对论动量、总能、动能与加速所需外力做功。',
    sceneLabel: '能量-动量直角三角形与质速曲线',
    plotLabel: '相对论动能 E_k 与经典动能对比曲线',
    coreFormula: '$E=\\gamma m_0 c^2$；$E_k=(\\gamma-1)m_0 c^2$；$E^2=(pc)^2+(m_0 c^2)^2$',
    defaultFlow: {
      given: '高速粒子运动速率或动能条件',
      model: '计算洛伦兹因子 $\\gamma$ 并应用相对论质能关系',
      equation: '$\\gamma=(1-\\beta^2)^{-1/2},\\; W=\\Delta E_k$',
      check: '高速区必须采用相对论动能公式 $(\\gamma - 1)m_0 c^2$',
    },
  },
  {
    kind: 'ch15_vel_doppler',
    chapters: ['ch15'],
    patterns: [
      [/多普勒|红移|蓝移|速度变换|速度合成|迎面|相向.*飞行|相对速率|垂直.*发射|向东.*发射|接收波长|雷达|微波信号.*飞船|地面观察者.*速度/i, 12],
    ],
    title: '相对论速度合成与多普勒频移',
    scenario: '两物体沿高速相向或同向运动求相对速度，或光源与观测者存在高速相对运动求多普勒频移。',
    sceneLabel: '双向高速参考系速度合成与波前图',
    plotLabel: '合成速率 u(v) 亚光速饱和与频移曲线',
    coreFormula: '$u_x = \\dfrac{u_x\'+v}{1+u_x\'v/c^2}$；纵向 $\\nu=\\nu_0\\sqrt{\\dfrac{1\\pm\\beta}{1\\mp\\beta}}$',
    defaultFlow: {
      given: '两系相对速率与光/粒子速度',
      model: '洛伦兹速度变换或频移公式',
      equation: '$u=(v_1+v_2)/(1+v_1v_2/c^2)$',
      check: '合成结果恒小于真空光速 c',
    },
  },
  {
    kind: 'ch15_spacetime_lorentz',
    chapters: ['ch15'],
    patterns: [
      [/时间延缓|时间膨胀|寿命|介子|原时|固有时间|长度收缩|原长|固有长度|倾角|同时性|同时.*(?:发生|到达|测|亮|闪)|不同时|洛伦兹变换|时空间隔|基本假设|光速不变|飞船|列车/i, 9],
      [/相对论|惯性系/i, 3],
    ],
    title: '狭义相对论时空收缩、时间膨胀与光锥',
    scenario: '高速飞船、介子寿命或运动尺杆涉及两个惯性系观测时，区分同地原时与静止原长再套用时空变换。',
    sceneLabel: '动钟光钟与动尺沿运动方向收缩图',
    plotLabel: '因子 γ(β) 与收缩比 1/γ(β) 曲线',
    coreFormula: '$\\Delta t = \\gamma\\Delta\\tau$；$l = l_0 / \\gamma$；$\\Delta s^2 = c^2\\Delta t^2 - \\Delta x^2$',
    defaultFlow: {
      given: '原时/原长与参考系速度 v',
      model: '辨识同地原时与静止原长',
      equation: '$\\Delta t=\\gamma\\Delta\\tau,\\; l=l_0/\\gamma$',
      check: '垂直运动方向尺寸保持不变',
    },
  },

  // ================= Ch16 =================
  {
    kind: 'ch16_operators_qnum',
    chapters: ['ch16'],
    patterns: [
      [/对易|算符|厄米|哈密顿|本征值|本征函数|四个量子数|角量子数|磁量子数|自旋量子数|量子数.*(?:组合|取值|可能)|可能.*量子数|简并|简并度|空间量子化|角动量.*投影|自旋|泡利|壳层|支壳层|施特恩|格拉赫|费米子|玻色子/i, 12],
    ],
    title: '力学量算符对易、空间量子化与四个量子数',
    scenario: '判断两个力学量算符是否对易、核对四个量子数合法组合、计算角动量空间投影、能级简并度或泡利填充。',
    sceneLabel: '轨道角动量空间量子化锥面与态填充图',
    plotLabel: '能级简并度 n² / 2n² 与对易判断矩阵',
    coreFormula: '$[\\hat{x},\\hat{p}_x]=\\mathrm{i}\\hbar$；$L=\\sqrt{l(l+1)}\\hbar$；$L_z=m_l\\hbar$；$g_n=2n^2$',
    defaultFlow: {
      given: '算符式或量子数组合',
      model: '核对范围 0≤l≤n-1 与 |m_l|≤l',
      equation: '$[\\hat{A},\\hat{B}]=\\hat{A}\\hat{B}-\\hat{B}\\hat{A}$',
      check: '区分计自旋 2n² 与不计自旋 n²',
    },
  },
  {
    kind: 'ch16_well_tunnel_osc',
    chapters: ['ch16'],
    patterns: [
      [/无限深.*势阱|一维势阱|势阱|势垒|隧道效应|隧道二极管|隧穿|透射系数|扫描隧道|STM|衰减常数|谐振子|零点能|定态薛定谔|薛定谔方程|概率密度|几率密度|归一化|波函数/i, 11],
    ],
    title: '波函数概率密度、一维势阱、势垒隧穿与谐振子',
    scenario: '一维无限深势阱求能级与波函数归一化概率、势垒隧穿比较透射系数变化，或计算量子谐振子零点能。',
    sceneLabel: '一维束缚态波函数 ψ(x) 与概率密度 |ψ|²',
    plotLabel: '分立能级 E_n 与量子数 n 标度关系',
    coreFormula: '势阱 $E_n=\\dfrac{n^2 h^2}{8ma^2}$；谐振子 $E_n=(n+\\frac{1}{2})\\hbar\\omega$；隧穿 $T\\propto\\mathrm{e}^{-2\\kappa a}$',
    defaultFlow: {
      given: '势能分布 U(x) 与边界条件',
      model: '单值有限连续 + 归一化积分',
      equation: '$\\int |\\psi|^2\\mathrm{d}x = 1$',
      check: '势阱 n≥1，谐振子从 n=0 起步',
    },
  },
  {
    kind: 'ch16_bohr_hydrogen',
    chapters: ['ch16'],
    patterns: [
      [/玻尔(?!兹曼)|氢原子.*(?:光谱|能级|跃迁|处于|主量子数)|巴耳末|巴尔末|赖曼|帕邢|里德伯|能级.*跃迁|激发态.*跃迁|电离能|类氢|弗兰克|赫兹|杜安|X\s*射线.*最短/i, 12],
    ],
    title: '玻尔氢原子能级阶梯与光谱跃迁',
    scenario: '氢原子能级跃迁求释放或吸收光子能量、波长与赖曼、巴耳末谱线系，以及大量激发态原子谱线条数。',
    sceneLabel: '氢原子能级图与赖曼/巴耳末/帕邢跃迁',
    plotLabel: '跃迁光子能量与波长分布标尺',
    coreFormula: '$E_n = -\\dfrac{13.6}{n^2}\\,\\mathrm{eV}$；$\\dfrac{1}{\\lambda} = R_H\\left(\\dfrac{1}{k^2}-\\dfrac{1}{n^2}\\right)$',
    defaultFlow: {
      given: '初末主量子数或谱线系',
      model: '能级差等于光子能量 hc/λ',
      equation: '$\\Delta E = E_n - E_k = hc/\\lambda$',
      check: 'n 态大量原子跃迁共 C_n² 条谱线',
    },
  },
  {
    kind: 'ch16_compton',
    chapters: ['ch16'],
    patterns: [
      [/康普顿|散射角|反冲电子|散射光子|散射波长|\\lambda_C|光子.*自由电子|自由电子.*碰撞|光子碰撞|电子对效应/i, 12],
    ],
    title: '康普顿散射动量守恒与波长偏移',
    scenario: '高频光子与自由电子发生弹性碰撞，按散射角计算康普顿波长改变量及反冲电子获得的动能与动量。',
    sceneLabel: '光子-自由电子二维碰撞矢量图',
    plotLabel: '波长改变量 Δλ(φ) 随散射角变化曲线',
    coreFormula: '$\\Delta\\lambda = \\lambda_C(1 - \\cos\\varphi)$；$\\dfrac{h\\nu}{c} = \\dfrac{h\\nu\'}{c}\\cos\\varphi + p\\cos\\theta$',
    defaultFlow: {
      given: '入射波长 λ₀ 与散射角 φ',
      model: '相对论能量守恒与动量守恒联立',
      equation: '$\\Delta\\lambda = 2.426(1-\\cos\\varphi)\\,\\mathrm{pm}$',
      check: '波长偏移量仅取决于散射角，保持与散射物质种类和入射波长独立',
    },
  },
  {
    kind: 'ch16_blackbody_photo',
    chapters: ['ch16'],
    patterns: [
      [/光电效应|光电子|遏止电压|红限|截止频率|逸出功|逸出电势|饱和光电流|光子波长|光子.*动量|黑体|斯特藩|斯忒潘|维恩|普朗克(?!常[量数])|热辐射|辐出度|紫外灾难/i, 11],
    ],
    title: '黑体辐射谱与光电效应遏止电压规律',
    scenario: '金属受单色光照射求光电子最大初动能、遏止电压与红限波长，或黑体按温度求解辐出度与峰值波长。',
    sceneLabel: '光电管/黑体空腔物理实验图景',
    plotLabel: 'E_k(ν) 线性截距曲线 / 普朗克黑体辐射谱',
    coreFormula: '$h\\nu = E_{k,\\max} + A = eU_a + A$；$M_B=\\sigma T^4$；$\\lambda_m T = b$',
    defaultFlow: {
      given: '入射单色光波长频率或黑体绝对温度',
      model: '联立爱因斯坦光电效应方程或黑体辐射两定律',
      equation: '$hc/\\lambda = E_{k,\\max} + hc/\\lambda_0$',
      check: '遏止电压仅由入射光频率与金属逸出功决定，保持与入射光强独立',
    },
  },
  {
    kind: 'ch16_wave_uncertainty',
    chapters: ['ch16'],
    patterns: [
      [/德布罗意|物质波|电子衍射|戴维孙|革末|不确定关系|测不准|海森堡|海森伯|不确定[度量]|波包|自然线宽|单缝.*电子/i, 12],
      [/量子|光子/i, 2],
    ],
    title: '德布罗意物质波与海森堡不确定关系',
    scenario: '已知粒子动能或加速电压求德布罗意物质波波长，或由空间局域尺度与能级寿命估算动量和能量不确定度。',
    sceneLabel: '电子单缝衍射波包局域化交互演示',
    plotLabel: '位置展宽 Δx 与动量展宽 Δp 反比制约',
    coreFormula: '$\\lambda = \\dfrac{h}{p}$；$\\Delta x \\cdot \\Delta p_x \\ge \\dfrac{\\hbar}{2}$；$\\Delta E \\cdot \\Delta t \\ge \\dfrac{\\hbar}{2}$',
    defaultFlow: {
      given: '粒子能量或空间局域尺度',
      model: '物质波关系或不确定度估算',
      equation: '$p = h/\\lambda,\\; \\Delta p \\gtrsim \\hbar/(2\\Delta x)$',
      check: '区分非相对论与相对论动量',
    },
  },

  // ================= Ch17 =================
  {
    kind: 'ch17_laser_band',
    chapters: ['ch17'],
    patterns: [
      [/激光|受激辐射|自发辐射|粒子数反转|亚稳态|谐振腔|纵模|全息|能带|价带|导带|禁带|满带|半导体|绝缘体|N\s*型|P\s*型|施主|受主|PN\s*结|超导|迈斯纳/i, 10],
    ],
    title: '激光粒子数反转与固体能带结构',
    scenario: '判断激光产生三要素、计算谐振腔纵模间隔，或依据价带、导带与禁带宽度区分导体、半导体与绝缘体。',
    sceneLabel: '四能级激光腔 / 导体-半导体-绝缘体能带图',
    plotLabel: '禁带宽度 E_g 对比与施主/受主能级位置',
    coreFormula: '反转 $N_2 > N_1$；纵模 $\\Delta\\nu = \\dfrac{c}{2L}$；本征激发 $h\\nu \\ge E_g$',
    defaultFlow: {
      given: '激光能级或固体能带特征',
      model: '三要素判激光 / 禁带判导电性',
      equation: '$\\lambda_{\\max} = hc/E_g$',
      check: '半导体与绝缘体核心差异在禁带宽度',
    },
  },
];

const CHAPTER_FALLBACK: Record<string, PhysVisualKind> = {
  ch11: 'ch11_gauss_radial',
  ch12: 'ch12_conductor_shield',
  ch13: 'ch13_biotsavart_arc',
  ch14: 'ch14_motional_rail',
  ch15: 'ch15_spacetime_lorentz',
  ch16: 'ch16_wave_uncertainty',
  ch17: 'ch17_laser_band',
};

const RULE_BY_KIND: Record<PhysVisualKind, VisualRule> = Object.fromEntries(
  VISUAL_RULES.map((r) => [r.kind, r]),
) as Record<PhysVisualKind, VisualRule>;

function stripQuestionHeader(raw: string): string {
  let s = raw || '';
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
  // Repeatedly strip leading homework/classroom/chapter tags like 【14-3 自感互感 作业(3) · 第1题】
  for (let i = 0; i < 3; i++) {
    const next = s.replace(/^\s*(?:\*{0,2})【[^】]*】(?:\*{0,2})\s*/g, '');
    if (next === s) break;
    s = next;
  }
  return s;
}

function extractQuestionParams(text: string, kind: PhysVisualKind, stemOnly = text): {
  subMode: string;
  params: QuestionVisualSpec['params'];
} {
  const params: QuestionVisualSpec['params'] = {};
  let subMode = 'default';

  // Extract relativistic beta = v/c
  const betaDec = text.match(/(?:0\.\d+)\s*c|光速的\s*(\d{2})\s*%/);
  if (betaDec) {
    if (betaDec[1]) {
      params.beta = Math.min(0.99, Math.max(0.1, parseInt(betaDec[1], 10) / 100));
    } else {
      const m = betaDec[0].match(/0\.\d+/);
      if (m) params.beta = Math.min(0.99, Math.max(0.1, parseFloat(m[0])));
    }
  } else if (/2\.4\s*\\times\s*10\^8/.test(text)) {
    params.beta = 0.8;
  } else if (/1\.8\s*\\times\s*10\^8/.test(text)) {
    params.beta = 0.6;
  }

  // Extract angle in degrees (e.g., 60°, 90°, 180°, 45°)
  const ang = text.match(/(\d{2,3})\s*(?:\^\{\\circ\}|\^\\circ|°)/);
  if (ang) {
    const v = parseInt(ang[1], 10);
    if (v > 0 && v <= 360) params.angleDeg = v;
  }

  // Extract dielectric constant eps_r
  const eps = text.match(/\\varepsilon_r\s*=\s*(\d+(?:\.\d+)?)/);
  if (eps) {
    params.epsR = Math.min(10, Math.max(1.2, parseFloat(eps[1])));
  }

  // Extract quantum number n
  const nMatch = text.match(/\bn\s*=\s*([1-6])\b/);
  if (nMatch) params.nLevel = parseInt(nMatch[1], 10);
  const lMatch = text.match(/\bl\s*=\s*([0-3])\b/);
  if (lMatch) params.lQuantum = parseInt(lMatch[1], 10);

  // Extract hydrogen transition e.g. 3 -> 2 (emission) or 1 -> 3 (absorption)
  const tr = text.match(/n\s*=\s*([1-6]).*?(?:到|至|\\to|跃迁(?:到|至)?|激发(?:到|至)?)\s*(?:n\s*=\s*)?([1-6])/);
  if (tr) {
    const a = parseInt(tr[1], 10);
    const b = parseInt(tr[2], 10);
    if (a !== b) {
      params.nFrom = a;
      params.nTo = b;
    }
  } else if (/巴耳末|巴尔末/.test(text)) {
    params.nFrom = 3;
    params.nTo = 2;
  } else if (/赖曼/.test(text)) {
    params.nFrom = 2;
    params.nTo = 1;
  }

  // Sub-mode specialization per visual kind
  switch (kind) {
    case 'ch11_gauss_radial':
      if (/非均匀|体电荷密度.*r/.test(text)) subMode = 'nonuniform';
      else if (/球面|球壳/.test(text)) subMode = 'shell';
      else if (/圆柱|直线/.test(text)) subMode = 'cylinder';
      else if (/平面|平行板/.test(text)) subMode = 'plane';
      else subMode = 'solid';
      break;
    case 'ch11_cavity_flux':
      subMode = /正方体|立方体|顶[角点]|正方形/.test(text) ? 'cube' : 'cavity';
      break;
    case 'ch11_coulomb_superpos':
      if (/偶极子/.test(text)) subMode = 'dipole';
      else if (/圆盘/.test(text)) subMode = 'disk';
      else if (/细棒|直线/.test(text)) subMode = 'rod';
      else subMode = 'ring';
      break;
    case 'ch12_conductor_shield':
      if (/平行金属板|大金属板|金属板.*平行|两.*金属板/.test(text)) subMode = 'plates';
      else if (/细.*导线.*连|相距甚远/.test(text)) subMode = 'spheres';
      else subMode = 'shell';
      break;
    case 'ch12_dielectric_cap': {
      const isDisconnected = /断开电源|与电源断开|电源断开|脱离电源|电量保持不变|电量恒定|电荷量恒定|电荷\s*\$?Q\$?\s*恒定/.test(stemOnly);
      params.isConstantU =
        !isDisconnected &&
        /接电源|与.*电源相[连联]|与.*电源连接|恒定.*电源|电压恒定|保持.*电压|端电压一定/.test(stemOnly);
      subMode = params.isConstantU ? 'constU' : 'constQ';
      break;
    }
    case 'ch13_ampere_loop':
      if (/流出纸面|流进纸面|L_1|L_2|闭合积分回路|三根.*导线|多根.*导线/.test(text)) subMode = 'wires';
      else if (/同轴电缆/.test(text)) subMode = 'coaxial';
      else if (/螺线管|螺绕环/.test(text)) subMode = 'solenoid';
      else subMode = 'cylinder';
      break;
    case 'ch13_ampere_force_media':
      if (/顺磁|抗磁|铁磁|磁介质|磁导率|磁滞/.test(text)) subMode = 'media';
      else if (/磁力矩|磁矩/.test(text)) subMode = 'torque';
      else subMode = 'wire';
      break;
    case 'ch13_hall_effect':
      subMode = /P\s*型|空穴/.test(text) ? 'ptype' : 'ntype';
      break;
    case 'ch14_motional_rail':
      subMode = /转动|轮子|辐条|旋转/.test(text) ? 'rotate' : 'rail';
      break;
    case 'ch14_inductance_rl':
      if (/RL|暂态|时间常数/.test(stemOnly)) subMode = 'rl';
      else if (/互感|顺接|反接/.test(stemOnly)) subMode = 'mutual';
      else if (/自感/.test(stemOnly)) subMode = 'self';
      else if (/RL|暂态|时间常数/.test(text)) subMode = 'rl';
      else if (/互感|顺接|反接/.test(text)) subMode = 'mutual';
      else subMode = 'self';
      break;
    case 'ch14_maxwell_wave':
      subMode = /位移电流|电容器.*充电|充电.*电容器|充电时/.test(text) ? 'displacement' : 'emwave';
      break;
    case 'ch15_vel_doppler':
      subMode = /多普勒|红移|蓝移|接收波长|雷达/.test(text) ? 'doppler' : 'velocity';
      break;
    case 'ch16_blackbody_photo':
      subMode = /黑体|斯特藩|斯忒潘|维恩|热辐射|辐出度/.test(text) ? 'blackbody' : 'photo';
      break;
    case 'ch16_well_tunnel_osc':
      if (/势垒|隧道|隧穿|透射|STM|衰减/.test(text)) subMode = 'tunnel';
      else if (/谐振子|零点能/.test(text)) subMode = 'oscillator';
      else subMode = 'well';
      break;
    case 'ch16_operators_qnum':
      if (/费米子|玻色子/.test(text)) subMode = 'fermion';
      else if (/对易|算符|厄米|哈密顿/.test(text)) subMode = 'commutator';
      else if (/空间量子化|角动量.*投影|L_z/.test(text)) subMode = 'cone';
      else subMode = 'qnum';
      break;
    case 'ch16_wave_uncertainty':
      subMode = /德布罗意|物质波|电子衍射|加速电压/.test(text) ? 'debroglie' : 'uncertainty';
      break;
    case 'ch17_laser_band':
      if (/能带|价带|导带|禁带|半导体|绝缘体|N\s*型|P\s*型|PN\s*结|超导|迈斯纳|磷原子|硼原子/.test(text)) {
        subMode = /PN\s*结|N\s*型|P\s*型|施主|受主|磷原子|硼原子/.test(text) ? 'doping' : 'band';
      } else {
        subMode = 'laser';
      }
      break;
    default:
      break;
  }

  return { subMode, params };
}

/**
 * Deterministic 100%-coverage visual analyzer for every single MockQuestion in the 763-question bank.
 */
export function analyzeQuestionVisual(q: MockQuestion): QuestionVisualSpec {
  const cleanStem = stripQuestionHeader(q.stemMarkdown || '');
  const opts = (q.options || []).map((o) => o.text).join(' ');
  const cleanKw = stripQuestionHeader(q.searchKeyword || '');
  const ans = stripQuestionHeader((q.answerMarkdown || '').slice(0, 320));

  // Restrict to rules matching this question's chapter so cross-chapter mismatches cannot occur
  const chapterRules = VISUAL_RULES.filter((r) => r.chapters.includes(q.chapterId));
  const candidates = chapterRules.length > 0 ? chapterRules : VISUAL_RULES;

  let bestRule: VisualRule | null = null;
  let bestScore = 0;

  for (const rule of candidates) {
    let sc = 0;
    for (const [pat, w] of rule.patterns) {
      let psc = 0;
      if (pat.test(cleanStem)) psc = w * 3;
      else if (pat.test(cleanKw)) psc = w * 2.2;
      else if (pat.test(opts)) psc = w * 1.4;
      else if (pat.test(ans)) psc = w;
      if (psc > sc) sc = psc;
    }
    if (sc > bestScore) {
      bestScore = sc;
      bestRule = rule;
    }
  }

  if (!bestRule || bestScore === 0) {
    const fallbackKind = CHAPTER_FALLBACK[q.chapterId] ?? 'ch11_gauss_radial';
    bestRule = RULE_BY_KIND[fallbackKind];
  }

  // Use header-stripped stem + options + answer for subMode extraction to avoid homework-title pollution
  const paramText = `${cleanStem} ${opts} ${ans}`;
  const { subMode, params } = extractQuestionParams(paramText, bestRule.kind, cleanStem);

  return {
    kind: bestRule.kind,
    title: bestRule.title,
    scenario: bestRule.scenario,
    sceneLabel: bestRule.sceneLabel,
    plotLabel: bestRule.plotLabel,
    subMode,
    params,
    coreFormula: bestRule.coreFormula,
    flow: bestRule.defaultFlow,
  };
}

/** Map a CramFormulaItem ID from examCramDataCore.ts directly to its interactive physics visual */
export function getFormulaVisualSpec(formulaId: string, chapterId: string): QuestionVisualSpec {
  const map: Record<string, { kind: PhysVisualKind; subMode: string }> = {
    'fm-ch11-coulomb': { kind: 'ch11_coulomb_superpos', subMode: 'ring' },
    'fm-ch11-dipole': { kind: 'ch11_coulomb_superpos', subMode: 'dipole' },
    'fm-ch11-ring-disk': { kind: 'ch11_coulomb_superpos', subMode: 'disk' },
    'fm-ch11-gauss': { kind: 'ch11_gauss_radial', subMode: 'solid' },
    'fm-ch11-potential': { kind: 'ch11_potential_grad', subMode: 'default' },
    'fm-ch11-work': { kind: 'ch11_potential_grad', subMode: 'default' },
    'fm-ch12-conductor': { kind: 'ch12_conductor_shield', subMode: 'shell' },
    'fm-ch12-dielectric': { kind: 'ch12_dielectric_cap', subMode: 'constQ' },
    'fm-ch12-capacitors': { kind: 'ch12_dielectric_cap', subMode: 'constU' },
    'fm-ch12-energy': { kind: 'ch12_dielectric_cap', subMode: 'constQ' },
    'fm-ch13-current': { kind: 'ch13_biotsavart_arc', subMode: 'default' },
    'fm-ch13-biotsavart': { kind: 'ch13_biotsavart_arc', subMode: 'default' },
    'fm-ch13-ampere': { kind: 'ch13_ampere_loop', subMode: 'cylinder' },
    'fm-ch13-lorentz': { kind: 'ch13_lorentz_orbit', subMode: 'default' },
    'fm-ch13-ampere-force': { kind: 'ch13_ampere_force_media', subMode: 'wire' },
    'fm-ch13-hall-media': { kind: 'ch13_hall_effect', subMode: 'ntype' },
    'fm-ch14-faraday': { kind: 'ch14_motional_rail', subMode: 'rail' },
    'fm-ch14-motional': { kind: 'ch14_motional_rail', subMode: 'rotate' },
    'fm-ch14-induced-e': { kind: 'ch14_vortex_efield', subMode: 'default' },
    'fm-ch14-inductance': { kind: 'ch14_inductance_rl', subMode: 'rl' },
    'fm-ch14-maxwell': { kind: 'ch14_maxwell_wave', subMode: 'emwave' },
    'fm-ch15-lorentz-tx': { kind: 'ch15_vel_doppler', subMode: 'velocity' },
    'fm-ch15-time-len': { kind: 'ch15_spacetime_lorentz', subMode: 'default' },
    'fm-ch15-energy': { kind: 'ch15_energy_momentum', subMode: 'default' },
    'fm-ch16-blackbody': { kind: 'ch16_blackbody_photo', subMode: 'blackbody' },
    'fm-ch16-photoelectric': { kind: 'ch16_blackbody_photo', subMode: 'photo' },
    'fm-ch16-compton': { kind: 'ch16_compton', subMode: 'default' },
    'fm-ch16-bohr': { kind: 'ch16_bohr_hydrogen', subMode: 'default' },
    'fm-ch16-debroglie': { kind: 'ch16_wave_uncertainty', subMode: 'debroglie' },
    'fm-ch16-well': { kind: 'ch16_well_tunnel_osc', subMode: 'well' },
    'fm-ch16-tunnel-osc': { kind: 'ch16_well_tunnel_osc', subMode: 'tunnel' },
    'fm-ch16-operators': { kind: 'ch16_operators_qnum', subMode: 'commutator' },
    'fm-ch16-degeneracy': { kind: 'ch16_operators_qnum', subMode: 'cone' },
    'fm-ch16-fermion-boson': { kind: 'ch16_operators_qnum', subMode: 'fermion' },
    'fm-ch17-laser-band': { kind: 'ch17_laser_band', subMode: 'band' },
  };
  const entry = map[formulaId] ?? {
    kind: CHAPTER_FALLBACK[chapterId] ?? 'ch11_gauss_radial',
    subMode: 'default',
  };
  const rule = RULE_BY_KIND[entry.kind];
  return {
    kind: entry.kind,
    title: rule.title,
    scenario: rule.scenario,
    sceneLabel: rule.sceneLabel,
    plotLabel: rule.plotLabel,
    subMode: entry.subMode,
    params: {},
    coreFormula: rule.coreFormula,
    flow: rule.defaultFlow,
  };
}
