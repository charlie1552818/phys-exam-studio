export type FormulaAtlasKind =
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
  | 'ch17_laser'
  | 'ch17_band';

export type QuantityTone = 'a' | 'b' | 'c' | 'd' | 'ink';

export interface FormulaQuantityItem {
  symbol: string;
  name: string;
  meaning: string;
  unit: string;
  tone: QuantityTone;
}

export interface FormulaAtlasEntry {
  kind: FormulaAtlasKind;
  title: string;
  formulaTex: string;
  diagramCaption: string;
  quantities: FormulaQuantityItem[];
}

export const FORMULA_ATLAS: Record<FormulaAtlasKind, FormulaAtlasEntry> = {
  ch11_coulomb_superpos: {
    kind: 'ch11_coulomb_superpos',
    title: '库仑定律与电荷元场强叠加物理量图解',
    formulaTex:
      '$\\vec{E} = \\displaystyle\\int \\dfrac{\\mathrm{d}q}{4\\pi\\varepsilon_0 r^2}\\hat{r}$，轴线分量 $E_x = \\displaystyle\\int \\mathrm{d}E\\cos\\theta$',
    diagramCaption: '源电荷元指向场点 P 的位矢、夹角与对称分量抵消示意',
    quantities: [
      { symbol: '$\\mathrm{d}q$', name: '电荷元', meaning: '带电体上截取的微小源电荷，线电荷取 $\\lambda\\,\\mathrm{d}l$', unit: '$\\mathrm{C}$', tone: 'a' },
      { symbol: '$r,\\,\\hat{r}$', name: '源点到场点位矢', meaning: '由电荷元 $\\mathrm{d}q$ 指向待求场点 $P$ 的距离与单位矢量', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$\\mathrm{d}\\vec{E}$', name: '元电场强度', meaning: '正电荷元产生的场强沿 $\\hat{r}$ 向外，负电荷元指向源点', unit: '$\\mathrm{N/C}$', tone: 'c' },
      { symbol: '$\\theta$', name: '投影夹角', meaning: '元场强 $\\mathrm{d}\\vec{E}$ 与对称轴 $x$ 的夹角，垂直分量对称抵消', unit: '$\\mathrm{rad}$', tone: 'd' },
      { symbol: '$\\varepsilon_0$', name: '真空电容率', meaning: '真空静电常数，数值为 $8.85\\times 10^{-12}$', unit: '$\\mathrm{C^2/(N\\cdot m^2)}$', tone: 'ink' },
    ],
  },
  ch11_gauss_radial: {
    kind: 'ch11_gauss_radial',
    title: '高斯定理对称高斯面物理量图解',
    formulaTex:
      '$\\displaystyle\\oint_S \\vec{E}\\cdot\\mathrm{d}\\vec{S} = \\dfrac{1}{\\varepsilon_0}\\sum q_{\\text{内}}$，球面通量 $\\Phi_e = E\\cdot 4\\pi r^2$',
    diagramCaption: '半径 r 的同心闭合高斯面、外法线面元与内外电荷划分',
    quantities: [
      { symbol: '$S,\\,r$', name: '闭合高斯面与半径', meaning: '按带电体对称性构造的虚构闭合曲面，半径为场点到中心距离', unit: '$\\mathrm{m^2,\\,m}$', tone: 'b' },
      { symbol: '$\\mathrm{d}\\vec{S}$', name: '外法线面元矢量', meaning: '闭合面上任一小面积元，方向恒垂直曲面指向外侧', unit: '$\\mathrm{m^2}$', tone: 'd' },
      { symbol: '$\\vec{E}$', name: '高斯面上场强', meaning: '由高斯面内外全部电荷共同激发，对称面上大小处处相等', unit: '$\\mathrm{V/m}$', tone: 'c' },
      { symbol: '$q_{\\text{内}}$', name: '面内净电荷', meaning: '严格位于高斯面 $S$ 包围区域内部的电荷代数和，外部电荷通量相互抵消', unit: '$\\mathrm{C}$', tone: 'a' },
    ],
  },
  ch11_cavity_flux: {
    kind: 'ch11_cavity_flux',
    title: '割补叠加与偏心球腔物理量图解',
    formulaTex:
      '$\\vec{E}_{\\text{腔}} = \\vec{E}_{+} + \\vec{E}_{-} = \\dfrac{\\rho\\vec{a}}{3\\varepsilon_0}$，顶角单面通量 $\\Phi = \\dfrac{q}{24\\varepsilon_0}$',
    diagramCaption: '满球与负密度补偿球叠加，中心连线矢量 a 决定腔内匀强场',
    quantities: [
      { symbol: '$\\rho$', name: '体电荷密度', meaning: '实心带电球均匀分布的电荷体密度，挖空区用 $-\\rho$ 补偿', unit: '$\\mathrm{C/m^3}$', tone: 'a' },
      { symbol: '$\\vec{a}$', name: '球心连线矢量', meaning: '由大球球心 $O_1$ 指向球腔球心 $O_2$ 的定常位移矢量 $\\vec{r}_1 - \\vec{r}_2$', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$\\vec{r}_1,\\,\\vec{r}_2$', name: '场点相对位矢', meaning: '分别由 $O_1$ 和 $O_2$ 指向腔内任意点 $P$ 的位矢', unit: '$\\mathrm{m}$', tone: 'd' },
      { symbol: '$\\vec{E}_{\\text{腔}}$', name: '腔内合场强', meaning: '大小与方向在球腔内处处均匀，与矢量 $\\vec{a}$ 同向', unit: '$\\mathrm{V/m}$', tone: 'c' },
    ],
  },
  ch11_potential_grad: {
    kind: 'ch11_potential_grad',
    title: '电势差、电势梯度与电场力做功物理量图解',
    formulaTex:
      '$U_a - U_b = \\displaystyle\\int_a^b \\vec{E}\\cdot\\mathrm{d}\\vec{l}$，$\\vec{E} = -\\nabla U = -\\dfrac{\\partial U}{\\partial n}\\hat{n}$，$A_{ab} = q(U_a - U_b)$',
    diagramCaption: '电场线垂直穿过等势面并指向电势降低方向，路径微元与法向间距对照',
    quantities: [
      { symbol: '$U_a,\\,U_b$', name: '两点电势', meaning: '相对零势参考点的单位正电荷电势能，等势面上各点电势相等', unit: '$\\mathrm{V}$', tone: 'b' },
      { symbol: '$\\vec{E}$', name: '电场强度', meaning: '垂直于等势面，始终由高电势等势面指向低电势等势面', unit: '$\\mathrm{V/m}$', tone: 'c' },
      { symbol: '$\\mathrm{d}\\vec{l}$', name: '积分路径微元', meaning: '从起点 $a$ 沿任一路径指向终点 $b$ 的位移元，积分结果与路径无关', unit: '$\\mathrm{m}$', tone: 'a' },
      { symbol: '$\\mathrm{d}n$', name: '等势面法向距离', meaning: '相邻两等势面沿电势升高方向的垂直间距，等势面越密场强越大', unit: '$\\mathrm{m}$', tone: 'd' },
    ],
  },
  ch12_conductor_shield: {
    kind: 'ch12_conductor_shield',
    title: '导体静电平衡与空腔屏蔽物理量图解',
    formulaTex:
      '导体内 $\\vec{E}_{\\text{内}} = 0$，外表面近旁 $E = \\dfrac{\\sigma}{\\varepsilon_0}$，$q_{\\text{内壁}} = -q$，$q_{\\text{外壁}} = Q + q$',
    diagramCaption: '空腔导体内外表面感应电荷分布、等势区与表面扁柱高斯面',
    quantities: [
      { symbol: '$q$', name: '腔内源电荷', meaning: '置于导体空腔内部的点电荷或带电体电量', unit: '$\\mathrm{C}$', tone: 'a' },
      { symbol: '$q_{\\text{内壁}}$', name: '内表面感应电荷', meaning: '由导体体内闭合高斯面零通量决定，恒等于 $-q$', unit: '$\\mathrm{C}$', tone: 'b' },
      { symbol: '$q_{\\text{外壁}}$', name: '外表面电荷', meaning: '孤立时按电荷守恒等于 $Q+q$，接地时外表面电势归零并屏蔽外部影响', unit: '$\\mathrm{C}$', tone: 'd' },
      { symbol: '$\\sigma,\\,E$', name: '表面电荷密度与场强', meaning: '紧贴导体外表面的场强垂直表面，大小为 $\\sigma/\\varepsilon_0$', unit: '$\\mathrm{C/m^2,\\,V/m}$', tone: 'c' },
    ],
  },
  ch12_dielectric_cap: {
    kind: 'ch12_dielectric_cap',
    title: '电位移矢量、电介质极化与电容储能物理量图解',
    formulaTex:
      '$\\displaystyle\\oint_S \\vec{D}\\cdot\\mathrm{d}\\vec{S} = \\sum q_0$，$\\vec{D} = \\varepsilon_0\\varepsilon_r\\vec{E}$，$C = \\dfrac{\\varepsilon_0\\varepsilon_r S}{d}$，$w_e = \\dfrac{1}{2}\\vec{D}\\cdot\\vec{E}$',
    diagramCaption: '平行板自由电荷、介质表面极化束缚电荷及场矢量削弱关系',
    quantities: [
      { symbol: '$q_0,\\,\\sigma_0$', name: '自由电荷与面密度', meaning: '导体极板上传导来的自由电荷，直接决定电位移矢量 $\\vec{D}$ 的通量', unit: '$\\mathrm{C,\\,C/m^2}$', tone: 'a' },
      { symbol: '$q\',\\,\\sigma\'$', name: '极化束缚电荷', meaning: '介质表面因电偶极子取向出现的异号束缚电荷，激发反向附加场 $\\vec{E}\'$', unit: '$\\mathrm{C,\\,C/m^2}$', tone: 'd' },
      { symbol: '$\\vec{D},\\,\\vec{E}$', name: '电位移与合场强', meaning: '介质内合场强削弱为 $\\vec{E}=\\vec{D}/(\\varepsilon_0\\varepsilon_r)$，能量密度 $w_e=\\frac{1}{2}DE$', unit: '$\\mathrm{C/m^2,\\,V/m}$', tone: 'c' },
      { symbol: '$S,\\,d,\\,\\varepsilon_r$', name: '面积、间距与介电常数', meaning: '极板正对面积 $S$、极板间距 $d$ 与介质相对介电常数 $\\varepsilon_r$', unit: '$\\mathrm{m^2,\\,m,\\,1}$', tone: 'b' },
    ],
  },
  ch13_biotsavart_arc: {
    kind: 'ch13_biotsavart_arc',
    title: '毕奥-萨伐尔定律与载流直段圆弧物理量图解',
    formulaTex:
      '$\\mathrm{d}\\vec{B} = \\dfrac{\\mu_0 I\\,\\mathrm{d}\\vec{l}\\times\\hat{r}}{4\\pi r^2}$，$B_{\\text{直}} = \\dfrac{\\mu_0 I}{4\\pi d}(\\cos\\theta_1 - \\cos\\theta_2)$，$B_{\\text{弧}} = \\dfrac{\\mu_0 I\\theta}{4\\pi R}$',
    diagramCaption: '左图示电流元到场点位矢与叉乘方向，右图示直导线起止角及圆弧张角',
    quantities: [
      { symbol: '$I\\,\\mathrm{d}\\vec{l}$', name: '电流元', meaning: '沿导线电流方向的微小矢量元，其延长线经过场点时磁感贡献为零', unit: '$\\mathrm{A\\cdot m}$', tone: 'a' },
      { symbol: '$r,\\,\\hat{r}$', name: '源到场点位矢', meaning: '由电流元指向待求磁场点 $P$ 的距离和单位矢量', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$d,\\,\\theta_1,\\,\\theta_2$', name: '垂距与起止夹角', meaning: '场点 $P$ 到直导线所在直线的垂直距离 $d$，以及两端连线与电流正方向的夹角', unit: '$\\mathrm{m,\\,rad}$', tone: 'd' },
      { symbol: '$R,\\,\\theta,\\,\\mathrm{d}\\vec{B}$', name: '圆弧半径、张角与磁场', meaning: '圆弧半径 $R$、圆心角 $\\theta$，磁场方向由右手螺旋判定进出纸面', unit: '$\\mathrm{m,\\,rad,\\,T}$', tone: 'c' },
    ],
  },
  ch13_ampere_loop: {
    kind: 'ch13_ampere_loop',
    title: '安培环路定理与右手判号物理量图解',
    formulaTex:
      '$\\displaystyle\\oint_L \\vec{B}\\cdot\\mathrm{d}\\vec{l} = \\mu_0\\sum I_{\\text{内}}$，介质中 $\\displaystyle\\oint_L \\vec{H}\\cdot\\mathrm{d}\\vec{l} = \\sum I_0$',
    diagramCaption: '闭合积分环路绕向、右手螺旋判正负电流及内外电流区分',
    quantities: [
      { symbol: '$L,\\,\\mathrm{d}\\vec{l}$', name: '有向闭合环路与线元', meaning: '围绕对称轴选取的闭合路径，线元沿规定的环路绕行切向', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$I_{\\text{内}}$', name: '环路内净电流', meaning: '穿过以 $L$ 为周界的任意曲面的电流代数和，与右手螺旋同向取正、反向取负', unit: '$\\mathrm{A}$', tone: 'a' },
      { symbol: '$I_{\\text{外}}$', name: '环路外电流', meaning: '位于环路外部的电流会改变环路上各点 $\\vec{B}$，对整圈环流的净贡献为零', unit: '$\\mathrm{A}$', tone: 'd' },
      { symbol: '$\\vec{B},\\,\\vec{H}$', name: '磁感强度与磁场强度', meaning: '在圆柱或螺线管对称环路上沿切向处处等值，有磁介质时用 $\\vec{H}$ 只计传导电流 $I_0$', unit: '$\\mathrm{T,\\,A/m}$', tone: 'c' },
    ],
  },
  ch13_lorentz_orbit: {
    kind: 'ch13_lorentz_orbit',
    title: '洛伦兹力回旋轨道与螺旋线物理量图解',
    formulaTex:
      '$\\vec{F} = q\\vec{v}\\times\\vec{B}$，$R = \\dfrac{mv_\\perp}{|q|B}$，$T = \\dfrac{2\\pi m}{|q|B}$，$h = v_\\parallel T$',
    diagramCaption: '带电粒子在垂直磁场中的回旋半径与斜入射螺旋螺距示意',
    quantities: [
      { symbol: '$q,\\,m$', name: '粒子电荷与质量', meaning: '正负电荷决定 $\\vec{v}\\times\\vec{B}$ 受力偏转方向，荷质比 $|q|/m$ 决定回旋快慢', unit: '$\\mathrm{C,\\,kg}$', tone: 'a' },
      { symbol: '$v_\\perp,\\,v_\\parallel$', name: '垂直与平行分速度', meaning: '垂直于 $\\vec{B}$ 的分速度形成圆周运动，平行分速度匀速前进形成螺距', unit: '$\\mathrm{m/s}$', tone: 'b' },
      { symbol: '$\\vec{F}_m$', name: '洛伦兹力', meaning: '始终垂直于速度 $\\vec{v}$ 与磁场 $\\vec{B}$，充当向心力且保持粒子速率不变', unit: '$\\mathrm{N}$', tone: 'c' },
      { symbol: '$R,\\,h$', name: '回旋半径与螺距', meaning: '轨道半径 $R$ 正比于 $v_\\perp$，每转一圈沿磁场前进一个螺距 $h$', unit: '$\\mathrm{m}$', tone: 'd' },
    ],
  },
  ch13_hall_effect: {
    kind: 'ch13_hall_effect',
    title: '霍尔效应三维几何尺寸与横向平衡物理量图解',
    formulaTex:
      '$U_H = R_H\\dfrac{IB}{d} = \\dfrac{IB}{nqd}$，$q v_d B = q E_H = q\\dfrac{U_H}{b}$',
    diagramCaption: '载流薄片中电流方向、沿磁场厚度 d、横向宽度 b 与霍尔电势差极性',
    quantities: [
      { symbol: '$d$', name: '沿磁场方向厚度', meaning: '薄片平行于磁场 $\\vec{B}$ 的几何厚度，直接出现在分母 $U_H = IB/(nqd)$ 中', unit: '$\\mathrm{m}$', tone: 'd' },
      { symbol: '$b$', name: '横向极板间距', meaning: '垂直于电流 $I$ 与磁场 $\\vec{B}$ 的薄片宽度，霍尔电压 $U_H = E_H b$ 测于此两侧', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$I,\\,\\vec{v}_d$', name: '电流与漂移速度', meaning: '电流强度 $I = n|q|v_d bd$，电子漂移方向与电流方向相反，空穴与电流同向', unit: '$\\mathrm{A,\\,m/s}$', tone: 'a' },
      { symbol: '$\\vec{B},\\,U_H$', name: '外磁场与霍尔电压', meaning: '垂直薄片的外磁场使载流子侧向偏转，达稳态时横向电场力与洛伦兹力平衡', unit: '$\\mathrm{T,\\,V}$', tone: 'c' },
    ],
  },
  ch13_ampere_force_media: {
    kind: 'ch13_ampere_force_media',
    title: '安培力等效弦长与载流线圈磁力矩物理量图解',
    formulaTex:
      '$\\vec{F} = I\\vec{L}_{\\text{弦}}\\times\\vec{B}$，$\\vec{p}_m = NIS\\hat{n}$，$\\vec{M} = \\vec{p}_m\\times\\vec{B}$',
    diagramCaption: '左图示弯曲载流导线端点弦长矢量，右图示线圈磁矩法线与磁场夹角',
    quantities: [
      { symbol: '$\\vec{L}_{\\text{弦}}$', name: '首尾等效弦矢量', meaning: '匀强磁场中由弯曲导线电流起点指向终点的直线矢量', unit: '$\\mathrm{m}$', tone: 'a' },
      { symbol: '$\\vec{F}$', name: '安培力', meaning: '垂直于导线弦矢量与磁场平面，闭合线圈在匀强磁场中所受合安培力为零', unit: '$\\mathrm{N}$', tone: 'c' },
      { symbol: '$\\vec{p}_m$', name: '线圈磁矩', meaning: '大小为匝数、电流与面积乘积 $NIS$，方向由电流绕向按右手螺旋指向法向 $\\hat{n}$', unit: '$\\mathrm{A\\cdot m^2}$', tone: 'b' },
      { symbol: '$\\theta,\\,\\vec{M}$', name: '磁矩夹角与磁力矩', meaning: '$\\theta$ 为 $\\vec{p}_m$ 与 $\\vec{B}$ 的夹角，磁力矩大小为 $p_m B\\sin\\theta$ 并使 $\\vec{p}_m$ 转向 $\\vec{B}$', unit: '$\\mathrm{rad,\\,N\\cdot m}$', tone: 'd' },
    ],
  },
  ch14_motional_rail: {
    kind: 'ch14_motional_rail',
    title: '动生电动势切割磁场与极性判定物理量图解',
    formulaTex:
      '$\\varepsilon = \\displaystyle\\int_a^b (\\vec{v}\\times\\vec{B})\\cdot\\mathrm{d}\\vec{l}$，平动 $BLv$，绕端转动 $\\dfrac{1}{2}B\\omega L^2$',
    diagramCaption: '滑轨平动与绕端转动切割中速度、磁场、非静电力与高电势端对应关系',
    quantities: [
      { symbol: '$\\vec{v},\\,\\omega$', name: '平动速度与角速度', meaning: '导体线元切割磁感线的瞬时速度，绕端转动时距轴 $r$ 处线速度为 $\\omega r$', unit: '$\\mathrm{m/s,\\,rad/s}$', tone: 'a' },
      { symbol: '$\\vec{B}$', name: '磁感应强度', meaning: '垂直穿过导轨或转动平面的外磁场，只有垂直于 $\\vec{v}$ 与 $\\mathrm{d}\\vec{l}$ 的分量贡献动生电动势', unit: '$\\mathrm{T}$', tone: 'b' },
      { symbol: '$\\vec{v}\\times\\vec{B}$', name: '单位正电荷非静电力', meaning: '方向由右手定则确定，指向导体棒内部的电源正极高电势端', unit: '$\\mathrm{V/m}$', tone: 'c' },
      { symbol: '$L,\\,\\mathrm{d}\\vec{l}$', name: '棒长与线元', meaning: '沿导体棒由低电势端积向高电势端的长度微元，闭合后感应电流受反向安培阻力', unit: '$\\mathrm{m}$', tone: 'd' },
    ],
  },
  ch14_vortex_efield: {
    kind: 'ch14_vortex_efield',
    title: '变化磁场激发涡旋感生电场物理量图解',
    formulaTex:
      '$\\displaystyle\\oint_L \\vec{E}_i\\cdot\\mathrm{d}\\vec{l} = -\\dfrac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$，柱内 $E_i = \\dfrac{r}{2}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$，柱外 $E_i = \\dfrac{R^2}{2r}\\left|\\dfrac{\\mathrm{d}B}{\\mathrm{d}t}\\right|$',
    diagramCaption: '半径 R 的圆柱变磁场区与内外同心闭合涡旋感生电场线',
    quantities: [
      { symbol: '$R$', name: '磁场圆柱半径', meaning: '存在变化磁场的圆柱区域外周半径，决定柱外环路所围最大有效面积 $\\pi R^2$', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$r$', name: '场点到轴距离', meaning: '同心圆形感生环路的半径，$r<R$ 时有效面积为 $\\pi r^2$，$r>R$ 时锁定为 $\\pi R^2$', unit: '$\\mathrm{m}$', tone: 'd' },
      { symbol: '$\\mathrm{d}B/\\mathrm{d}t$', name: '磁场时间变化率', meaning: '磁场增强或减弱的速率，依据楞次定律决定涡旋电场线的顺逆时针绕向', unit: '$\\mathrm{T/s}$', tone: 'a' },
      { symbol: '$\\vec{E}_i$', name: '涡旋感生电场', meaning: '闭合连续的涡旋电场线，切向分布于同心圆上，导体棒置于其中产生感生电动势', unit: '$\\mathrm{V/m}$', tone: 'c' },
    ],
  },
  ch14_inductance_rl: {
    kind: 'ch14_inductance_rl',
    title: '自感、互感磁链耦合与磁场能量物理量图解',
    formulaTex:
      '$L = \\dfrac{\\Psi}{I} = \\mu n^2 V$，$M = \\dfrac{\\Psi_{21}}{I_1}$，$W_m = \\dfrac{1}{2}LI^2$，$w_m = \\dfrac{B^2}{2\\mu}$',
    diagramCaption: '密绕螺线管长度、截面积、共轴副线圈互感磁链与管内磁能存储区',
    quantities: [
      { symbol: '$N,\\,l,\\,n$', name: '总匝数、长度与匝密度', meaning: '密绕长直螺线管单位长度匝数 $n = N/l$，管内匀强磁场 $B = \\mu n I$', unit: '$\\mathrm{1,\\,m,\\,m^{-1}}$', tone: 'b' },
      { symbol: '$S,\\,V$', name: '截面积与管内体积', meaning: '横截面积 $S$ 决定单匝磁通 $\\Phi = BS$，磁能分布在体积 $V = Sl$ 的磁场空间内', unit: '$\\mathrm{m^2,\\,m^3}$', tone: 'd' },
      { symbol: '$I_1,\\,\\Psi_{21}$', name: '施感电流与互感磁链', meaning: '线圈 1 通入电流 $I_1$ 在线圈 2 全部 $N_2$ 匝中交链的总磁通 $\\Psi_{21} = N_2\\Phi_{21}$', unit: '$\\mathrm{A,\\,Wb}$', tone: 'a' },
      { symbol: '$L,\\,M,\\,w_m$', name: '自感、互感与磁能密度', meaning: '只取决于线圈几何尺寸、匝数、相对位置和磁介质磁导率 $\\mu$', unit: '$\\mathrm{H,\\,H,\\,J/m^3}$', tone: 'c' },
    ],
  },
  ch14_maxwell_wave: {
    kind: 'ch14_maxwell_wave',
    title: '位移电流与平面电磁波正交物理量图解',
    formulaTex:
      '$I_d = \\dfrac{\\mathrm{d}\\Phi_D}{\\mathrm{d}t}$，$\\vec{E}\\perp\\vec{B}\\perp\\vec{c}$，$E = cB$，$\\vec{S} = \\vec{E}\\times\\vec{H}$',
    diagramCaption: '左图示充电电容极板间位移电流，右图示电磁波 E、B、波速与能流右手正交',
    quantities: [
      { symbol: '$I_c,\\,I_d$', name: '传导电流与位移电流', meaning: '导线上为电荷移动的传导电流 $I_c$，极板间变化电位移通量构成等效位移电流 $I_d$', unit: '$\\mathrm{A}$', tone: 'a' },
      { symbol: '$\\vec{E}$', name: '电磁波电场矢量', meaning: '垂直于传播方向作简谐振动，与磁场 $\\vec{B}$ 同相位', unit: '$\\mathrm{V/m}$', tone: 'c' },
      { symbol: '$\\vec{B},\\,\\vec{H}$', name: '电磁波磁场矢量', meaning: '同时垂直于 $\\vec{E}$ 与传播方向，真空中幅值满足 $E = cB$', unit: '$\\mathrm{T,\\,A/m}$', tone: 'b' },
      { symbol: '$\\vec{S},\\,\\vec{c}$', name: '坡印廷能流与波速', meaning: '能流密度 $\\vec{S} = \\vec{E}\\times\\vec{H}$ 沿电磁波传播方向，指向能量传输方向', unit: '$\\mathrm{W/m^2,\\,m/s}$', tone: 'd' },
    ],
  },
  ch15_spacetime_lorentz: {
    kind: 'ch15_spacetime_lorentz',
    title: '长度收缩与时间膨胀惯性系物理量图解',
    formulaTex:
      '$\\gamma = \\dfrac{1}{\\sqrt{1-v^2/c^2}}$，$l = \\dfrac{l_0}{\\gamma}$，$\\Delta t = \\gamma\\,\\Delta\\tau$',
    diagramCaption: '静止系 S 与高速运动系 S\' 对照，展示沿运动方向收缩、横向不变与光钟原时',
    quantities: [
      { symbol: '$v$', name: '惯性系相对速率', meaning: '$S\'$ 系相对 $S$ 系沿 $x$ 轴匀速直线运动的速率，比值 $\\beta = v/c$', unit: '$\\mathrm{m/s}$', tone: 'a' },
      { symbol: '$l_0,\\,l$', name: '原长与测量长度', meaning: '$l_0$ 为尺子静止所在系测得的固有长度，运动系同时测得沿运动方向缩短为 $l = l_0/\\gamma$', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$\\Delta\\tau,\\,\\Delta t$', name: '原时与膨胀时间', meaning: '$\\Delta\\tau$ 为同一地点发生两事件的时间间隔，异地两只钟测得的时间拉长为 $\\Delta t = \\gamma\\Delta\\tau$', unit: '$\\mathrm{s}$', tone: 'c' },
      { symbol: '$h_0$', name: '横向尺寸', meaning: '垂直于相对运动方向的杆长或宽度在两惯性系中保持完全相等', unit: '$\\mathrm{m}$', tone: 'd' },
    ],
  },
  ch15_vel_doppler: {
    kind: 'ch15_vel_doppler',
    title: '洛伦兹速度变换与相对论多普勒物理量图解',
    formulaTex:
      '$u_x = \\dfrac{u_x\' + v}{1 + u_x\'v/c^2}$，纵向频移 $\\nu = \\nu_0\\sqrt{\\dfrac{1\\pm\\beta}{1\\mp\\beta}}$',
    diagramCaption: '双惯性系粒子速度叠加与高速光源波前疏密变化示意',
    quantities: [
      { symbol: '$v$', name: '牵连参考系速度', meaning: '$S\'$ 系相对地面 $S$ 系的沿 $x$ 轴运动速度，带正负方向', unit: '$\\mathrm{m/s}$', tone: 'a' },
      { symbol: '$u_x\'$', name: '相对速度', meaning: '粒子或飞船在 $S\'$ 系中测得的沿 $x\'$ 方向速度分量', unit: '$\\mathrm{m/s}$', tone: 'b' },
      { symbol: '$u_x$', name: '合成绝对速度', meaning: '地面 $S$ 系测得的粒子合成速度，恒受真空光速 $c$ 上限约束', unit: '$\\mathrm{m/s}$', tone: 'c' },
      { symbol: '$\\nu_0,\\,\\nu$', name: '固有频率与接收频率', meaning: '光源静止系发出的固有频率 $\\nu_0$ 与观测者接收到的蓝移或红移频率 $\\nu$', unit: '$\\mathrm{Hz}$', tone: 'd' },
    ],
  },
  ch15_energy_momentum: {
    kind: 'ch15_energy_momentum',
    title: '相对论质能方程与能量动量三角形物理量图解',
    formulaTex:
      '$m = \\gamma m_0$，$E = \\gamma m_0 c^2 = E_0 + E_k$，$E^2 = (pc)^2 + (m_0 c^2)^2$',
    diagramCaption: '以静能和动量项为直角边、总能量为斜边的相对论能量动量几何三角形',
    quantities: [
      { symbol: '$m_0,\\,E_0$', name: '静止质量与静能', meaning: '粒子静止时的固有质量 $m_0$，对应底边静能 $E_0 = m_0 c^2$', unit: '$\\mathrm{kg,\\,J}$', tone: 'b' },
      { symbol: '$p,\\,pc$', name: '相对论动量与动量能', meaning: '高速粒子动量 $p = \\gamma m_0 v$，竖直直角边 $pc$ 度量运动携带的动量能量', unit: '$\\mathrm{kg\\cdot m/s,\\,J}$', tone: 'a' },
      { symbol: '$E$', name: '相对论总能量', meaning: '三角形斜边 $E = \\gamma m_0 c^2$，包含静能与相对论动能之和', unit: '$\\mathrm{J,\\,MeV}$', tone: 'c' },
      { symbol: '$E_k$', name: '相对论动能', meaning: '总能量减去静能 $E_k = (\\gamma - 1)m_0 c^2$，等于外力将粒子从静止加速所做的功', unit: '$\\mathrm{J,\\,MeV}$', tone: 'd' },
    ],
  },
  ch16_blackbody_photo: {
    kind: 'ch16_blackbody_photo',
    title: '光电效应实验光路与遏止电压物理量图解',
    formulaTex:
      '$h\\nu = E_{k,\\max} + W_0 = eU_a + h\\nu_0$，$M_B = \\sigma T^4$，$\\lambda_m T = b$',
    diagramCaption: '左图示光子入射金属阴极逸出光电子及反向遏止电压，右图示最大初动能频率直线',
    quantities: [
      { symbol: '$h\\nu$', name: '入射光子能量', meaning: '频率为 $\\nu$ 或波长为 $\\lambda$ 的单个光子携带能量 $hc/\\lambda$', unit: '$\\mathrm{J,\\,eV}$', tone: 'a' },
      { symbol: '$W_0,\\,\\nu_0$', name: '逸出功与截止频率', meaning: '电子挣脱金属表面束缚所需的最小功，决定红限频率 $\\nu_0 = W_0/h$', unit: '$\\mathrm{eV,\\,Hz}$', tone: 'd' },
      { symbol: '$E_{k,\\max}$', name: '最大初动能', meaning: '表面最易逸出的光电子飞离阴极时拥有的最大动能，随 $\\nu$ 线性增长', unit: '$\\mathrm{eV,\\,J}$', tone: 'c' },
      { symbol: '$U_a$', name: '遏止电压', meaning: '恰好使光电流降为零的反向阻滞电压，满足 $eU_a = E_{k,\\max}$', unit: '$\\mathrm{V}$', tone: 'b' },
    ],
  },
  ch16_compton: {
    kind: 'ch16_compton',
    title: '康普顿散射光子与电子碰撞物理量图解',
    formulaTex:
      '$\\Delta\\lambda = \\lambda - \\lambda_0 = \\lambda_C(1 - \\cos\\varphi)$，$\\lambda_C = \\dfrac{h}{m_0 c} \\approx 2.426\\,\\mathrm{pm}$',
    diagramCaption: '入射 X 射线光子撞击静止自由电子，标注光子散射角 φ 与电子反冲角 θ',
    quantities: [
      { symbol: '$\\lambda_0,\\,\\vec{p}_0$', name: '入射光子波长与动量', meaning: '沿水平方向入射的高频光子，动量大小 $p_0 = h/\\lambda_0$', unit: '$\\mathrm{pm,\\,kg\\cdot m/s}$', tone: 'a' },
      { symbol: '$\\lambda,\\,\\varphi$', name: '散射波长与散射角', meaning: '碰撞后散射光子偏离原入射方向的夹角 $\\varphi$，波长增大 $\\Delta\\lambda$', unit: '$\\mathrm{pm,\\,rad}$', tone: 'c' },
      { symbol: '$m_0$', name: '静止自由电子', meaning: '碰撞前静止的轻原子外层弱束缚电子，质量 $m_0$ 决定康普顿波长 $\\lambda_C$', unit: '$\\mathrm{kg}$', tone: 'b' },
      { symbol: '$\\vec{p}_e,\\,\\theta$', name: '反冲电子动量与反冲角', meaning: '吸收光子损失能量后朝下方斜向飞出的电子，夹角为 $\\theta$', unit: '$\\mathrm{kg\\cdot m/s,\\,rad}$', tone: 'd' },
    ],
  },
  ch16_bohr_hydrogen: {
    kind: 'ch16_bohr_hydrogen',
    title: '玻尔氢原子定态轨道与能级跃迁物理量图解',
    formulaTex:
      '$r_n = n^2 r_1$，$E_n = -\\dfrac{13.6}{n^2}\\,\\mathrm{eV}$，$\\dfrac{1}{\\lambda} = R_H\\left(\\dfrac{1}{k^2} - \\dfrac{1}{n^2}\\right)$',
    diagramCaption: '氢原子分立能级阶梯、三大谱线系落点与定态量子轨道半径',
    quantities: [
      { symbol: '$n,\\,k$', name: '初末态主量子数', meaning: '高能级 $n$ 向低能级 $k$ 跃迁辐射光子，基态 $k=1$，电离态对应 $n\\to\\infty$', unit: '$1$', tone: 'b' },
      { symbol: '$E_n$', name: '定态能级能量', meaning: '氢原子第 $n$ 定态总能量为负值，基态能量 $E_1 = -13.6\\,\\mathrm{eV}$', unit: '$\\mathrm{eV}$', tone: 'c' },
      { symbol: '$h\\nu,\\,\\lambda$', name: '跃迁光子能量与波长', meaning: '满足频率条件 $h\\nu = hc/\\lambda = E_n - E_k$，分别落在赖曼、巴耳末或帕邢系', unit: '$\\mathrm{eV,\\,nm}$', tone: 'a' },
      { symbol: '$r_n$', name: '定态轨道半径', meaning: '第 $n$ 条玻尔轨道半径按 $n^2$ 增长，第一玻尔半径 $r_1 = 0.0529\\,\\mathrm{nm}$', unit: '$\\mathrm{nm}$', tone: 'd' },
    ],
  },
  ch16_wave_uncertainty: {
    kind: 'ch16_wave_uncertainty',
    title: '德布罗意物质波与单缝不确定关系物理量图解',
    formulaTex:
      '$\\lambda = \\dfrac{h}{p}$，$\\Delta x\\cdot\\Delta p_x \\ge \\dfrac{\\hbar}{2}$，$\\Delta E\\cdot\\Delta t \\ge \\dfrac{\\hbar}{2}$',
    diagramCaption: '粒子束通过宽度为 Δx 的单缝产生衍射展开，直观体现位置与横向动量相互制约',
    quantities: [
      { symbol: '$\\lambda,\\,p$', name: '物质波波长与动量', meaning: '运动粒子具有波动性，低速时 $p = \\sqrt{2mE_k}$，高速时用相对论动量', unit: '$\\mathrm{m,\\,kg\\cdot m/s}$', tone: 'a' },
      { symbol: '$\\Delta x$', name: '位置不确定度', meaning: '粒子被单缝或势阱限制的空间宽度，缝越窄则位置越精确', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$\\Delta p_x$', name: '横向动量不确定度', meaning: '衍射主极大半角 $\\theta$ 对应的横向动量展宽 $p\\sin\\theta$，缝越窄则展宽越大', unit: '$\\mathrm{kg\\cdot m/s}$', tone: 'c' },
      { symbol: '$\\Delta E,\\,\\Delta t$', name: '能级宽度与寿命', meaning: '激发态停留寿命 $\\Delta t$ 越短，对应的能级自然宽度 $\\Delta E$ 越宽', unit: '$\\mathrm{eV,\\,s}$', tone: 'd' },
    ],
  },
  ch16_well_tunnel_osc: {
    kind: 'ch16_well_tunnel_osc',
    title: '一维无限深势阱波函数与势垒隧穿物理量图解',
    formulaTex:
      '$\\psi_n(x) = \\sqrt{\\dfrac{2}{a}}\\sin\\dfrac{n\\pi x}{a}$，$E_n = \\dfrac{n^2 h^2}{8ma^2}$，$P = \\displaystyle\\int_{x_1}^{x_2}|\\psi(x)|^2\\mathrm{d}x$',
    diagramCaption: '左图示势阱宽度 a 内驻波波函数与概率密度积分区间，右图示势垒内指数衰减隧穿',
    quantities: [
      { symbol: '$a$', name: '势阱或势垒宽度', meaning: '粒子受限区域 $[0,a]$ 的几何宽度，决定驻波半波长整数倍条件', unit: '$\\mathrm{m}$', tone: 'b' },
      { symbol: '$\\psi_n(x)$', name: '定态波函数', meaning: '满足单值、有限、连续与两壁为零条件，节点数为 $n-1$', unit: '$\\mathrm{m^{-1/2}}$', tone: 'a' },
      { symbol: '$|\\psi(x)|^2$', name: '概率密度', meaning: '曲线在区间 $[x_1, x_2]$ 下方的阴影面积即粒子出现在该区间的概率 $P$', unit: '$\\mathrm{m^{-1}}$', tone: 'c' },
      { symbol: '$U_0,\\,E$', name: '势垒高度与粒子能量', meaning: '势垒高度 $U_0 > E$ 时波函数在垒内按 $\\mathrm{e}^{-\\kappa x}$ 衰减并有非零透射概率', unit: '$\\mathrm{eV}$', tone: 'd' },
    ],
  },
  ch16_operators_qnum: {
    kind: 'ch16_operators_qnum',
    title: '算符对易、角动量空间量子化与四个量子数物理量图解',
    formulaTex:
      '$[\\hat{x},\\hat{p}_x] = \\mathrm{i}\\hbar$，$L = \\sqrt{l(l+1)}\\hbar$，$L_z = m_l\\hbar$，$S_z = m_s\\hbar$',
    diagramCaption: '角动量矢量绕外场 z 轴进动形成分立空间取向锥面及四个量子数取值范围',
    quantities: [
      { symbol: '$n$', name: '主量子数', meaning: '取正整数 $1,2,3,\\dots$，决定氢原子能级能量和电子壳层', unit: '$1$', tone: 'ink' },
      { symbol: '$l,\\,L$', name: '角量子数与角动量大小', meaning: '取 $0,1,\\dots,n-1$，对应圆锥母线长度 $L = \\sqrt{l(l+1)}\\hbar$', unit: '$1,\\,\\mathrm{J\\cdot s}$', tone: 'b' },
      { symbol: '$m_l,\\,L_z$', name: '磁量子数与 z 轴投影', meaning: '取 $-l,\\dots,0,\\dots,+l$ 共 $2l+1$ 个分立投影值，体现空间量子化', unit: '$1,\\,\\mathrm{J\\cdot s}$', tone: 'c' },
      { symbol: '$m_s,\\,[\\hat{x},\\hat{p}_x]$', name: '自旋投影与正则对易子', meaning: '电子自旋磁量子数取 $\\pm\\frac{1}{2}$，坐标与动量不对易且测量精度相互制约', unit: '$1,\\,\\mathrm{J\\cdot s}$', tone: 'a' },
    ],
  },
  ch17_laser: {
    kind: 'ch17_laser',
    title: '激光三要素、粒子数反转与光学谐振腔物理量图解',
    formulaTex:
      '反转条件 $N_2 > N_1$，辐射光子 $h\\nu = E_2 - E_1$，纵模间隔 $\\Delta\\nu = \\dfrac{c}{2L}$',
    diagramCaption: '左图示三能级泵浦与亚稳态粒子数反转，右图示腔长 L 的光学谐振腔受激放大',
    quantities: [
      { symbol: '$E_1,\\,E_2,\\,E_3$', name: '基态、亚稳态与泵浦态', meaning: '泵浦将粒子激励至 $E_3$ 后快速无辐射落入寿命较长的亚稳态 $E_2$', unit: '$\\mathrm{eV}$', tone: 'b' },
      { symbol: '$N_2 > N_1$', name: '粒子数反转分布', meaning: '亚稳态高能级粒子数超过低能级，使受激辐射超过受激吸收从而实现光放大', unit: '$\\mathrm{m^{-3}}$', tone: 'a' },
      { symbol: '$h\\nu$', name: '受激辐射同相光子', meaning: '外来光子触发发出频率、相位、偏振和传播方向完全一致的新光子', unit: '$\\mathrm{eV}$', tone: 'c' },
      { symbol: '$L,\\,M_1,\\,M_2$', name: '谐振腔长与双反射镜', meaning: '全反镜 $M_1$ 与部分透射镜 $M_2$ 间距 $L$ 决定纵模频率筛选和极好方向性', unit: '$\\mathrm{m}$', tone: 'd' },
    ],
  },
  ch17_band: {
    kind: 'ch17_band',
    title: '固体能带结构与 N/P 型半导体物理量图解',
    formulaTex:
      '本征光激发 $h\\nu \\ge E_g$，长波限 $\\lambda_{\\max} = \\dfrac{hc}{E_g}$',
    diagramCaption: '价带、禁带宽度 Eg、导带及 N 型施主能级 Ed 与 P 型受主能级 Ea 位置对比',
    quantities: [
      { symbol: '$E_v$', name: '价带顶', meaning: '绝对零度下电子填满的最高能带顶部，电子跃迁离开后在价带留下正电空穴', unit: '$\\mathrm{eV}$', tone: 'b' },
      { symbol: '$E_c$', name: '导带底', meaning: '价带上方允许电子自由导电的空带底部，导带电子参与定向导电', unit: '$\\mathrm{eV}$', tone: 'c' },
      { symbol: '$E_g$', name: '禁带宽度', meaning: '导带底与价带顶之间的能量间隔，半导体约 $0.1$ 至 $3\\,\\mathrm{eV}$，绝缘体大于 $5\\,\\mathrm{eV}$', unit: '$\\mathrm{eV}$', tone: 'a' },
      { symbol: '$E_d,\\,E_a$', name: '施主与受主杂质能级', meaning: 'N 型施主能级 $E_d$ 紧靠导带底易提供电子，P 型受主能级 $E_a$ 紧靠价带顶易产生空穴', unit: '$\\mathrm{eV}$', tone: 'd' },
    ],
  },
};

export function resolveFormulaAtlasKind(
  physVisualKind: string,
  contextText = '',
): FormulaAtlasKind {
  if (physVisualKind === 'ch17_laser_band') {
    const hasLaser = /激光|受激辐射|粒子数反转|谐振腔|亚稳态|全息|纵模/i.test(contextText);
    const hasBand = /能带|价带|导带|禁带|半导体|绝缘体|施主|受主|PN|空穴|满带|超导/i.test(contextText);
    if (hasLaser && !hasBand) return 'ch17_laser';
    if (hasBand && !hasLaser) return 'ch17_band';
    if (hasLaser) return 'ch17_laser';
    return 'ch17_band';
  }
  if (physVisualKind in FORMULA_ATLAS) {
    return physVisualKind as FormulaAtlasKind;
  }
  return 'ch11_gauss_radial';
}

export const TOPIC_ID_TO_ATLAS_KIND: Record<string, FormulaAtlasKind> = {
  't01-coulomb': 'ch11_coulomb_superpos',
  't02-e-and-v-concept': 'ch11_potential_grad',
  't03-gauss-law': 'ch11_gauss_radial',
  't04-potential-calc': 'ch11_potential_grad',
  't05-electric-energy': 'ch12_dielectric_cap',
  't06-conductor-equilibrium': 'ch12_conductor_shield',
  't07-displacement-d-gauss': 'ch12_dielectric_cap',
  't08-b-and-flux': 'ch13_biotsavart_arc',
  't09-ampere-law': 'ch13_ampere_loop',
  't10-lorentz-ampere-force': 'ch13_lorentz_orbit',
  't11-hall-effect': 'ch13_hall_effect',
  't12-magnetic-moment-torque': 'ch13_ampere_force_media',
  't13-faraday-law': 'ch14_motional_rail',
  't14-motional-emf': 'ch14_motional_rail',
  't15-induced-e-emf': 'ch14_vortex_efield',
  't16-self-mutual-inductance': 'ch14_inductance_rl',
  't17-magnetic-energy': 'ch14_inductance_rl',
  't18-newton-spacetime': 'ch15_spacetime_lorentz',
  't19-sr-postulates-spacetime': 'ch15_vel_doppler',
  't20-length-time-dilation': 'ch15_spacetime_lorentz',
  't21-rel-mass-kinetic': 'ch15_energy_momentum',
  't22-photoelectric': 'ch16_blackbody_photo',
  't23-compton': 'ch16_compton',
  't24-de-broglie': 'ch16_wave_uncertainty',
  't25-bohr-hydrogen': 'ch16_bohr_hydrogen',
  't26-uncertainty': 'ch16_wave_uncertainty',
  't27-wavefunction': 'ch16_well_tunnel_osc',
  't28-operators-commutator': 'ch16_operators_qnum',
  't29-four-quantum-numbers': 'ch16_operators_qnum',
  't30-fermion-boson': 'ch16_operators_qnum',
  't31-laser-properties': 'ch17_laser',
  't32-semiconductor-bands': 'ch17_band',
};

export function resolveSlideAtlasKind(
  topicId: string,
  slideText: string,
  fallbackChapter = 'ch11',
): FormulaAtlasKind {
  if (topicId === 't15-induced-e-emf' && /位移电流|麦克斯韦|电磁波|坡印廷/.test(slideText)) {
    return 'ch14_maxwell_wave';
  }
  if (topicId === 't10-lorentz-ampere-force' && /安培力|弯曲.*导线|磁力矩/.test(slideText)) {
    return 'ch13_ampere_force_media';
  }
  if (topicId === 't01-coulomb' && /电通量|高斯/.test(slideText)) {
    return 'ch11_gauss_radial';
  }
  if (topicId === 't03-gauss-law' && /偏心|挖去|割补|空腔|顶角/.test(slideText)) {
    return 'ch11_cavity_flux';
  }
  if (TOPIC_ID_TO_ATLAS_KIND[topicId]) {
    return TOPIC_ID_TO_ATLAS_KIND[topicId];
  }
  return inferAtlasKindFromText(fallbackChapter, slideText);
}

export function inferAtlasKindFromText(chapterId: string, text: string): FormulaAtlasKind {
  const s = text || '';
  if (chapterId === 'ch11') {
    if (/偏心|挖去|割补|空腔|顶[角点]|正方体.*中心|立方体.*(?:顶[角点]|中心)|正方形.*(?:中心|平面).*(?:a\/2|\\d?frac\{a\}\{2\})/i.test(s)) {
      return 'ch11_cavity_flux';
    }
    if (/等势|电势梯度|梯度|环路定理|电场力.*功|电势能|电位能/i.test(s)) return 'ch11_potential_grad';
    if (/高斯|电通量|闭合曲面|均匀带电球面|电场线条数|同轴.*圆柱|同心.*球|无限长.*带电|无限大.*平面/i.test(s)) {
      return 'ch11_gauss_radial';
    }
    if (/电势|电位/i.test(s)) return 'ch11_potential_grad';
    return 'ch11_coulomb_superpos';
  }
  if (chapterId === 'ch12') {
    if (/电介质|极化|电位移|电容|能量|能量密度/i.test(s)) return 'ch12_dielectric_cap';
    return 'ch12_conductor_shield';
  }
  if (chapterId === 'ch13') {
    if (/霍尔|矩形.*金属条.*电流.*磁场|横截面.*矩形.*金属条/i.test(s)) return 'ch13_hall_effect';
    if (
      /洛伦兹|回旋|轨道半径|螺距|速度选择|质谱仪|带电粒子.*磁场|电子.*射入.*磁场|电子.*穿过.*磁场|带电量为.*粒子.*平行.*导线/i.test(
        s,
      )
    ) {
      return 'ch13_lorentz_orbit';
    }
    if (/磁矩|磁力矩|安培力|弯曲.*导线.*磁力|磁介质|顺磁|抗磁|铁磁/i.test(s)) {
      return 'ch13_ampere_force_media';
    }
    if (/安培环路|环路定理|螺线管|螺绕环|同轴电缆|圆柱.*电流|磁通量/i.test(s)) {
      return 'ch13_ampere_loop';
    }
    return 'ch13_biotsavart_arc';
  }
  if (chapterId === 'ch14') {
    if (/位移电流|麦克斯韦|电磁波|坡印廷|变化的电场.*磁场/i.test(s)) return 'ch14_maxwell_wave';
    if (/自感|互感|磁能|磁能密度|RL|同心共面.*小圆.*大圆|两环同心共面/i.test(s)) {
      return 'ch14_inductance_rl';
    }
    if (
      /感生电场|感应电场|涡旋|圆柱.*磁场|磁场变化的空间|无导体.*电场|绝缘.*圆环.*磁铁|非金属.*圆环|dB\/dt/i.test(
        s,
      )
    ) {
      return 'ch14_vortex_efield';
    }
    return 'ch14_motional_rail';
  }
  if (chapterId === 'ch15') {
    if (/质量|静能|动能|动量|质速|质能|MeV|做功/i.test(s)) return 'ch15_energy_momentum';
    if (/速度变换|速度合成|多普勒|红移|蓝移|相向/i.test(s)) return 'ch15_vel_doppler';
    return 'ch15_spacetime_lorentz';
  }
  if (chapterId === 'ch16') {
    if (
      /算符|对易|四个量子数|各组量子数|角量子数|磁量子数|角动量.*投影|L_z|自旋|简并|泡利|费米子|玻色子|壳层/i.test(
        s,
      )
    ) {
      return 'ch16_operators_qnum';
    }
    if (/势阱|势垒|隧穿|隧道|谐振子|波函数|概率密度|归一化|薛定谔/i.test(s)) {
      return 'ch16_well_tunnel_osc';
    }
    if (/玻尔|氢原子|巴耳末|巴尔末|赖曼|莱曼|帕邢|能级.*跃迁|光谱|定态.*基态.*激发态/i.test(s)) {
      return 'ch16_bohr_hydrogen';
    }
    if (/康普顿|散射角|反冲电子/i.test(s)) return 'ch16_compton';
    if (
      /光电效应|光电子|遏止电压|截止电压|逸出功|红限|黑体|维恩|斯特藩|照射金属|两束光.*照射/i.test(
        s,
      )
    ) {
      return 'ch16_blackbody_photo';
    }
    return 'ch16_wave_uncertainty';
  }
  if (/激光|受激辐射|粒子数反转|谐振腔|亚稳态|纵模/i.test(s)) return 'ch17_laser';
  return 'ch17_band';
}
