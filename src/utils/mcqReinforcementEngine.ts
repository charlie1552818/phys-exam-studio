import type { Chapter, MockPracticeState, MockQuestion } from '../types';

export interface PhysKnowledgeNode {
  id: string;
  chapterId: 'ch11' | 'ch12' | 'ch13' | 'ch14' | 'ch15' | 'ch16' | 'ch17';
  label: string;
  patterns: RegExp[];
  coreKeywords: string[];
  sectionHints: string[];
}

/**
 * 大学物理 A(2) 精细知识点分类树（覆盖第 11–17 章共 24 个高频考点节点），
 * 复用 ds-exam-studio 的 4 维溯源匹配 + 防连续三重复交错排布架构：
 *   1. 给每道题（题干 + 选项 + 关键词 + 解析 + 教材锚点 + PPT 溯源）打上精确知识点标签；
 *   2. 结合「细粒度物理考点 + 教材逐字 corpusId + 精讲母题簇 + 同课件页码窗口 + 核心术语」
 *      定位全库同考点关联题（客观题不设小截断，全部纳入强化队列）；
 *   3. 错题触发时将原题重刷与同考点关联题按防连续算法交错追加至答题卡末尾，且与原卷状态完全隔离。
 */
export const PHYS_KNOWLEDGE_TAXONOMY: readonly PhysKnowledgeNode[] = [
  // ---------------- 第 11 章 静电场（3 类） ----------------
  {
    id: 'ch11-coulomb-superpos',
    chapterId: 'ch11',
    label: '库仑定律、场强叠加与电偶极子',
    patterns: [
      /(库仑|点电荷|电偶极子|偶极矩|带电圆环|带电圆盘|带电细棒|缺口|场强.*叠加|电场强度.*叠加)/i,
    ],
    coreKeywords: ['库仑定律', '电偶极子', '偶极矩', '带电圆环', '带电圆盘', '缺口', '场强'],
    sectionHints: ['11.1', '11.2', '11.3'],
  },
  {
    id: 'ch11-gauss',
    chapterId: 'ch11',
    label: '电通量与静电场高斯定理',
    patterns: [
      /(高斯定理|电通量|高斯面|立方体|正方体|均匀带电球|带电球壳|非均匀.*球|体电荷密度|偏心.*腔|割补|挖去|无限长.*带电圆柱|无限大.*带电平面|电荷面密度)/i,
    ],
    coreKeywords: ['高斯定理', '电通量', '高斯面', '带电球面', '带电平面', '立方体'],
    sectionHints: ['11.4', '11.5'],
  },
  {
    id: 'ch11-potential',
    chapterId: 'ch11',
    label: '电势计算、等势面与电势梯度',
    patterns: [
      /(电势|电位|等势面|电势差|电势能|电势梯度|环路定理.*静电|保守场|电场力.*功)/i,
    ],
    coreKeywords: ['电势', '等势面', '电势差', '电势能', '梯度', '保守场'],
    sectionHints: ['11.6', '11.7', '11.8'],
  },

  // ---------------- 第 12 章 导体与电介质（2 类） ----------------
  {
    id: 'ch12-conductor',
    chapterId: 'ch12',
    label: '导体静电平衡、空腔屏蔽与接地',
    patterns: [
      /(静电平衡|静电屏蔽|空腔导体|导体球壳|金属球|金属板|接地|感应电荷|孤立导体|导体表面)/i,
    ],
    coreKeywords: ['静电平衡', '静电屏蔽', '空腔导体', '接地', '感应电荷', '金属球壳'],
    sectionHints: ['12.1', '12.2'],
  },
  {
    id: 'ch12-dielectric-cap',
    chapterId: 'ch12',
    label: '电介质极化、电位移 D 与电容能量',
    patterns: [
      /(电介质|介电常数|极化|极化强度|有极分子|无极分子|双层介质|电位移|束缚电荷|电容器|平行板|极板|断开电源|接电源|电场能量|能量密度)/i,
    ],
    coreKeywords: ['电介质', '电位移矢量', '电容器', '平行板', '束缚电荷', '电场能量'],
    sectionHints: ['12.3', '12.4', '12.5', '12.6'],
  },

  // ---------------- 第 13 章 恒定磁场（4 类） ----------------
  {
    id: 'ch13-biotsavart',
    chapterId: 'ch13',
    label: '毕奥-萨伐尔定律与载流导线磁场叠加',
    patterns: [
      /(毕奥|萨伐尔|电流元|半无限长|圆弧|半圆|载流圆环|圆线圈|长直导线.*磁感应|电流密度)/i,
    ],
    coreKeywords: ['毕奥-萨伐尔', '圆弧', '长直导线', '圆线圈', '磁感应强度', '电流密度'],
    sectionHints: ['13.1', '13.2', '13.3'],
  },
  {
    id: 'ch13-ampere',
    chapterId: 'ch13',
    label: '安培环路定理与轴对称磁场',
    patterns: [
      /(安培环路|环路定理|同轴电缆|螺线管|螺绕环|载流圆柱|实心圆柱|空心圆柱|偏心.*空腔|载流平面|磁场.*高斯定理|磁通量)/i,
    ],
    coreKeywords: ['安培环路定理', '同轴电缆', '螺线管', '螺绕环', '载流圆柱', '磁通量'],
    sectionHints: ['13.4', '13.5'],
  },
  {
    id: 'ch13-lorentz-ampere-force',
    chapterId: 'ch13',
    label: '洛伦兹力、安培力、磁力矩与霍尔效应',
    patterns: [
      /(洛伦兹|回旋|螺距|质谱仪|安培力|载流导线.*力|磁力矩|磁矩|霍尔|载流子|迁移率|高斯计|速度选择器|带电粒子.*磁场)/i,
    ],
    coreKeywords: ['洛伦兹力', '安培力', '磁力矩', '霍尔效应', '载流子', '回旋半径'],
    sectionHints: ['13.6', '13.7'],
  },
  {
    id: 'ch13-mag-media',
    chapterId: 'ch13',
    label: '磁介质、磁场强度 H 与磁化',
    patterns: [
      /(磁介质|磁场强度|顺磁|抗磁|铁磁|磁化|磁导率|磁滞回线|居里)/i,
    ],
    coreKeywords: ['磁介质', '磁场强度', '顺磁质', '抗磁质', '铁磁质', '磁化'],
    sectionHints: ['13.8', '13.9'],
  },

  // ---------------- 第 14 章 电磁感应与电磁场（3 类） ----------------
  {
    id: 'ch14-motional-emf',
    chapterId: 'ch14',
    label: '法拉第定律、楞次定律与动生电动势',
    patterns: [
      /(法拉第|楞次|动生|切割磁感线|导体棒|金属棒|转动.*电动势|金属半圆|拉出.*磁场|收尾速度|焦耳热|滑轨|导轨|感应电流)/i,
    ],
    coreKeywords: ['法拉第定律', '楞次定律', '动生电动势', '导体棒', '切割磁感线'],
    sectionHints: ['14.1', '14.2', '14.3'],
  },
  {
    id: 'ch14-induced-efield',
    chapterId: 'ch14',
    label: '感生电动势与涡旋电场',
    patterns: [
      /(感生|涡旋电场|感生电场|贝塔加速器|电子感应加速器|变化.*磁场.*电场|\\oint.*E|螺线管.*变化)/i,
    ],
    coreKeywords: ['感生电动势', '涡旋电场', '感生电场', '变化磁场'],
    sectionHints: ['14.4'],
  },
  {
    id: 'ch14-inductance-maxwell',
    chapterId: 'ch14',
    label: '自感互感、磁能、位移电流与电磁波',
    patterns: [
      /(自感|互感|顺接|反接|RL\s*电路|时间常数|磁场能量|磁能|位移电流|全电流|麦克斯韦|电磁波|坡印廷|能流密度|光压|辐射压)/i,
    ],
    coreKeywords: ['自感', '互感', '磁场能量', '位移电流', '麦克斯韦', '电磁波'],
    sectionHints: ['14.5', '14.6', '14.7', '14.8'],
  },

  // ---------------- 第 15 章 狭义相对论（2 类） ----------------
  {
    id: 'ch15-spacetime',
    chapterId: 'ch15',
    label: '狭义相对论假设、时空变换与速度合成',
    patterns: [
      /(基本假设|光速不变|同时|时间延缓|时钟|长度收缩|固有长度|固有时间|倾角|洛伦兹变换|速度变换|多普勒|时空间隔|类时|类空|火箭|飞船|宇航员)/i,
    ],
    coreKeywords: ['基本假设', '同时相对性', '时间延缓', '长度收缩', '洛伦兹变换', '速度变换'],
    sectionHints: ['15.1', '15.2', '15.3', '15.4'],
  },
  {
    id: 'ch15-dynamics',
    chapterId: 'ch15',
    label: '相对论质速、动能与能量-动量关系',
    patterns: [
      /(质速|静止质量|静能|相对论动能|能量.*动量|加速.*做功|0\.6\s*c|0\.8\s*c|MeV)/i,
    ],
    coreKeywords: ['质速关系', '静能', '相对论动能', '能量动量', '洛伦兹因子'],
    sectionHints: ['15.5', '15.6'],
  },

  // ---------------- 第 16 章 量子物理基础（8 类细粒度拆分） ----------------
  {
    id: 'ch16-blackbody',
    chapterId: 'ch16',
    label: '黑体辐射、维恩位移与普朗克能量子',
    patterns: [
      /(黑体|绝对黑体|辐出度|单色辐出度|斯特藩|玻尔兹曼|维恩|峰值波长|能量子|热辐射)/i,
    ],
    coreKeywords: ['黑体辐射', '斯特藩', '维恩位移', '辐出度', '普朗克', '能量子'],
    sectionHints: ['16.1', '16.2'],
  },
  {
    id: 'ch16-photoelectric',
    chapterId: 'ch16',
    label: '光电效应、遏止电压与爱因斯坦方程',
    patterns: [
      /(光电效应|遏止电压|红限|截止频率|逸出功|光电子|饱和光电流|爱因斯坦.*光电)/i,
    ],
    coreKeywords: ['光电效应', '遏止电压', '红限', '逸出功', '光电子'],
    sectionHints: ['16.3'],
  },
  {
    id: 'ch16-compton',
    chapterId: 'ch16',
    label: '康普顿散射与光子动量守恒',
    patterns: [
      /(康普顿|散射波长|康普顿波长|反冲电子|X\s*射线.*散射|散射角.*波长)/i,
    ],
    coreKeywords: ['康普顿散射', '康普顿波长', '反冲电子', '散射光子'],
    sectionHints: ['16.4'],
  },
  {
    id: 'ch16-bohr',
    chapterId: 'ch16',
    label: '玻尔氢原子理论、能级跃迁与光谱系',
    patterns: [
      /(玻尔|氢原子.*能级|类氢|弗兰克|杜安|伦琴|能级跃迁|跃迁.*光子|赖曼|巴耳末|帕邢|里德伯|电离能|基态.*激发态)/i,
    ],
    coreKeywords: ['玻尔理论', '氢原子能级', '跃迁', '赖曼系', '巴耳末系', '里德伯'],
    sectionHints: ['16.5'],
  },
  {
    id: 'ch16-debroglie',
    chapterId: 'ch16',
    label: '德布罗意物质波与电子衍射',
    patterns: [
      /(德布罗意|物质波|电子衍射|戴维孙|革末|实物粒子.*波动性|波粒二象性)/i,
    ],
    coreKeywords: ['德布罗意波', '物质波', '电子衍射', '波粒二象性'],
    sectionHints: ['16.6'],
  },
  {
    id: 'ch16-uncertainty',
    chapterId: 'ch16',
    label: '海森堡不确定关系与波包局域化',
    patterns: [
      /(不确定关系|测不准|海森堡|不确定度|\\Delta\s*x.*\\Delta\s*p|\\Delta\s*E.*\\Delta\s*t|波包|单缝.*电子)/i,
    ],
    coreKeywords: ['不确定关系', '不确定度', '波包', '海森堡'],
    sectionHints: ['16.6', '16.7'],
  },
  {
    id: 'ch16-wavefn-well',
    chapterId: 'ch16',
    label: '波函数统计诠释、定态薛定谔方程与一维势阱',
    patterns: [
      /(波函数|概率密度|归一化|标准条件|单值.*有限.*连续|薛定谔|定态|无限深.*势阱|一维势阱|时间因子)/i,
    ],
    coreKeywords: ['波函数', '概率密度', '归一化', '薛定谔方程', '一维势阱', '定态'],
    sectionHints: ['16.7', '16.8', '16.9'],
  },
  {
    id: 'ch16-tunnel-osc',
    chapterId: 'ch16',
    label: '一维方势垒隧道效应与一维线性谐振子',
    patterns: [
      /(势垒|隧道效应|透射系数|反射系数|扫描隧道|STM|谐振子|零点能|能级间距.*\\hbar|\\frac\{1\}\{2\}\\hbar\\omega)/i,
    ],
    coreKeywords: ['势垒', '隧道效应', '透射系数', '谐振子', '零点能'],
    sectionHints: ['16.9', '16.10'],
  },
  {
    id: 'ch16-operators-commutator',
    chapterId: 'ch16',
    label: '力学量算符、厄米算符与基本对易关系',
    patterns: [
      /(算符|对易|对易关系|对易子|\[.*,\s*.*\]|厄米|哈密顿|动能算符|动量算符|角动量算符|本征值|本征函数|共同本征)/i,
    ],
    coreKeywords: ['力学量算符', '对易关系', '厄米算符', '动量算符', '动能算符', '角动量算符'],
    sectionHints: ['16.10', '16.11'],
  },
  {
    id: 'ch16-degeneracy-qnum',
    chapterId: 'ch16',
    label: '氢原子四个量子数、能级简并度与泡利原理',
    patterns: [
      /(简并|简并度|n\^2|2n\^2|四个量子数|主量子数|角量子数|磁量子数|自旋量子数|电子自旋|费米子|玻色子|斯特恩|盖拉赫|泡利|壳层|支壳层|空间量子化)/i,
    ],
    coreKeywords: ['简并度', '能级简并', '量子数', '电子自旋', '泡利不相容', '壳层'],
    sectionHints: ['16.11', '16.12', '16.13', '16.14'],
  },

  // ---------------- 第 17 章 激光与固体能带（2 类） ----------------
  {
    id: 'ch17-laser',
    chapterId: 'ch17',
    label: '激光原理、受激辐射、粒子数反转与全息',
    patterns: [
      /(激光|受激辐射|自发辐射|受激吸收|粒子数反转|亚稳态|光学谐振腔|谐振腔|纵模|三能级|四能级|泵浦|全息|方向性|单色性|相干性)/i,
    ],
    coreKeywords: ['激光', '受激辐射', '粒子数反转', '谐振腔', '全息'],
    sectionHints: ['17.1', '17.2'],
  },
  {
    id: 'ch17-band-semi',
    chapterId: 'ch17',
    label: '固体能带结构、导体/绝缘体与半导体',
    patterns: [
      /(能带|能带交叠|价带|导带|禁带|满带|费米能级|超导|迈斯纳|半导体|绝缘体|本征半导体|杂质半导体|N\s*型|P\s*型|空穴|施主|受主|PN\s*结)/i,
    ],
    coreKeywords: ['能带', '价带', '导带', '禁带', '半导体', '空穴'],
    sectionHints: ['17.3', '17.4'],
  },
] as const;

const NODE_BY_ID: Record<string, PhysKnowledgeNode> = Object.fromEntries(
  PHYS_KNOWLEDGE_TAXONOMY.map((n) => [n.id, n]),
);

const STOP_WORDS = new Set([
  '计算',
  '选择题',
  '单选题',
  '多选题',
  '判断题',
  '填空题',
  '问答题',
  '习题',
  '作业',
  '例题',
  '如图所示',
  '如图所示的',
  '真空中',
  '已知',
  '下列',
  '关于',
  '错误',
  '正确',
  '大学物理',
]);

export interface McqClassificationProfile {
  categories: string[];
  categoryLabels: string[];
  corpusIds: Set<string>;
  sections: Set<string>;
  pptRefs: Array<{ docFile: string; slideNum: number }>;
  relatedProblemId?: string;
  keywords: Set<string>;
}

function normalizeSectionPrefix(sec?: string): string | null {
  if (!sec) return null;
  const m = sec.match(/(\d+\.\d+(?:\.\d+)?)/);
  return m ? m[1] : null;
}

function extractTokens(text: string): Set<string> {
  const out = new Set<string>();
  const parts = text
    .split(/[\s/、，,：:；;·\-—()（）【】《》「」+=*$\\{}]+/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));
  for (const p of parts) {
    out.add(p);
  }
  return out;
}

export function isObjectiveReinforceable(q: MockQuestion): boolean {
  return (
    Boolean(q.answerKeys && q.answerKeys.length > 0) &&
    (q.type === '单选题' || q.type === '多选题' || q.type === '判断题')
  );
}

export function classifyPhysQuestion(q: MockQuestion): McqClassificationProfile {
  const hay = [
    q.stemMarkdown,
    q.options.map((o) => o.text).join(' '),
    q.searchKeyword ?? '',
    q.sourceLabel ?? '',
    q.answerMarkdown.slice(0, 380),
  ].join(' ');

  const corpusIds = new Set<string>();
  const sections = new Set<string>();
  for (const a of q.anchors ?? []) {
    if (a.corpusId) corpusIds.add(a.corpusId);
    const sp = normalizeSectionPrefix(a.section);
    if (sp) sections.add(sp);
  }

  const pptRefs = (q.pptAnchors ?? []).map((p) => ({
    docFile: p.docFile,
    slideNum: p.slideNum,
  }));

  const scored: Array<{ id: string; score: number }> = [];
  for (const node of PHYS_KNOWLEDGE_TAXONOMY) {
    let sc = 0;
    for (const pat of node.patterns) {
      if (pat.test(hay)) sc += 6;
    }
    if (q.chapterId === node.chapterId && sc > 0) {
      sc += 4;
    }
    let secHit = false;
    for (const sh of node.sectionHints) {
      for (const sec of sections) {
        if (sec === sh || sec.startsWith(`${sh}.`) || sh.startsWith(`${sec}.`)) {
          secHit = true;
          break;
        }
      }
      if (secHit) break;
    }
    if (secHit) {
      sc += sc > 0 ? 3 : q.chapterId === node.chapterId ? 3 : 0;
    }
    const kwLower = (q.searchKeyword ?? '').toLowerCase();
    for (const ck of node.coreKeywords) {
      if (kwLower && kwLower.includes(ck.toLowerCase())) {
        sc += 3;
        break;
      }
    }
    if (sc >= 3) {
      scored.push({ id: node.id, score: sc });
    }
  }
  scored.sort((a, b) => b.score - a.score);

  const topScore = scored[0]?.score ?? 0;
  let categories = scored
    .filter((c, i) => i === 0 || (i < 2 && c.score >= Math.max(12, topScore - 1)))
    .map((c) => c.id);

  if (categories.length === 0) {
    const chFallback = PHYS_KNOWLEDGE_TAXONOMY.find((n) => n.chapterId === q.chapterId);
    if (chFallback) categories = [chFallback.id];
  }

  const keywords = extractTokens(`${q.searchKeyword ?? ''}`);
  const hayLower = hay.toLowerCase();
  for (const cid of categories) {
    const node = NODE_BY_ID[cid];
    if (!node) continue;
    for (const kw of node.coreKeywords) {
      if (hayLower.includes(kw.toLowerCase())) {
        keywords.add(kw.toLowerCase());
      }
    }
  }

  return {
    categories,
    categoryLabels: categories.map((id) => NODE_BY_ID[id]?.label ?? id),
    corpusIds,
    sections,
    pptRefs,
    relatedProblemId: q.relatedProblemId,
    keywords,
  };
}

export interface RelatedMcqMatch {
  question: MockQuestion;
  score: number;
  reasons: string[];
}

/**
 * 复用 ds-exam-studio 的 4 维精准关联匹配引擎：
 *   1) 同细粒度物理考点节点 (+44)
 *   2) 同章教材逐字 corpusId 锚点 (+36，上限 3 处)
 *   3) 同精讲母题簇 (+24)
 *   4) 同 PPT 课件邻近页码窗口 (+28)
 *   5) 核心物理术语交叉 (+8，上限 24)
 * 客观题错题返回全库所有同考点客观题（不设小截断）；主观题返回高相关同考点题（上限 24）。
 */
export function findAllRelatedPhysQuestions(
  missed: MockQuestion,
  allQuestions: MockQuestion[],
  excludeDedupeKeys: Set<string>,
  profileCache?: Map<string, McqClassificationProfile>,
): { triggerProfile: McqClassificationProfile; matches: RelatedMcqMatch[] } {
  const getProfile = (q: MockQuestion) => {
    const cached = profileCache?.get(q.dedupeKey);
    if (cached) return cached;
    const p = classifyPhysQuestion(q);
    profileCache?.set(q.dedupeKey, p);
    return p;
  };

  const triggerProfile = getProfile(missed);
  const triggerCatSet = new Set(triggerProfile.categories);
  const missedIsObj = isObjectiveReinforceable(missed);
  const seen = new Set<string>(excludeDedupeKeys);
  seen.add(missed.dedupeKey);

  const matches: RelatedMcqMatch[] = [];

  for (const cand of allQuestions) {
    if (seen.has(cand.dedupeKey)) continue;
    if (missedIsObj && !isObjectiveReinforceable(cand)) continue;

    const cp = getProfile(cand);
    let score = 0;
    const reasons: string[] = [];

    const sharedCats = cp.categories.filter((c) => triggerCatSet.has(c));
    if (sharedCats.length > 0) {
      score += 44 * sharedCats.length;
      reasons.push(`同考点：${sharedCats.map((id) => NODE_BY_ID[id]?.label ?? id).join(' / ')}`);
    }

    const sharedCorpus: string[] = [];
    if (cand.chapterId === missed.chapterId) {
      for (const cid of cp.corpusIds) {
        if (triggerProfile.corpusIds.has(cid)) sharedCorpus.push(cid);
      }
    }
    if (sharedCorpus.length > 0) {
      score += 36 * Math.min(3, sharedCorpus.length);
      reasons.push(`同教材溯源（${sharedCorpus.length} 处）`);
    }

    if (
      triggerProfile.relatedProblemId &&
      cp.relatedProblemId &&
      triggerProfile.relatedProblemId === cp.relatedProblemId
    ) {
      score += 24;
      reasons.push('同母题精讲簇');
    }

    if (cand.chapterId === missed.chapterId) {
      let pptHit = false;
      for (const p1 of triggerProfile.pptRefs) {
        for (const p2 of cp.pptRefs) {
          if (p1.docFile === p2.docFile && Math.abs(p1.slideNum - p2.slideNum) <= 8) {
            score += 28;
            reasons.push(`同课件溯源（${p1.docFile.replace(/\.pdf$/i, '')} P${p2.slideNum}）`);
            pptHit = true;
            break;
          }
        }
        if (pptHit) break;
      }
    }

    const sharedKws: string[] = [];
    for (const kw of cp.keywords) {
      if (triggerProfile.keywords.has(kw)) sharedKws.push(kw);
    }
    if (sharedKws.length > 0) {
      score += Math.min(24, sharedKws.length * 8);
      if (reasons.length === 0 || sharedKws.length >= 2) {
        reasons.push(`关键词交叉：${sharedKws.slice(0, 3).join(' / ')}`);
      }
    }

    const passes =
      sharedCats.length > 0 ||
      (cand.chapterId === missed.chapterId && sharedCorpus.length >= 2 && sharedKws.length >= 1);
    if (passes) {
      seen.add(cand.dedupeKey);
      const sameTypeBonus = cand.type === missed.type ? 12 : 0;
      const realExamBonus = cand.isRealExam ? 8 : 0;
      matches.push({
        question: cand,
        score: score + sameTypeBonus + realExamBonus,
        reasons: reasons.slice(0, 2),
      });
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const sameChA = a.question.chapterId === missed.chapterId ? 1 : 0;
    const sameChB = b.question.chapterId === missed.chapterId ? 1 : 0;
    if (sameChB !== sameChA) return sameChB - sameChA;
    return a.question.id.localeCompare(b.question.id);
  });

  const finalMatches = missedIsObj ? matches : matches.slice(0, 24);
  return { triggerProfile, matches: finalMatches };
}

/* ============================================================================
 * ds-exam-studio 架构：独立隔离强化队列 + 持久化 + 防连续三重复交错调度
 * ============================================================================ */

export interface ReinforceEntry {
  uid: string;
  role: 'retry' | 'related';
  originId: string;
  originDedupeKey: string;
  repeatIndex?: number;
  repeatTotal?: number;
  tag: string;
  reasons: string[];
  triggerCategories?: string[];
  question: MockQuestion;
}

export interface ReinforceAttemptState {
  selected: string[];
  submitted: boolean;
  rating?: 'mastered' | 'fuzzy' | 'missed';
  note?: string;
  showAns?: boolean;
}

export interface StoredReinforceEntry {
  uid: string;
  role: 'retry' | 'related';
  originId: string;
  originDedupeKey: string;
  repeatIndex?: number;
  repeatTotal?: number;
  tag: string;
  reasons: string[];
  triggerCategories?: string[];
  questionId: string;
}

export interface StoredDeckReinforcement {
  cleared?: boolean;
  seq: number;
  entries: StoredReinforceEntry[];
  attempts: Record<string, ReinforceAttemptState>;
  categories?: string[];
}

export type StoredReinforcementMap = Record<string, StoredDeckReinforcement>;

export const REINF_STORAGE_KEY = 'phys-exam-studio-reinf-v2';

export function loadStoredReinforcementMap(): StoredReinforcementMap {
  try {
    const raw = window.localStorage.getItem(REINF_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as StoredReinforcementMap;
  } catch {
    return {};
  }
}

export function saveStoredReinforcementMap(map: StoredReinforcementMap): void {
  try {
    window.localStorage.setItem(REINF_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function serializeReinforceEntries(entries: ReinforceEntry[]): StoredReinforceEntry[] {
  return entries.map((e) => ({
    uid: e.uid,
    role: e.role,
    originId: e.originId,
    originDedupeKey: e.originDedupeKey,
    repeatIndex: e.repeatIndex,
    repeatTotal: e.repeatTotal,
    tag: e.tag,
    reasons: e.reasons,
    triggerCategories: e.triggerCategories,
    questionId: e.question.id,
  }));
}

export function hydrateReinforceEntries(
  stored: StoredReinforceEntry[],
  qById: Map<string, MockQuestion>,
  qByDedupeKey?: Map<string, MockQuestion>,
): ReinforceEntry[] {
  const out: ReinforceEntry[] = [];
  for (const item of stored) {
    const q = qById.get(item.questionId) ?? qByDedupeKey?.get(item.originDedupeKey);
    if (!q) continue;
    out.push({
      uid: item.uid,
      role: item.role,
      originId: item.originId,
      originDedupeKey: item.originDedupeKey || q.dedupeKey,
      repeatIndex: item.repeatIndex,
      repeatTotal: item.repeatTotal,
      tag: item.tag,
      reasons: Array.isArray(item.reasons) ? item.reasons : [],
      triggerCategories: Array.isArray(item.triggerCategories) ? item.triggerCategories : undefined,
      question: q,
    });
  }
  return out;
}

function interleavePendingReinforce(
  pending: ReinforceEntry[],
  prevTailKey?: string,
  prevTailRunLen = 0,
): ReinforceEntry[] {
  if (pending.length <= 1) return pending;

  interface Bucket {
    baseKey: string;
    isRetry: boolean;
    items: ReinforceEntry[];
    lastPlacedAt: number;
    priority: number;
  }

  const map = new Map<string, Bucket>();
  pending.forEach((entry, idx) => {
    const baseKey = entry.question.dedupeKey;
    let b = map.get(baseKey);
    if (!b) {
      b = {
        baseKey,
        isRetry: entry.role === 'retry',
        items: [],
        lastPlacedAt: -1000,
        priority: idx,
      };
      map.set(baseKey, b);
    }
    b.items.push(entry);
    if (entry.role === 'retry') b.isRetry = true;
  });

  for (const b of map.values()) {
    if (b.items.length > 1) {
      b.items.sort((a, c) => (a.repeatIndex ?? 99) - (c.repeatIndex ?? 99));
    }
  }

  const buckets = Array.from(map.values());
  const total = pending.length;
  const out: ReinforceEntry[] = [];
  let lastKey = prevTailKey ?? '';
  let runLen = prevTailRunLen;

  for (let step = 0; step < total; step += 1) {
    const remaining = total - step;
    const nonEmpty = buckets.filter((b) => b.items.length > 0);
    if (nonEmpty.length === 0) break;

    const diffFromLast = nonEmpty.filter((b) => b.baseKey !== lastKey);
    const safeFromTriple = nonEmpty.filter((b) => !(b.baseKey === lastKey && runLen >= 2));
    const pool =
      diffFromLast.length > 0
        ? diffFromLast
        : safeFromTriple.length > 0
          ? safeFromTriple
          : nonEmpty;

    const dueRetries = pool.filter((b) => {
      if (!b.isRetry) return false;
      const k = b.items.length;
      if (k >= Math.ceil(remaining / 2)) return true;
      const idealGap = Math.max(2, Math.floor(remaining / (k + 1)));
      if (b.lastPlacedAt < 0) {
        const hasRelated = pool.some((x) => !x.isRetry);
        return !hasRelated || step >= Math.min(2, idealGap);
      }
      return step - b.lastPlacedAt >= idealGap;
    });

    let chosen: Bucket;
    if (dueRetries.length > 0) {
      dueRetries.sort((a, b) => b.items.length - a.items.length || a.lastPlacedAt - b.lastPlacedAt);
      chosen = dueRetries[0];
    } else {
      const relPool = pool.filter((b) => !b.isRetry);
      if (relPool.length > 0) {
        relPool.sort((a, b) => a.priority - b.priority);
        chosen = relPool[0];
      } else {
        pool.sort((a, b) => b.items.length - a.items.length || a.lastPlacedAt - b.lastPlacedAt);
        chosen = pool[0];
      }
    }

    const next = chosen.items.shift()!;
    chosen.lastPlacedAt = step;
    out.push(next);
    if (chosen.baseKey === lastKey) {
      runLen += 1;
    } else {
      lastKey = chosen.baseKey;
      runLen = 1;
    }
  }

  return out;
}

/**
 * 错题触发强化追加：3 遍原题重刷（强化区再错追加 2 遍）+ 全库同考点关联题，
 * 自动锁定已作答或当前正在查看位置之前的所有槽位，防连续交错排布剩余未做题。
 */
export function appendReinforcementForMisses(opts: {
  missedList: MockQuestion[];
  allQuestions: MockQuestion[];
  baseDeckDedupeKeys: Set<string>;
  existingQueue: ReinforceEntry[];
  attemptMap: Record<string, ReinforceAttemptState>;
  seqStart: number;
  pinnedQueueIndex?: number;
  allowRetrigger?: boolean;
  profileCache?: Map<string, McqClassificationProfile>;
}): {
  nextQueue: ReinforceEntry[];
  nextSeq: number;
  addedRepeats: number;
  addedRelated: number;
  triggerCategories: string[];
} {
  const {
    missedList,
    allQuestions,
    baseDeckDedupeKeys,
    existingQueue,
    attemptMap,
    pinnedQueueIndex,
    allowRetrigger = false,
    profileCache,
  } = opts;

  let seq = opts.seqStart;
  if (missedList.length === 0) {
    return {
      nextQueue: existingQueue,
      nextSeq: seq,
      addedRepeats: 0,
      addedRelated: 0,
      triggerCategories: [],
    };
  }

  const frozenCount =
    pinnedQueueIndex !== undefined && pinnedQueueIndex >= 0
      ? Math.min(existingQueue.length, pinnedQueueIndex + 1)
      : 0;

  const frozenPrefix = existingQueue.slice(0, frozenCount);
  const lockedAfter: ReinforceEntry[] = [];
  const pending: ReinforceEntry[] = [];

  for (let i = frozenCount; i < existingQueue.length; i += 1) {
    const entry = existingQueue[i];
    const st = attemptMap[entry.uid];
    if (st?.submitted || st?.rating) {
      lockedAfter.push(entry);
    } else {
      pending.push(entry);
    }
  }
  const locked = [...frozenPrefix, ...lockedAfter];

  const usedRelatedDedupeKeys = new Set<string>(baseDeckDedupeKeys);
  for (const e of existingQueue) {
    usedRelatedDedupeKeys.add(e.question.dedupeKey);
  }

  const newItems: ReinforceEntry[] = [];
  let addedRepeats = 0;
  let addedRelated = 0;
  const catSet = new Set<string>();

  for (const wrongQ of missedList) {
    const alreadyTriggeredBase = existingQueue.some(
      (e) => e.originDedupeKey === wrongQ.dedupeKey && e.role === 'retry',
    );
    if (alreadyTriggeredBase && !allowRetrigger) {
      continue;
    }

    const { triggerProfile, matches } = findAllRelatedPhysQuestions(
      wrongQ,
      allQuestions,
      usedRelatedDedupeKeys,
      profileCache,
    );
    for (const lbl of triggerProfile.categoryLabels) {
      catSet.add(lbl);
    }

    const repeatCount = allowRetrigger ? 2 : 3;
    const batch: ReinforceEntry[] = [];

    for (let repIdx = 1; repIdx <= repeatCount; repIdx += 1) {
      seq += 1;
      batch.push({
        uid: `rf-retry-${wrongQ.id}-r${repIdx}-${seq}`,
        role: 'retry',
        originId: wrongQ.id,
        originDedupeKey: wrongQ.dedupeKey,
        repeatIndex: repIdx,
        repeatTotal: repeatCount,
        tag: allowRetrigger
          ? `原题再刷 ${repIdx}/${repeatCount}`
          : `原题重刷 ${repIdx}/${repeatCount}`,
        reasons: [
          allowRetrigger
            ? `强化区再错原题重练（第 ${repIdx}/${repeatCount} 遍）`
            : `错题原题乱序重刷（第 ${repIdx}/${repeatCount} 遍）`,
        ],
        triggerCategories: triggerProfile.categoryLabels,
        question: wrongQ,
      });
      addedRepeats += 1;
    }

    for (const rel of matches) {
      seq += 1;
      usedRelatedDedupeKeys.add(rel.question.dedupeKey);
      batch.push({
        uid: `rf-rel-${wrongQ.id}-${rel.question.id}-${seq}`,
        role: 'related',
        originId: wrongQ.id,
        originDedupeKey: wrongQ.dedupeKey,
        tag: rel.reasons[0] ?? '同考点强化',
        reasons: rel.reasons,
        triggerCategories: triggerProfile.categoryLabels,
        question: rel.question,
      });
      addedRelated += 1;
    }

    newItems.push(...batch);
  }

  if (newItems.length === 0) {
    return {
      nextQueue: existingQueue,
      nextSeq: seq,
      addedRepeats: 0,
      addedRelated: 0,
      triggerCategories: Array.from(catSet),
    };
  }

  let prevKey = '';
  let prevRun = 0;
  for (const it of locked) {
    if (it.question.dedupeKey === prevKey) prevRun += 1;
    else {
      prevKey = it.question.dedupeKey;
      prevRun = 1;
    }
  }

  const interleaved = interleavePendingReinforce([...pending, ...newItems], prevKey, prevRun);

  return {
    nextQueue: [...locked, ...interleaved],
    nextSeq: seq,
    addedRepeats,
    addedRelated,
    triggerCategories: Array.from(catSet),
  };
}

/** Triggers a UTF-8 Markdown file download */
export function downloadTextFile(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Builds a chapter-grouped Markdown wrong-question notebook for Univ Physics A(2) */
export function buildWrongBookMarkdown(
  wrongQuestions: MockQuestion[],
  practiceState: MockPracticeState,
  chapters: Chapter[],
): string {
  const today = new Date().toISOString().slice(0, 10);
  const chTitleMap = new Map<string, string>();
  chapters.forEach((c) => {
    chTitleMap.set(c.id, `第 ${c.num} 章 ${c.title}`);
  });

  const grouped = new Map<string, MockQuestion[]>();
  for (const q of wrongQuestions) {
    const list = grouped.get(q.chapterId) ?? [];
    list.push(q);
    grouped.set(q.chapterId, list);
  }

  const lines: string[] = [
    `# 广工《大学物理 A(2)》错题本导出（${today}）`,
    '',
    `> 共计 **${wrongQuestions.length}** 道待消灭错题 · 来源：大学物理 A(2) 备考工作台`,
    '',
  ];

  for (const ch of chapters) {
    const qs = grouped.get(ch.id);
    if (!qs || qs.length === 0) continue;
    lines.push(`## ${chTitleMap.get(ch.id) ?? ch.id}（${qs.length} 题）`, '');
    qs.forEach((q, idx) => {
      const sel = practiceState.selectedOptions[q.dedupeKey];
      const draft = practiceState.selfNotes[q.dedupeKey]?.trim();
      lines.push(`### ${idx + 1}. [${q.id}] ${q.type}（${q.sourceLabel ?? `套卷 ${q.paperId}`}）`, '');
      lines.push(q.stemMarkdown.trim(), '');
      if (q.options.length > 0) {
        q.options.forEach((o) => {
          lines.push(`- **${o.key}.** ${o.text}`);
        });
        lines.push('');
      }
      if (sel && sel.length > 0) {
        lines.push(`- **我的错选（原卷顺序）**：\`${sel.join('')}\``);
      }
      if (draft) {
        lines.push(`- **我的草稿/笔记**：${draft}`);
      }
      if (q.answerKeys?.length) {
        lines.push(`- **标准答案**：\`${q.answerKeys.join('')}\``);
      }
      lines.push('', '**【参考解析】**', '', q.answerMarkdown.trim(), '');
      if (q.anchors.length > 0) {
        const loc = q.anchors.map((a) => `${a.chapter} ${a.section}（${a.page}）`).join('；');
        lines.push(`> 教材依据：${loc}`, '');
      }
      lines.push('---', '');
    });
  }

  return lines.join('\n');
}
