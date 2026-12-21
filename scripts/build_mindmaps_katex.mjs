import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'mindmaps');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isFormula(tex) {
  const s = tex.trim();
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return false;
  if (/^(?:\\mathrm\{[A-Za-z0-9]+\}|[A-Za-z])$/.test(s)) return false;
  if (/^(?:\\vec\{)?[A-Za-z]\}?(?:_(?:\{[A-Za-z0-9]{1,3}\}|[A-Za-z0-9]))?$/.test(s)) return false;
  if (/^\\(?:alpha|beta|gamma|delta|varepsilon|eta|theta|lambda|mu|nu|pi|rho|sigma|tau|varphi|omega|Delta|Sigma|Phi|Psi|Omega|hbar)(?:_[A-Za-z0-9])?$/.test(s)) return false;
  return true;
}

function renderMindMapHtml(text) {
  // Parse explicit $...$ and auto-render standalone numbers/units/single Latin letters
  const parts = [];
  const re = /\$([^$\n]+)\$/g;
  let last = 0;
  let m;
  const renderPlain = (seg) => {
    const atomRe = /(\b\d{4}[-–]\d{4}\b|\b(?:Ch\d+(?:[–-]\d+)?|RC_\d+|24A|24B|A2|B2|A\(2\)|PPT|PDF|PN)\b|\b\d+(?:\.\d+)?\s*(?:%|eV|pm|nm|K)\b|\b\d+(?:\.\d+)?\b)/g;
    let out = '';
    let pLast = 0;
    let am;
    while ((am = atomRe.exec(seg)) !== null) {
      if (am.index > pLast) out += escapeXml(seg.slice(pLast, am.index));
      const tok = am[0];
      if (/^\d{4}[-–]\d{4}$|^(?:Ch\d+|RC_\d+|24A|24B|A2|B2|A\(2\)|PPT|PDF|PN)/.test(tok)) {
        out += escapeXml(tok);
      } else if (/^\d+(?:\.\d+)?\s*(?:%|eV|pm|nm|K)$/.test(tok)) {
        const um = tok.match(/^(\d+(?:\.\d+)?)\s*(.+)$/);
        const tex = um[2] === '%' ? `${um[1]}\\%` : `${um[1]}\\,\\mathrm{${um[2]}}`;
        out += `<span class="mm-katex-atom">${katex.renderToString(tex, { throwOnError: true, displayMode: false, strict: 'ignore' })}</span>`;
      } else {
        out += `<span class="mm-katex-atom">${katex.renderToString(tok, { throwOnError: true, displayMode: false, strict: 'ignore' })}</span>`;
      }
      pLast = am.index + tok.length;
    }
    if (pLast < seg.length) out += escapeXml(seg.slice(pLast));
    return out;
  };

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(renderPlain(text.slice(last, m.index)));
    const expr = m[1].trim();
    const html = katex.renderToString(expr, { throwOnError: true, displayMode: false, strict: 'ignore' });
    const cls = isFormula(expr) ? 'mm-katex-formula' : 'mm-katex-atom';
    parts.push(`<span class="${cls}">${html}</span>`);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(renderPlain(text.slice(last)));
  return parts.join('');
}

const STYLE_MAP = {
  ppt: { fill: '#E9EFFB', stroke: '#1E4DB7', badgeBg: '#1E4DB7', badgeFg: '#F8F6F1' },
  formula: { fill: '#F9EAE7', stroke: '#A83324', badgeBg: '#A83324', badgeFg: '#F8F6F1' },
  def: { fill: '#F8F6F1', stroke: '#CFC8BA', badgeBg: '#EFECE4', badgeFg: '#5D574C' },
};

function buildSvg(spec) {
  const branchCount = spec.branches.length;
  const W = 1240;
  const topY = 82;
  const leafH = 64;
  const leafGap = 10;
  const branchBlockH = 3 * leafH + 2 * leafGap; // 188
  const branchGap = 18;
  const H = topY + branchCount * branchBlockH + (branchCount - 1) * branchGap + 26;

  const centerX = 28;
  const centerW = 166;
  const centerH = 98;
  const centerY = topY + (branchCount * branchBlockH + (branchCount - 1) * branchGap - centerH) / 2;
  const centerMidY = centerY + centerH / 2;

  const brX = 242;
  const brW = 214;
  const brH = 56;

  const leafX = 502;
  const leafW = 710;
  const badgeW = 86;
  const badgeH = 20;
  const badgeX = leafX + leafW - badgeW - 10;
  const foW = badgeX - (leafX + 12) - 8;

  const lines = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  lines.push('<defs><style><![CDATA[');
  lines.push('  text { font-family: "PingFang SC", "PingFang Local", "苹方", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif; }');
  lines.push(']]></style></defs>');

  // Canvas & top header rule
  lines.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#F8F6F1" />`);
  lines.push(`<line x1="28" y1="62" x2="${W - 28}" y2="62" stroke="#161614" stroke-width="1.2" />`);
  lines.push(`<line x1="28" y1="65.5" x2="${W - 28}" y2="65.5" stroke="#A79F8F" stroke-width="0.5" />`);

  // Header title & subtitle (via foreignObject so numbers/letters match KaTeX + PingFang)
  lines.push(`<foreignObject x="28" y="10" width="820" height="28"><div xmlns="http://www.w3.org/1999/xhtml" class="mm-fo-box" style="font-size:17px;font-weight:700;color:#161614;">${renderMindMapHtml(spec.title)}</div></foreignObject>`);
  lines.push(`<foreignObject x="28" y="38" width="840" height="20"><div xmlns="http://www.w3.org/1999/xhtml" class="mm-fo-box" style="font-size:9.8px;color:#5D574C;">${renderMindMapHtml(spec.subtitle)}</div></foreignObject>`);

  // Legend chips (top right)
  const legends = [
    { x: W - 360, w: 106, fill: '#E9EFFB', stroke: '#1E4DB7', fg: '#1E4DB7', label: 'PPT / 雨课堂高频' },
    { x: W - 246, w: 106, fill: '#F9EAE7', stroke: '#A83324', fg: '#A83324', label: '公式 / 真题大题' },
    { x: W - 132, w: 104, fill: '#EFECE4', stroke: '#A79F8F', fg: '#373632', label: '教材核心定义' },
  ];
  for (const lg of legends) {
    lines.push(`<rect x="${lg.x}" y="22" width="${lg.w}" height="22" fill="${lg.fill}" stroke="${lg.stroke}" stroke-width="0.8" />`);
    lines.push(`<text x="${lg.x + lg.w / 2}" y="36.5" text-anchor="middle" font-size="9" font-weight="700" fill="${lg.fg}">${escapeXml(lg.label)}</text>`);
  }

  // Curves layer first
  const curves = [];
  const nodes = [];

  spec.branches.forEach((br, bi) => {
    const blockTop = topY + bi * (branchBlockH + branchGap);
    const brY = blockTop + (branchBlockH - brH) / 2;
    const brMidY = brY + brH / 2;

    // Center -> Branch Bezier
    curves.push(`<path d="M ${centerX + centerW} ${centerMidY.toFixed(1)} C ${centerX + centerW + 24} ${centerMidY.toFixed(1)}, ${brX - 24} ${brMidY.toFixed(1)}, ${brX} ${brMidY.toFixed(1)}" fill="none" stroke="${br.color}" stroke-width="1.7" />`);

    // Branch card
    nodes.push(`<rect x="${brX}" y="${brY.toFixed(1)}" width="${brW}" height="${brH}" fill="#EFECE4" stroke="#A79F8F" stroke-width="0.85" />`);
    nodes.push(`<line x1="${brX}" y1="${brY.toFixed(1)}" x2="${brX + brW}" y2="${brY.toFixed(1)}" stroke="${br.color}" stroke-width="2.6" />`);
    nodes.push(`<foreignObject x="${brX + 10}" y="${(brY + 6).toFixed(1)}" width="${brW - 18}" height="24"><div xmlns="http://www.w3.org/1999/xhtml" class="mm-fo-box" style="font-size:10.8px;font-weight:700;color:#161614;">${renderMindMapHtml(br.title)}</div></foreignObject>`);
    nodes.push(`<foreignObject x="${brX + 10}" y="${(brY + 31).toFixed(1)}" width="${brW - 18}" height="20"><div xmlns="http://www.w3.org/1999/xhtml" class="mm-fo-box" style="font-size:8.6px;font-weight:500;color:${br.color};">${renderMindMapHtml(br.sub)}</div></foreignObject>`);

    // Leaves
    br.leaves.forEach((lf, li) => {
      const ly = blockTop + li * (leafH + leafGap);
      const lMidY = ly + leafH / 2;
      const st = STYLE_MAP[lf.kind] ?? STYLE_MAP.def;

      curves.push(`<path d="M ${brX + brW} ${brMidY.toFixed(1)} C ${brX + brW + 23} ${brMidY.toFixed(1)}, ${leafX - 23} ${lMidY.toFixed(1)}, ${leafX} ${lMidY.toFixed(1)}" fill="none" stroke="${br.color}" stroke-width="1.05" />`);

      nodes.push(`<rect x="${leafX}" y="${ly.toFixed(1)}" width="${leafW}" height="${leafH}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="0.8" />`);
      nodes.push(`<line x1="${leafX}" y1="${ly.toFixed(1)}" x2="${leafX}" y2="${(ly + leafH).toFixed(1)}" stroke="${br.color}" stroke-width="2.4" />`);
      nodes.push(`<foreignObject x="${leafX + 12}" y="${(ly + 3).toFixed(1)}" width="${foW}" height="${leafH - 6}"><div xmlns="http://www.w3.org/1999/xhtml" class="mm-fo-box" style="font-size:9.6px;line-height:1.48;color:#161614;"><div>${renderMindMapHtml(lf.text)}</div></div></foreignObject>`);

      const by = ly + (leafH - badgeH) / 2;
      nodes.push(`<rect x="${badgeX}" y="${by.toFixed(1)}" width="${badgeW}" height="${badgeH}" fill="${st.badgeBg}" />`);
      nodes.push(`<text x="${badgeX + badgeW / 2}" y="${(by + 13.5).toFixed(1)}" text-anchor="middle" font-size="8.0" font-weight="700" fill="${st.badgeFg}">${escapeXml(lf.badge)}</text>`);
    });
  });

  lines.push(...curves);

  // Center node
  lines.push(`<rect x="${centerX}" y="${centerY.toFixed(1)}" width="${centerW}" height="${centerH}" fill="#161614" stroke="#161614" stroke-width="1.2" />`);
  lines.push(`<foreignObject x="${centerX + 8}" y="${(centerY + 12).toFixed(1)}" width="${centerW - 16}" height="48"><div xmlns="http://www.w3.org/1999/xhtml" class="mm-fo-box mm-fo-box--dark" style="font-size:13px;font-weight:700;line-height:1.45;"><div>${renderMindMapHtml(spec.centerLine1)}<br/>${renderMindMapHtml(spec.centerLine2)}</div></div></foreignObject>`);
  lines.push(`<foreignObject x="${centerX + 8}" y="${(centerY + 64).toFixed(1)}" width="${centerW - 16}" height="24"><div xmlns="http://www.w3.org/1999/xhtml" class="mm-fo-box mm-fo-box--dark" style="font-size:8.8px;color:#D4CFC4;">${renderMindMapHtml(spec.centerSub)}</div></foreignObject>`);

  lines.push(...nodes);
  lines.push('</svg>');
  return lines.join('\n');
}

const SPECS = [
  {
    file: 'overview-mindmap.svg',
    title: '《大学物理 A(2)》第 11–17 章全书知识框架全景导图',
    subtitle: '依据：广工 2026 秋《大学物理 A(2)》教学课件（24 份）+ 雨课堂补录课件（12 份）+ 2024–2025 A2 真题与作业全库',
    centerLine1: '大学物理 A(2)',
    centerLine2: '全书总纲',
    centerSub: '静电 · 稳磁 · 感应 · 近代',
    branches: [
      {
        title: '一、静电场与介质（Ch11–Ch12）',
        sub: '占比约 30% · 高斯定理与导体电容',
        color: '#1E4DB7',
        leaves: [
          { kind: 'ppt', badge: '必考计算', text: '第 11 章 真空中的静电场：库仑定律、$\\vec{E}$ 叠加积分（棒/环/盘）、高斯定理与环路定理、电势与梯度' },
          { kind: 'formula', badge: '24真题大题', text: '第 12 章 导体与电介质：静电平衡与屏蔽、同心球壳/平行板电荷分布、$\\vec{D}$ 的高斯定理、电容与电场能量' },
          { kind: 'formula', badge: '错题核心', text: '高频易错：电容器「断电源定 $Q$」vs「接电源定 $U$」插入电介质时 $C, U, E, W$ 的单调变化速判' },
        ],
      },
      {
        title: '二、稳恒磁场与磁介质（Ch13）',
        sub: '占比约 25% · 毕萨与安培环路',
        color: '#2B6B46',
        leaves: [
          { kind: 'ppt', badge: '24B卷计算', text: '稳恒电流与毕奥-萨伐尔定律：电流密度 $\\vec{J}=\\sigma\\vec{E}$、直导线/圆弧/圆环磁场叠加与方向右手螺旋判定' },
          { kind: 'formula', badge: '24A卷计算', text: '磁场高斯定理与安培环路定理：无限长实心圆柱、同轴电缆、密绕螺线管/螺绕环 $B(r)$ 分布' },
          { kind: 'formula', badge: '高频选填', text: '磁场力与磁介质：洛伦兹力圆周/霍尔效应、安培力与磁力矩 $\\vec{M}=\\vec{m}\\times\\vec{B}$、磁介质 $\\vec{H}$ 与 $\\vec{B}=\\mu_0\\mu_r\\vec{H}$' },
        ],
      },
      {
        title: '三、电磁感应与电磁场（Ch14）',
        sub: '占比约 25% · 动生/感生/麦克斯韦',
        color: '#8B5A12',
        leaves: [
          { kind: 'formula', badge: '24A/B大题', text: '法拉第电磁感应定律与楞次定律：动生电动势 $\\varepsilon=\\int(\\vec{v}\\times\\vec{B})\\cdot\\mathrm{d}\\vec{l}$（平动/转动棒）、感生涡旋电场 $\\vec{E}_i$' },
          { kind: 'formula', badge: '必考公式', text: '自感、互感与磁能：长直螺线管自感 $L$、长直导线与矩形框互感 $M$、磁能密度 $w_m=\\frac{B^2}{2\\mu}$' },
          { kind: 'ppt', badge: '雨课堂补录', text: '位移电流与麦克斯韦方程组：$I_d=\\frac{\\mathrm{d}\\Phi_D}{\\mathrm{d}t}$ 全电流连续性、电磁场统一方程组与平面电磁波横波性质' },
        ],
      },
      {
        title: '四、近代物理基础（Ch15–Ch17）',
        sub: '占比约 20% · 相对论/量子/激光能带',
        color: '#A83324',
        leaves: [
          { kind: 'formula', badge: '24A/B简答', text: '第 15 章 狭义相对论：两条基本假设、同时相对性、时间延缓与长度收缩、洛伦兹变换与质能关系' },
          { kind: 'formula', badge: '24A/B必考', text: '第 16 章 量子物理：黑体/光电/康普顿、玻尔能级、德布罗意波、不确定关系、势阱/隧道/谐振子、算符对易与氢原子简并度' },
          { kind: 'def', badge: '送分选填', text: '第 17 章 激光与固体能带：受激辐射与粒子数反转、激光四特性、导体/绝缘体/半导体禁带宽度 $\\Delta E_g$ 对比' },
        ],
      },
    ],
  },
  {
    file: 'ch11-mindmap.svg',
    title: '第 11 章 真空中的静电场 · 知识结构导图',
    subtitle: '对应课件：Electrostatic_Field_1 / jingdianchang2 / jingdianchang3 / 雨课堂静电场小结（上、下）',
    centerLine1: '第 11 章',
    centerLine2: '真空静电场',
    centerSub: '$\\vec{E}$ 场 · 通量 · 高斯 · 电势',
    branches: [
      {
        title: '11.1–11.2 电场强度与叠加',
        sub: 'PPT 例 1–例 4 · 积分求场强',
        color: '#1E4DB7',
        leaves: [
          { kind: 'ppt', badge: '作业11-1', text: '库仑定律与电场强度定义 $\\vec{E}=\\frac{\\vec{F}}{q_0}$（场强仅由源电荷决定，与试探电荷 $q_0$ 大小正负无关）' },
          { kind: 'def', badge: 'PPT 例1', text: '电偶极子 $\\vec{p}_e=q\\vec{l}$：中垂线 $\\vec{E}=-\\frac{\\vec{p}_e}{4\\pi\\varepsilon_0 r^3}$，延长线 $\\vec{E}=\\frac{2\\vec{p}_e}{4\\pi\\varepsilon_0 r^3}$；外场力矩 $\\vec{M}=\\vec{p}_e\\times\\vec{E}$' },
          { kind: 'formula', badge: '高频公式', text: '典型带电体场强：有限长棒延长/中垂线、带电圆环轴线 $E=\\frac{qx}{4\\pi\\varepsilon_0(R^2+x^2)^{3/2}}$、无限大平面 $E=\\frac{\\sigma}{2\\varepsilon_0}$' },
        ],
      },
      {
        title: '11.3 电通量与高斯定理',
        sub: '对称性秒杀 $E(r)$ 分布',
        color: '#2B6B46',
        leaves: [
          { kind: 'formula', badge: '24A/B选2', text: '静电场高斯定理：$\\oint \\vec{E}\\cdot\\mathrm{d}\\vec{S}=\\frac{\\sum q_i}{\\varepsilon_0}$；通量仅与闭合面内净电荷有关，但面上 $\\vec{E}$ 由内外全部电荷决定' },
          { kind: 'formula', badge: '必背结论', text: '四大高对称模型：球面（内 $0$ 外 $\\frac{q}{4\\pi\\varepsilon_0 r^2}$）、球体（内 $\\propto r$ 外 $\\propto \\frac{1}{r^2}$）、无限长柱/线 $\\frac{\\lambda}{2\\pi\\varepsilon_0 r}$、无限大平面 $\\frac{\\sigma}{2\\varepsilon_0}$' },
          { kind: 'formula', badge: '24A填11', text: '割补法与立方体对称法：正方形中垂线 $\\frac{a}{2}$ 处点电荷通量 $\\Phi_e=\\frac{q}{6\\varepsilon_0}$；缺口圆环圆心场强等效为负点电荷' },
        ],
      },
      {
        title: '11.4–11.5 环路定理与电势',
        sub: '保守场 · 积分法与叠加法',
        color: '#8B5A12',
        leaves: [
          { kind: 'def', badge: '核心性质', text: '静电场环路定理：$\\oint \\vec{E}\\cdot\\mathrm{d}\\vec{l}=0$，表明静电场为保守力场，电场力做功 $W_{ab}=q_0(U_a-U_b)$ 与路径无关' },
          { kind: 'formula', badge: '24A选3', text: '电势求法：定义积分法 $U_a=\\int_a^\\infty \\vec{E}\\cdot\\mathrm{d}\\vec{l}$（同心球壳必用！）与点电荷叠加法 $U=\\int\\frac{\\mathrm{d}q}{4\\pi\\varepsilon_0 r}$（棒/环/球面）' },
          { kind: 'formula', badge: '高频计算', text: '场强与电势梯度关系：$\\vec{E}=-\\nabla U=-\\left(\\frac{\\partial U}{\\partial x}\\vec{i}+\\frac{\\partial U}{\\partial y}\\vec{j}+\\frac{\\partial U}{\\partial z}\\vec{k}\\right)$；等势面与电场线处处正交' },
        ],
      },
    ],
  },
  {
    file: 'ch12-mindmap.svg',
    title: '第 12 章 静电场中的导体与电介质 · 知识结构导图',
    subtitle: '对应课件：daotidianjiezhi1 / daotidianjiezhi2 / daotidianjiezhi3 · 2024 A/B 卷计算大题第 21 题',
    centerLine1: '第 12 章',
    centerLine2: '导体电介质',
    centerSub: '平衡 · 屏蔽 · 极化 · 能量',
    branches: [
      {
        title: '12.1 静电场中的导体',
        sub: '静电平衡与电荷分布四步法',
        color: '#1E4DB7',
        leaves: [
          { kind: 'ppt', badge: '必考概念', text: '静电平衡充要条件：导体内部 $\\vec{E}$ 处处为 $0$，整个导体是等势体，表面是等势面，表面外紧邻处 $E=\\frac{\\sigma}{\\varepsilon_0}$' },
          { kind: 'formula', badge: '24B选2', text: '空腔导体与静电屏蔽：腔内无电荷则内壁处处 $\\sigma=0$；接地导体壳可屏蔽腔内对腔外（及外场对腔内）的影响' },
          { kind: 'formula', badge: '24B题21', text: '平行导体板（电荷守恒 + 板内 $E=0 \\Rightarrow$ 外侧等荷、内侧等量异号）与同心导体球壳（逐层高斯定理 + 积分求电势）' },
        ],
      },
      {
        title: '12.2 静电场中的电介质',
        sub: '有介质的高斯定理 $\\vec{D}$ 矢量',
        color: '#2B6B46',
        leaves: [
          { kind: 'def', badge: '核心概念', text: '电介质极化（无极分子位移极化 / 有极分子转向极化），极化面电荷 $\\sigma\'=\\vec{P}\\cdot\\vec{e}_n$ 削弱介质内原电场 $E=\\frac{E_0}{\\varepsilon_r}$' },
          { kind: 'formula', badge: '24A题21', text: '电位移矢量 $\\vec{D}=\\varepsilon_0\\vec{E}+\\vec{P}=\\varepsilon_0\\varepsilon_r\\vec{E}$；有介质的高斯定理 $\\oint \\vec{D}\\cdot\\mathrm{d}\\vec{S}=\\sum q_0$（右侧仅含自由电荷！）' },
          { kind: 'formula', badge: '满分模板', text: '解题黄金顺序：先用 $\\oint \\vec{D}\\cdot\\mathrm{d}\\vec{S}=\\sum q_0$ 求 $D(r)$ → 再由 $E=\\frac{D}{\\varepsilon_0\\varepsilon_r}$ 分区写 $E(r)$ → 最后分段积分求电势 $U$' },
        ],
      },
      {
        title: '12.3–12.4 电容与电场能量',
        sub: '断电定 $Q$ vs 接电定 $U$',
        color: '#8B5A12',
        leaves: [
          { kind: 'formula', badge: '必背公式', text: '三大电容器：平行板 $C=\\frac{\\varepsilon_0\\varepsilon_r S}{d}$、同轴圆柱 $C=\\frac{2\\pi\\varepsilon_0\\varepsilon_r L}{\\ln(R_2/R_1)}$、同心球形 $C=\\frac{4\\pi\\varepsilon_0\\varepsilon_r R_1 R_2}{R_2-R_1}$' },
          { kind: 'ppt', badge: 'PPT 例1', text: '串联（$\\frac{1}{C}=\\sum \\frac{1}{C_i}$，各电容 $Q$ 相同）与并联（$C=\\sum C_i$，各电容 $U$ 相同）；双层串联/并联介质电容拆分法' },
          { kind: 'formula', badge: '24A选6', text: '静电场能量：$W=\\frac{Q^2}{2C}=\\frac{1}{2}CU^2=\\frac{1}{2}QU$；能量密度 $w_e=\\frac{1}{2}\\varepsilon_0\\varepsilon_r E^2=\\frac{1}{2}\\vec{D}\\cdot\\vec{E}$；接电源定 $U$、断电源定 $Q$！' },
        ],
      },
    ],
  },
  {
    file: 'ch13-mindmap.svg',
    title: '第 13 章 稳恒电流的磁场 · 知识结构导图',
    subtitle: '对应课件：RC_03 电流密度 / cichang1–4 / cichangxiaojiexitike · 教材第 13 章全量整理版',
    centerLine1: '第 13 章',
    centerLine2: '稳恒磁场',
    centerSub: '毕萨 · 环路 · 磁力 · 介质',
    branches: [
      {
        title: '13.1–13.2 稳恒电流与毕-萨定律',
        sub: '微元叠加求 $\\vec{B}$ 大小方向',
        color: '#1E4DB7',
        leaves: [
          { kind: 'ppt', badge: '0924真题', text: '电流密度矢量 $\\vec{J}=ne\\vec{v}_d=\\sigma\\vec{E}$（微观欧姆定律）；并联复合导线切向 $E$ 相等而 $J$ 按电导率 $\\sigma$ 分配' },
          { kind: 'def', badge: '核心定律', text: '毕奥-萨伐尔定律：$\\mathrm{d}\\vec{B}=\\frac{\\mu_0}{4\\pi}\\frac{I\\,\\mathrm{d}\\vec{l}\\times\\vec{e}_r}{r^2}$；直导线延长线上电流元贡献为 $0$，右手螺旋定方向' },
          { kind: 'formula', badge: '24B题22', text: '必背磁场：有限直导线 $\\frac{\\mu_0 I}{4\\pi a}(\\cos\\theta_1-\\cos\\theta_2)$；无限长 $\\frac{\\mu_0 I}{2\\pi a}$；圆心 $\\frac{\\mu_0 I\\theta}{4\\pi R}$；圆环轴线 $\\frac{\\mu_0 IR^2}{2(R^2+x^2)^{3/2}}$' },
        ],
      },
      {
        title: '13.3 磁场高斯与安培环路定理',
        sub: '轴对称磁场分布秒杀利器',
        color: '#2B6B46',
        leaves: [
          { kind: 'ppt', badge: '习题13-7', text: '磁场高斯定理：$\\oint \\vec{B}\\cdot\\mathrm{d}\\vec{S}=0$（磁场为无源涡旋场，磁感线必闭合）；半球面磁通量等于底面圆通量' },
          { kind: 'formula', badge: '24A题22', text: '安培环路定理：$\\oint \\vec{B}\\cdot\\mathrm{d}\\vec{l}=\\mu_0\\sum I_i$（电流方向与环路绕向满足右手螺旋取正）；仅适用于闭合稳恒电流！' },
          { kind: 'formula', badge: '必考计算', text: '经典分布：无限长圆柱内部 $B=\\frac{\\mu_0 Ir}{2\\pi R^2}$、同轴电缆四区 $B(r)$、长直螺线管 $B=\\mu_0 nI$、细螺绕环 $B=\\frac{\\mu_0 NI}{2\\pi r}$' },
        ],
      },
      {
        title: '13.4–13.5 磁场力与磁介质',
        sub: '洛伦兹 / 安培 / 霍尔 / $\\vec{H}$ 矢量',
        color: '#8B5A12',
        leaves: [
          { kind: 'formula', badge: '24A选4', text: '洛伦兹力 $\\vec{F}=q\\vec{v}\\times\\vec{B}$ 不做功：圆周 $R=\\frac{mv}{qB}$、周期 $T=\\frac{2\\pi m}{qB}$ 与 $v$ 无关；穿宽 $D$ 磁场偏转 $\\sin\\theta=\\frac{eBD}{p}$' },
          { kind: 'formula', badge: '24B填13', text: '霍尔效应 $U_H=\\frac{IB}{nqd}$（载流子符号判上下表面正负）；安培力 $\\vec{F}=\\int I\\,\\mathrm{d}\\vec{l}\\times\\vec{B}$（均匀场只看首尾矢）；磁力矩 $\\vec{M}=\\vec{m}\\times\\vec{B}$' },
          { kind: 'formula', badge: '习题13-14', text: '磁介质安培环路定理 $\\oint \\vec{H}\\cdot\\mathrm{d}\\vec{l}=\\sum I_0$（仅含传导电流！），$\\vec{B}=\\mu_0\\mu_r\\vec{H}$；顺磁($\\mu_r>1$)/抗磁($\\mu_r<1$)/铁磁(磁滞回线)' },
        ],
      },
    ],
  },
  {
    file: 'ch14-mindmap.svg',
    title: '第 14 章 电磁感应与电磁场 · 知识结构导图',
    subtitle: '对应课件：dianciganying1–3 / RC_04 磁场能量 / RC_05 位移电流 / RC_06 电磁波 / RC_07 磁感小结',
    centerLine1: '第 14 章',
    centerLine2: '电磁感应场',
    centerSub: '动生 · 感生 · 互感 · 电磁波',
    branches: [
      {
        title: '14.1–14.2 感应定律、动生与感生',
        sub: '计算大题第 23 题核心阵地',
        color: '#1E4DB7',
        leaves: [
          { kind: 'def', badge: '必考基础', text: '法拉第电磁感应定律 $\\varepsilon=-\\frac{\\mathrm{d}\\Psi}{\\mathrm{d}t}=-N\\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$；楞次定律判断方向「增反减同」，感应电量 $q=\\frac{N|\\Delta\\Phi|}{R}$' },
          { kind: 'formula', badge: '24A填15', text: '动生电动势 $\\varepsilon=\\int(\\vec{v}\\times\\vec{B})\\cdot\\mathrm{d}\\vec{l}$（非静电力为洛伦兹力）：转动直棒 $\\frac{1}{2}B\\omega L^2$，偏心转棒分段积分定电势高低！' },
          { kind: 'formula', badge: '24A题23', text: '感生涡旋电场 $\\oint \\vec{E}_i\\cdot\\mathrm{d}\\vec{l}=-\\frac{\\mathrm{d}\\Phi_B}{\\mathrm{d}t}$（非保守场不能定义电势）；圆柱变磁场内 $E_i=\\frac{r}{2}|\\frac{\\mathrm{d}B}{\\mathrm{d}t}|$、外 $E_i=\\frac{R^2}{2r}|\\frac{\\mathrm{d}B}{\\mathrm{d}t}|$' },
        ],
      },
      {
        title: '14.3–14.4 自感、互感与磁场能量',
        sub: '$L, M$ 推导与磁能密度',
        color: '#2B6B46',
        leaves: [
          { kind: 'formula', badge: '高频推导', text: '自感系数 $L=\\frac{\\Psi}{I}$（仅由几何形状与磁介质决定）：长直螺线管 $L=\\mu_0\\mu_r n^2 V$；自感电动势 $\\varepsilon_L=-L\\frac{\\mathrm{d}I}{\\mathrm{d}t}$' },
          { kind: 'formula', badge: '24A选7/B23', text: '互感系数 $M=\\frac{\\Psi_{21}}{I_1}=\\frac{\\Psi_{12}}{I_2}$：长直导线与共面矩形框 $M=\\frac{\\mu_0 a}{2\\pi}\\ln\\frac{r_2}{r_1}$（跨过导线取两区磁通差！）' },
          { kind: 'formula', badge: 'RC_04 例1', text: '磁场能量：$W=\\frac{1}{2}LI^2$；磁能密度 $w_m=\\frac{B^2}{2\\mu_0\\mu_r}=\\frac{1}{2}\\vec{B}\\cdot\\vec{H}$；同轴电缆单位长度自感 $L_0=\\frac{\\mu_0}{2\\pi}\\ln\\frac{R_2}{R_1}$' },
        ],
      },
      {
        title: '14.5–14.6 位移电流与麦克斯韦',
        sub: '电生磁、磁生电与电磁波',
        color: '#8B5A12',
        leaves: [
          { kind: 'ppt', badge: '高频概念', text: '位移电流 $I_d=\\frac{\\mathrm{d}\\Phi_D}{\\mathrm{d}t}=\\int\\frac{\\partial \\vec{D}}{\\partial t}\\cdot\\mathrm{d}\\vec{S}$（本质是变化电场，不生焦耳热但激发涡旋磁场）；充电平板 $I_d=I_c$' },
          { kind: 'formula', badge: '核心统领', text: '麦克斯韦方程组（积分四式）：$\\oint \\vec{D}\\cdot\\mathrm{d}\\vec{S}=\\sum q_0$、$\\oint \\vec{B}\\cdot\\mathrm{d}\\vec{S}=0$、$\\oint \\vec{E}\\cdot\\mathrm{d}\\vec{l}=-\\frac{\\mathrm{d}\\Phi_B}{\\mathrm{d}t}$、$\\oint \\vec{H}\\cdot\\mathrm{d}\\vec{l}=\\sum I_0+\\frac{\\mathrm{d}\\Phi_D}{\\mathrm{d}t}$' },
          { kind: 'ppt', badge: 'RC_06 重点', text: '平面电磁波：横波（$\\vec{E}\\perp\\vec{B}\\perp\\vec{u}$ 且成右手螺旋），$\\vec{E}$ 与 $\\vec{B}$ 同相，$\\sqrt{\\varepsilon}E=\\sqrt{\\mu}H$，波速 $u=\\frac{1}{\\sqrt{\\varepsilon\\mu}}$，能流密度 $\\vec{S}=\\vec{E}\\times\\vec{H}$' },
        ],
      },
    ],
  },
  {
    file: 'ch15-mindmap.svg',
    title: '第 15 章 狭义相对论基础 · 知识结构导图',
    subtitle: '对应课件：xiangduilun1 / xiangduilun2 / xiangduilun3 · 教材第 15 章全量整理版',
    centerLine1: '第 15 章',
    centerLine2: '狭义相对论',
    centerSub: '假设 · 时空 · 变换 · 质能',
    branches: [
      {
        title: '15.1–15.2 基本原理与相对论时空观',
        sub: '2024 A/B 卷简答题第 1 题必考',
        color: '#1E4DB7',
        leaves: [
          { kind: 'formula', badge: '24A/B简答', text: '两条基本假设：①狭义相对性原理（所有惯性系物理规律形式相同）；②光速不变原理（真空光速 $c$ 与光源/观测者无关）' },
          { kind: 'ppt', badge: 'PPT 例4', text: '同时性的相对性：一系异地同时（$\\Delta t=0, \\Delta x\\neq 0$）在另一系不同时（$\\Delta t\'=-\\frac{\\gamma u\\Delta x}{c^2}$），先发生者在前行前端' },
          { kind: 'formula', badge: '24B选6', text: '时间延缓 $\\Delta t=\\gamma\\Delta\\tau$（原时最短，运动时钟变慢）与长度收缩 $l=\\frac{l_0}{\\gamma}$（原长最长，仅沿运动方向收缩，垂直方向不变）' },
        ],
      },
      {
        title: '15.3 洛伦兹变换与速度合成',
        sub: '时空坐标与相对论速度变换',
        color: '#2B6B46',
        leaves: [
          { kind: 'formula', badge: '秒算技巧', text: '洛伦兹因子 $\\gamma=\\frac{1}{\\sqrt{1-\\beta^2}}$（$\\beta=\\frac{u}{c}$），常用勾股组合：$u=0.6c\\to\\gamma=\\frac{5}{4}$；$u=0.8c\\to\\gamma=\\frac{5}{3}$；$u=\\frac{\\sqrt{3}}{2}c\\to\\gamma=2$' },
          { kind: 'ppt', badge: '作业15.3', text: '坐标变换：$x\'=\\gamma(x-ut)$，$t\'=\\gamma\\left(t-\\frac{ux}{c^2}\\right)$，$y\'=y$，$z\'=z$；逆变换只需将 $u$ 换为 $-u$' },
          { kind: 'def', badge: '高频计算', text: '速度变换：$v_x\'=\\frac{v_x-u}{1-uv_x/c^2}$，$v_y\'=\\frac{v_y}{\\gamma(1-uv_x/c^2)}$；高速合成绝不超过光速 $c$' },
        ],
      },
      {
        title: '15.4 相对论动力学基础',
        sub: '质速、质能、动量能量关系',
        color: '#8B5A12',
        leaves: [
          { kind: 'def', badge: '核心定义', text: '质速关系 $m=\\gamma m_0$；相对论动量 $\\vec{p}=\\gamma m_0\\vec{v}$；动力学方程 $\\vec{F}=\\frac{\\mathrm{d}\\vec{p}}{\\mathrm{d}t}$' },
          { kind: 'formula', badge: '24A填16', text: '质能关系：静能 $E_0=m_0c^2$，总能 $E=mc^2=\\gamma m_0c^2$，动能 $E_k=E-E_0=(\\gamma-1)m_0c^2$（加速做功 $W=\\Delta E_k=\\Delta mc^2$）' },
          { kind: 'formula', badge: 'PPT 例1', text: '能量-动量不变式：$E^2=(pc)^2+(m_0c^2)^2$；光子 $m_0=0\\Rightarrow E=pc=h\\nu$；完全非弹性碰撞静质量不守恒（动能转静能！）' },
        ],
      },
    ],
  },
  {
    file: 'ch16-mindmap.svg',
    title: '第 16 章 量子物理基础 · 知识结构导图',
    subtitle: '对应课件：liangzi1–5 + RC_08–12 量子 1–2 (2026) · 含算符对易关系、隧道效应、谐振子与能级简并度',
    centerLine1: '第 16 章',
    centerLine2: '量子物理基础',
    centerSub: '光子 · 势阱 · 对易 · 简并',
    branches: [
      {
        title: '16.1–16.3 黑体、光电与康普顿',
        sub: '光的粒子性三大支柱',
        color: '#1E4DB7',
        leaves: [
          { kind: 'ppt', badge: 'PPT 例1', text: '黑体辐射：斯特藩-玻尔兹曼定律 $M=\\sigma T^4$、维恩位移定律 $\\lambda_m T=b$；普朗克能量子假设 $\\varepsilon=nh\\nu$（量子论诞生）' },
          { kind: 'formula', badge: '24A/B简答', text: '光电效应：爱因斯坦方程 $h\\nu=\\frac{1}{2}mv_m^2+A=eU_a+A$；红限 $\\nu_0=\\frac{A}{h}$；饱和电流 $\\propto$ 光强，遏止电压仅由频率 $\\nu$ 决定' },
          { kind: 'formula', badge: '24A填17/B8', text: '康普顿散射：光子与自由电子弹性碰撞，$\\Delta\\lambda=\\lambda-\\lambda_0=\\lambda_C(1-\\cos\\varphi)$（$\\lambda_C=\\frac{h}{m_0c}\\approx 2.426\\,\\mathrm{pm}$），仅与散射角 $\\varphi$ 有关' },
        ],
      },
      {
        title: '16.4–16.6 玻尔、物质波与不确定关系',
        sub: '微观粒子波粒二象性',
        color: '#2B6B46',
        leaves: [
          { kind: 'formula', badge: '24A填19/B18', text: '玻尔氢原子理论：角动量 $L=n\\hbar$，轨道 $r_n=n^2 r_1$，能级 $E_n=-\\frac{13.6}{n^2}\\,\\mathrm{eV}$；跃迁 $h\\nu=E_k-E_n$（赖曼 $n=1$、巴耳末 $n=2$）' },
          { kind: 'formula', badge: '24A填18', text: '德布罗意波：$\\lambda=\\frac{h}{p}=\\frac{h}{mv}$，$\\nu=\\frac{E}{h}$；电压 $U$ 加速非相对论电子 $\\lambda=\\frac{h}{\\sqrt{2m_0eU}}\\approx\\frac{1.226}{\\sqrt{U}}\\,\\mathrm{nm}$' },
          { kind: 'formula', badge: '24A填20', text: '海森堡不确定关系：$\\Delta x\\cdot\\Delta p_x\\ge\\frac{\\hbar}{2}$（部分教材写 $\\ge h$），$\\Delta E\\cdot\\Delta t\\ge\\frac{\\hbar}{2}$；波包越窄位置越准、动量越不确定' },
        ],
      },
      {
        title: '16.7–16.8 波函数、势阱、隧道与谐振子',
        sub: '定态薛定谔方程三大典型解',
        color: '#8B5A12',
        leaves: [
          { kind: 'formula', badge: '24B填19', text: '波函数统计解释 $|\\Psi|^2$ 为概率密度；三标准条件（单值、有限、连续）与归一化 $\\int|\\Psi|^2\\mathrm{d}V=1$；定态因子 $\\mathrm{e}^{-\\mathrm{i}Et/\\hbar}$' },
          { kind: 'formula', badge: '雨课堂重点', text: '一维无限深势阱 $\\psi_n=\\sqrt{\\frac{2}{a}}\\sin\\frac{n\\pi x}{a}$，$E_n=\\frac{n^2h^2}{8ma^2}$（$\\psi(0)=0\\Rightarrow D=0$）；基态 $[\\frac{a}{4},\\frac{3a}{4}]$ 概率 $81.8\\%$' },
          { kind: 'ppt', badge: '2026新授', text: '一维方势垒隧道透射 $T\\sim\\mathrm{e}^{-\\frac{2a}{\\hbar}\\sqrt{2m(U_0-E)}}$（STM）；一维谐振子 $E_n=(n+\\frac{1}{2})\\hbar\\omega$（$n=0,1,\\dots$，等距 $\\hbar\\omega$）' },
        ],
      },
      {
        title: '16.9–16.12 算符对易、简并度与壳层',
        sub: '力学量算符 · 简并度 $n^2/2n^2$ · 泡利',
        color: '#A83324',
        leaves: [
          { kind: 'formula', badge: '2026必考', text: '力学量算符 $\\hat{p}=-\\mathrm{i}\\hbar\\nabla$、$\\hat{T}=-\\frac{\\hbar^2}{2m}\\nabla^2$、$\\hat{L}_x=-\\mathrm{i}\\hbar(y\\partial_z-z\\partial_y)$；基本对易 $[\\hat{x},\\hat{p}_x]=\\mathrm{i}\\hbar$、$[\\hat{x},\\hat{p}_y]=0$' },
          { kind: 'formula', badge: '2026必考', text: '角动量对易 $[\\hat{L}_x,\\hat{L}_y]=\\mathrm{i}\\hbar\\hat{L}_z$、$[\\hat{L}^2,\\hat{L}_z]=0$；对易 $=0 \\iff$ 有共同本征态可同时精确测定；$L=\\sqrt{l(l+1)}\\hbar$，$L_z=m_l\\hbar$' },
          { kind: 'formula', badge: '24A选9/S99', text: '能级简并度：氢原子无自旋 $g_n=\\sum_{l=0}^{n-1}(2l+1)=n^2$，含自旋 $2n^2$；四个量子数 $(n,l,m_l,m_s)$ 与泡利原理（$KLMN$ 最多 $2n^2$ 电子）' },
        ],
      },
    ],
  },
  {
    file: 'ch17-mindmap.svg',
    title: '第 17 章 激光与固体的能带结构 · 知识结构导图',
    subtitle: '对应课件：jiguang.pdf / gutidenengdaijiegou.pdf · 2024 A/B 卷选择题第 10 题必考送分点',
    centerLine1: '第 17 章',
    centerLine2: '激光与能带',
    centerSub: '受激辐射 · 禁带 · 半导体',
    branches: [
      {
        title: '17.1 激光产生原理与特性',
        sub: '2024 B 卷选 10 · 全息与相干性',
        color: '#1E4DB7',
        leaves: [
          { kind: 'ppt', badge: '核心机理', text: '光与原子相互作用三过程：自发辐射（非相干）、受激吸收、受激辐射（同频、同相、同偏振、同传播方向！）' },
          { kind: 'formula', badge: '习题17-1', text: '激光产生三要素：①激活介质与粒子数反转（$N_2 > N_1$，需亚稳态三/四能级系统）；②激励源泵浦；③光学谐振腔' },
          { kind: 'formula', badge: '24B选10', text: '激光四大特性：方向性好、单色性好、相干性好（全息照相核心利用！）、亮度极高' },
        ],
      },
      {
        title: '17.3 固体的能带结构',
        sub: '2024 A 卷选 10 · 导体/绝缘体/半导体',
        color: '#2B6B46',
        leaves: [
          { kind: 'def', badge: '教材核心', text: '能带形成：大量原子靠近时，外层共有化电子的孤立能级因泡利不相容原理分裂为极密的准连续能带（满带/导带/禁带）' },
          { kind: 'ppt', badge: '高频对比', text: '导体（金属）：导带部分填充（未满带）或满带与空带重叠，外电场下电子极易跃迁加速导电' },
          { kind: 'formula', badge: '24A选10', text: '绝缘体 vs 本征半导体：两者在 $T=0\\,\\mathrm{K}$ 时均为满价带 + 空导带，本质区别在于半导体禁带宽度 $\\Delta E_g$ 较窄（约 $0.1\\text{–}2\\,\\mathrm{eV}$）' },
        ],
      },
      {
        title: '17.4 半导体的导电机理',
        sub: '本征 / $\\mathrm{N}$ 型 / $\\mathrm{P}$ 型与 PN 结',
        color: '#8B5A12',
        leaves: [
          { kind: 'def', badge: '物理图像', text: '本征半导体（纯净 $\\mathrm{Si}/\\mathrm{Ge}$）：热激发成对产生自由电子与空穴，温度升高载流子浓度指数增长、电阻率急剧下降' },
          { kind: 'ppt', badge: '高频辨析', text: '$\\mathrm{N}$ 型半导体（掺五价施主 $\\mathrm{P}/\\mathrm{As}$，施主能级近导带底，多子电子）；$\\mathrm{P}$ 型半导体（掺三价受主 $\\mathrm{B}/\\mathrm{In}$，受主能级近价带顶，多子空穴）' },
          { kind: 'def', badge: '衔接模电', text: 'PN 结单向导电性：交界面多子扩散形成空间电荷区与内建电场，正向偏置导通、反向偏置截止' },
        ],
      },
    ],
  },
];

for (const spec of SPECS) {
  const svg = buildSvg(spec);
  const outPath = path.join(OUT_DIR, spec.file);
  fs.writeFileSync(outPath, svg, 'utf-8');
  console.log(`[build_mindmaps_katex] Wrote ${spec.file} (${svg.length.toLocaleString()} bytes)`);
}
console.log('[build_mindmaps_katex] All 8 vector KaTeX mind maps generated with 0 KaTeX errors.');
