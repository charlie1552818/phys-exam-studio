import type { MockQuestion } from '../types';

export interface PhysKnowledgeNode {
  id: string;
  chapterId: 'ch11' | 'ch12' | 'ch13' | 'ch14' | 'ch15' | 'ch16' | 'ch17';
  label: string;
  patterns: RegExp[];
  coreKeywords: string[];
}

/**
 * 大学物理 A(2) 精细知识点分类树（覆盖第 11–17 章共 18 个高频考点节点），
 * 用于错题触发时精准定位同考点/同 PPT 溯源/同精讲母题的变式补强题，
 * 并通过防连续三重复调度算法交错追加至答题卡末尾。
 */
export const PHYS_KNOWLEDGE_TAXONOMY: readonly PhysKnowledgeNode[] = [
  // Ch11
  {
    id: 'ch11-coulomb-superpos',
    chapterId: 'ch11',
    label: '库仑定律、场强叠加与电偶极子',
    patterns: [/(库仑|点电荷|电偶极子|偶极矩|带电圆环|带电圆盘|带电细棒|缺口|场强.*叠加)/i],
    coreKeywords: ['库仑定律', '电偶极子', '带电圆环', '带电圆盘', '缺口', '场强'],
  },
  {
    id: 'ch11-gauss',
    chapterId: 'ch11',
    label: '电通量与静电场高斯定理',
    patterns: [/(高斯定理|电通量|高斯面|立方体|正方体|均匀带电球|无限长.*带电圆柱|无限大.*带电平面)/i],
    coreKeywords: ['高斯定理', '电通量', '高斯面', '带电球面', '带电平面', '立方体'],
  },
  {
    id: 'ch11-potential',
    chapterId: 'ch11',
    label: '电势计算、等势面与电势梯度',
    patterns: [/(电势|电位|等势面|电势差|电势能|电势梯度|环路定理.*静电|保守场|电场力.*功)/i],
    coreKeywords: ['电势', '等势面', '电势差', '电势能', '梯度', '保守场'],
  },
  // Ch12
  {
    id: 'ch12-conductor',
    chapterId: 'ch12',
    label: '导体静电平衡、空腔屏蔽与接地',
    patterns: [/(静电平衡|静电屏蔽|空腔导体|导体球壳|金属球|金属板|接地|感应电荷|孤立导体)/i],
    coreKeywords: ['静电平衡', '静电屏蔽', '空腔导体', '接地', '感应电荷', '金属球壳'],
  },
  {
    id: 'ch12-dielectric-cap',
    chapterId: 'ch12',
    label: '电介质极化、有介质高斯定理 D 与电容能量',
    patterns: [/(电介质|介电常数|极化|电位移|束缚电荷|电容器|平行板|极板|断开电源|接电源|电场能量|能量密度)/i],
    coreKeywords: ['电介质', '电位移矢量', '电容器', '平行板', '束缚电荷', '电场能量'],
  },
  // Ch13
  {
    id: 'ch13-biotsavart',
    chapterId: 'ch13',
    label: '毕奥-萨伐尔定律与载流导线磁场叠加',
    patterns: [/(毕奥|萨伐尔|电流元|半无限长|圆弧|半圆|载流圆环|圆线圈|长直导线.*磁感应|电流密度)/i],
    coreKeywords: ['毕奥-萨伐尔', '圆弧', '长直导线', '圆线圈', '磁感应强度', '电流密度'],
  },
  {
    id: 'ch13-ampere',
    chapterId: 'ch13',
    label: '安培环路定理与轴对称磁场（同轴电缆/螺线管）',
    patterns: [/(安培环路|环路定理|同轴电缆|螺线管|螺绕环|载流圆柱|空心圆柱|载流平面|磁场.*高斯定理)/i],
    coreKeywords: ['安培环路定理', '同轴电缆', '螺线管', '螺绕环', '载流圆柱'],
  },
  {
    id: 'ch13-lorentz-ampere-force',
    chapterId: 'ch13',
    label: '洛伦兹力、安培力、磁力矩与霍尔效应',
    patterns: [/(洛伦兹|回旋|安培力|载流导线.*力|磁力矩|磁矩|霍尔|载流子|速度选择器)/i],
    coreKeywords: ['洛伦兹力', '安培力', '磁力矩', '霍尔效应', '载流子', '回旋半径'],
  },
  {
    id: 'ch13-mag-media',
    chapterId: 'ch13',
    label: '磁介质、磁场强度 H 与磁化',
    patterns: [/(磁介质|磁场强度|顺磁|抗磁|铁磁|磁化|磁导率|磁滞回线|居里)/i],
    coreKeywords: ['磁介质', '磁场强度', '顺磁质', '抗磁质', '铁磁质', '磁化'],
  },
  // Ch14
  {
    id: 'ch14-motional-emf',
    chapterId: 'ch14',
    label: '法拉第定律、楞次定律与动生电动势',
    patterns: [/(法拉第|楞次|动生|切割磁感线|导体棒|金属棒|转动.*电动势|金属半圆|拉出.*磁场)/i],
    coreKeywords: ['法拉第定律', '楞次定律', '动生电动势', '导体棒', '切割磁感线'],
  },
  {
    id: 'ch14-induced-efield',
    chapterId: 'ch14',
    label: '感生电动势与涡旋电场',
    patterns: [/(感生|涡旋电场|变化.*磁场.*电场|圆柱.*磁场.*变化|\\oint.*E)/i],
    coreKeywords: ['感生电动势', '涡旋电场', '感生电场', '变化磁场'],
  },
  {
    id: 'ch14-inductance-maxwell',
    chapterId: 'ch14',
    label: '自感互感、磁能、位移电流与电磁波',
    patterns: [/(自感|互感|磁场能量|磁能|位移电流|全电流|麦克斯韦|电磁波|坡印廷|能流密度)/i],
    coreKeywords: ['自感', '互感', '磁场能量', '位移电流', '麦克斯韦', '电磁波'],
  },
  // Ch15
  {
    id: 'ch15-spacetime',
    chapterId: 'ch15',
    label: '狭义相对论假设、时空变换与速度合成',
    patterns: [/(基本假设|光速不变|同时|时间延缓|时钟|长度收缩|固有长度|固有时间|洛伦兹变换|速度变换|火箭|飞船|宇航员)/i],
    coreKeywords: ['基本假设', '同时相对性', '时间延缓', '长度收缩', '洛伦兹变换', '速度变换'],
  },
  {
    id: 'ch15-dynamics',
    chapterId: 'ch15',
    label: '相对论质速、动能与能量-动量关系',
    patterns: [/(质速|静止质量|静能|相对论动能|能量.*动量|加速.*做功|0\.6c|0\.8c|MeV)/i],
    coreKeywords: ['质速关系', '静能', '相对论动能', '能量动量', '洛伦兹因子'],
  },
  // Ch16
  {
    id: 'ch16-radiation-photoelectric',
    chapterId: 'ch16',
    label: '黑体辐射、光电效应与康普顿散射',
    patterns: [/(黑体|斯特藩|维恩|普朗克|光电效应|遏止电压|红限|截止频率|逸出功|光子|康普顿|散射|反冲电子)/i],
    coreKeywords: ['黑体辐射', '光电效应', '遏止电压', '逸出功', '康普顿散射'],
  },
  {
    id: 'ch16-bohr-debroglie',
    chapterId: 'ch16',
    label: '玻尔氢原子能级、德布罗意波与不确定关系',
    patterns: [/(玻尔|氢原子|能级|跃迁|赖曼|巴耳末|里德伯|德布罗意|物质波|电子衍射|不确定关系|测不准)/i],
    coreKeywords: ['玻尔理论', '氢原子能级', '赖曼系', '巴耳末系', '德布罗意波', '不确定关系'],
  },
  {
    id: 'ch16-schrodinger-quantum',
    chapterId: 'ch16',
    label: '波函数、一维势阱与四个量子数/泡利原理',
    patterns: [/(波函数|概率密度|归一化|薛定谔|势阱|量子数|壳层|支壳层|泡利|自旋)/i],
    coreKeywords: ['波函数', '概率密度', '一维势阱', '量子数', '泡利不相容', '壳层'],
  },
  // Ch17
  {
    id: 'ch17-laser-band',
    chapterId: 'ch17',
    label: '激光原理与固体能带/半导体结构',
    patterns: [/(激光|受激辐射|粒子数反转|谐振腔|全息|相干|能带|价带|导带|禁带|满带|半导体|绝缘体|本征|N\s*型|P\s*型)/i],
    coreKeywords: ['激光', '受激辐射', '粒子数反转', '全息', '能带', '禁带', '半导体'],
  },
] as const;

const NODE_BY_ID: Record<string, PhysKnowledgeNode> = Object.fromEntries(
  PHYS_KNOWLEDGE_TAXONOMY.map((n) => [n.id, n]),
);

export interface McqClassificationProfile {
  categories: string[];
  categoryLabels: string[];
  corpusIds: Set<string>;
  pptRefs: Array<{ docFile: string; slideNum: number }>;
  relatedProblemId?: string;
  keywords: Set<string>;
}

const STOP_WORDS = new Set([
  '计算', '选择题', '单选题', '多选题', '填空题', '问答题', '习题', '作业', '例题', '如图所示', '如图所示的', '真空中', '已知', '则', '下列', '关于', '错误', '正确',
]);

function extractTokens(text: string): Set<string> {
  const out = new Set<string>();
  const parts = text
    .split(/[\s/、，,：:；;·\-()（）【】《》「」+=*$\\{}]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));
  for (const p of parts) {
    out.add(p.toLowerCase());
  }
  return out;
}

export function classifyPhysQuestion(q: MockQuestion): McqClassificationProfile {
  const hay = [
    q.stemMarkdown,
    q.options.map((o) => o.text).join(' '),
    q.searchKeyword ?? '',
    q.sourceLabel ?? '',
    q.answerMarkdown.slice(0, 320),
  ].join(' ');

  const corpusIds = new Set<string>();
  for (const a of q.anchors ?? []) {
    if (a.corpusId) corpusIds.add(a.corpusId);
  }

  const pptRefs = (q.pptAnchors ?? []).map((p) => ({
    docFile: p.docFile,
    slideNum: p.slideNum,
  }));

  const scored: Array<{ id: string; score: number }> = [];
  for (const node of PHYS_KNOWLEDGE_TAXONOMY) {
    let sc = 0;
    for (const pat of node.patterns) {
      if (pat.test(hay)) sc += 4;
    }
    if (q.chapterId === node.chapterId && sc > 0) {
      sc += 3;
    }
    if (sc >= 4) {
      scored.push({ id: node.id, score: sc });
    }
  }
  scored.sort((a, b) => b.score - a.score);

  const topScore = scored[0]?.score ?? 0;
  let categories = scored
    .filter((c, i) => i === 0 || (i < 2 && c.score >= Math.max(5, topScore - 2)))
    .map((c) => c.id);

  if (categories.length === 0) {
    const chFallback = PHYS_KNOWLEDGE_TAXONOMY.find((n) => n.chapterId === q.chapterId);
    if (chFallback) categories = [chFallback.id];
  }

  const keywords = extractTokens(`${q.searchKeyword ?? ''} ${q.sourceLabel ?? ''}`);
  for (const cid of categories) {
    const node = NODE_BY_ID[cid];
    if (node) {
      for (const kw of node.coreKeywords) {
        if (hay.toLowerCase().includes(kw.toLowerCase())) {
          keywords.add(kw.toLowerCase());
        }
      }
    }
  }

  return {
    categories,
    categoryLabels: categories.map((id) => NODE_BY_ID[id]?.label ?? id),
    corpusIds,
    pptRefs,
    relatedProblemId: q.relatedProblemId,
    keywords,
  };
}

export const REINF_STORAGE_KEY = 'phys-exam-studio-reinf-v1';

export interface RelatedMcqMatch {
  question: MockQuestion;
  score: number;
  reasons: string[];
}

export interface ReinforcementMeta {
  kind: 'repeat' | 'related';
  baseId?: string;
  baseDedupeKey: string;
  triggerDedupeKey: string;
  repeatIndex?: number;
  repeatTotal?: number;
  reasons: string[];
  triggerCategories: string[];
}

export type ReinforcedMockQuestion = MockQuestion & {
  reinforcementMeta?: ReinforcementMeta;
};

export interface StoredReinforcementItem {
  id: string;
  dedupeKey: string;
  baseId: string;
  baseDedupeKey: string;
  reinforcementMeta: ReinforcementMeta;
}

export interface StoredDeckReinforcement {
  cleared?: boolean;
  seq: number;
  items: StoredReinforcementItem[];
  notice?: {
    categories: string[];
    addedRepeats: number;
    addedRelated: number;
  };
}

export type StoredReinforcementMap = Record<string, StoredDeckReinforcement>;

export function isObjectiveReinforceable(q: MockQuestion): boolean {
  return (
    Boolean(q.answerKeys && q.answerKeys.length > 0) &&
    (q.type === '单选题' || q.type === '多选题' || q.type === '判断题')
  );
}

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
    // Ignore quota errors
  }
}

export function serializeReinforcementTail(
  tail: ReinforcedMockQuestion[],
): StoredReinforcementItem[] {
  const out: StoredReinforcementItem[] = [];
  for (const item of tail) {
    if (!item.reinforcementMeta) continue;
    const baseId =
      item.reinforcementMeta.baseId ?? item.id.replace(/__(?:rep\d+|rel)_\d+$/, '');
    out.push({
      id: item.id,
      dedupeKey: item.dedupeKey,
      baseId,
      baseDedupeKey: item.reinforcementMeta.baseDedupeKey,
      reinforcementMeta: { ...item.reinforcementMeta, baseId },
    });
  }
  return out;
}

export function hydrateReinforcementTail(
  items: StoredReinforcementItem[],
  questionById: Map<string, MockQuestion>,
  questionByDedupeKey: Map<string, MockQuestion>,
): ReinforcedMockQuestion[] {
  const out: ReinforcedMockQuestion[] = [];
  for (const it of items) {
    const base = questionById.get(it.baseId) ?? questionByDedupeKey.get(it.baseDedupeKey);
    if (!base) continue;
    out.push({
      ...base,
      id: it.id,
      dedupeKey: it.dedupeKey,
      reinforcementMeta: it.reinforcementMeta,
    });
  }
  return out;
}

export function findRelatedQuestionsForMiss(
  missed: MockQuestion,
  allQuestions: MockQuestion[],
  excludeBaseDedupeKeys: Set<string>,
  profileCache?: Map<string, McqClassificationProfile>,
): { triggerProfile: McqClassificationProfile; matches: RelatedMcqMatch[] } {
  const getProfile = (q: MockQuestion) => {
    const baseKey = (q as ReinforcedMockQuestion).reinforcementMeta?.baseDedupeKey ?? q.dedupeKey;
    const cached = profileCache?.get(baseKey);
    if (cached) return cached;
    const p = classifyPhysQuestion(q);
    profileCache?.set(baseKey, p);
    return p;
  };

  const triggerProfile = getProfile(missed);
  const triggerCatSet = new Set(triggerProfile.categories);
  const missedIsObjective = isObjectiveReinforceable(missed);
  const seenBase = new Set<string>(excludeBaseDedupeKeys);
  const missedBase =
    (missed as ReinforcedMockQuestion).reinforcementMeta?.baseDedupeKey ?? missed.dedupeKey;
  seenBase.add(missedBase);

  const matches: RelatedMcqMatch[] = [];

  for (const cand of allQuestions) {
    if (missedIsObjective && !isObjectiveReinforceable(cand)) continue;
    const candBase =
      (cand as ReinforcedMockQuestion).reinforcementMeta?.baseDedupeKey ?? cand.dedupeKey;
    if (seenBase.has(candBase)) continue;

    const cp = getProfile(cand);
    let score = 0;
    const reasons: string[] = [];

    // 1. Shared fine-grained physics concept node
    const sharedCats = cp.categories.filter((c) => triggerCatSet.has(c));
    if (sharedCats.length > 0) {
      score += 42 * sharedCats.length;
      reasons.push(`同考点：${sharedCats.map((id) => NODE_BY_ID[id]?.label ?? id).join(' / ')}`);
    }

    // 2. Shared linked deep problem mother template
    if (
      triggerProfile.relatedProblemId &&
      cp.relatedProblemId &&
      triggerProfile.relatedProblemId === cp.relatedProblemId
    ) {
      score += 22;
      reasons.push('同母题精讲簇');
    }

    // 3. Shared PPT deck within +-10 slides
    let pptHit = false;
    for (const pr1 of triggerProfile.pptRefs) {
      for (const pr2 of cp.pptRefs) {
        if (pr1.docFile === pr2.docFile && Math.abs(pr1.slideNum - pr2.slideNum) <= 10) {
          score += 28;
          reasons.push(`同课件溯源（${pr1.docFile.replace(/\.pdf$/i, '')} P${pr2.slideNum}）`);
          pptHit = true;
          break;
        }
      }
      if (pptHit) break;
    }

    // 4. Shared core physics keywords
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

    if (score >= 40) {
      seenBase.add(candBase);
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

  // Cap per-miss variants cleanly (8 related for MCQ, 6 for subjective) so reinforcement stays focused & completable
  const cap = missedIsObjective ? 8 : 6;
  return { triggerProfile, matches: matches.slice(0, cap) };
}

/**
 * Interleave pending reinforcement items (repeats + related variants) while strictly enforcing:
 *   1. Repeat copies of the same base question preserve order (1/3 -> 2/3 -> 3/3)
 *   2. Repeats are spread evenly across related variants
 *   3. No 3 consecutive questions share the same baseDedupeKey unless all other distinct items are exhausted
 */
export function interleaveReinforcementPending(
  items: ReinforcedMockQuestion[],
  prevTailBaseKey?: string,
  prevTailRunLen = 0,
): ReinforcedMockQuestion[] {
  if (items.length <= 1) return items;

  interface Bucket {
    baseKey: string;
    isRepeat: boolean;
    items: ReinforcedMockQuestion[];
    lastPlacedAt: number;
    priority: number;
  }

  const bucketMap = new Map<string, Bucket>();
  items.forEach((item, idx) => {
    const baseKey = item.reinforcementMeta?.baseDedupeKey ?? item.dedupeKey;
    const isRepeat = item.reinforcementMeta?.kind === 'repeat';
    let b = bucketMap.get(baseKey);
    if (!b) {
      b = {
        baseKey,
        isRepeat,
        items: [],
        lastPlacedAt: -1000,
        priority: idx,
      };
      bucketMap.set(baseKey, b);
    }
    b.items.push(item);
    if (isRepeat) b.isRepeat = true;
  });

  for (const b of bucketMap.values()) {
    if (b.items.length > 1) {
      b.items.sort(
        (a, c) =>
          (a.reinforcementMeta?.repeatIndex ?? 0) - (c.reinforcementMeta?.repeatIndex ?? 0),
      );
    }
  }

  const buckets = Array.from(bucketMap.values());
  const totalOut = items.length;
  const result: ReinforcedMockQuestion[] = [];
  let lastKey = prevTailBaseKey ?? '';
  let runLen = prevTailRunLen;

  for (let step = 0; step < totalOut; step += 1) {
    const remainingTotal = totalOut - step;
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

    const dueRepeats = pool.filter((b) => {
      if (b.items.length <= 1 && !b.isRepeat) return false;
      const k = b.items.length;
      if (k >= Math.ceil(remainingTotal / 2)) return true;
      const idealGap = Math.max(2, Math.floor(remainingTotal / (k + 1)));
      if (b.lastPlacedAt < 0) {
        const hasSingleRelated = pool.some((x) => !x.isRepeat && x.items.length === 1);
        return !hasSingleRelated || step >= Math.min(2, idealGap);
      }
      return step - b.lastPlacedAt >= idealGap;
    });

    let chosen: Bucket;
    if (dueRepeats.length > 0) {
      dueRepeats.sort((a, b) => b.items.length - a.items.length || a.lastPlacedAt - b.lastPlacedAt);
      chosen = dueRepeats[0];
    } else {
      const relatedPool = pool.filter((b) => !b.isRepeat);
      if (relatedPool.length > 0) {
        relatedPool.sort((a, b) => a.priority - b.priority);
        chosen = relatedPool[0];
      } else {
        pool.sort((a, b) => b.items.length - a.items.length || a.lastPlacedAt - b.lastPlacedAt);
        chosen = pool[0];
      }
    }

    const nextItem = chosen.items.shift()!;
    chosen.lastPlacedAt = step;
    result.push(nextItem);
    if (chosen.baseKey === lastKey) {
      runLen += 1;
    } else {
      lastKey = chosen.baseKey;
      runLen = 1;
    }
  }

  return result;
}

export function appendWrongQuestionReinforcement(opts: {
  missed: MockQuestion;
  existingTail: ReinforcedMockQuestion[];
  answeredKeys: Set<string>;
  allQuestions: MockQuestion[];
  baseDeckDedupeKeys: Set<string>;
  seqStart: number;
  profileCache?: Map<string, McqClassificationProfile>;
}): {
  nextTail: ReinforcedMockQuestion[];
  nextSeq: number;
  addedRepeats: number;
  addedRelated: number;
  triggerCategories: string[];
} {
  const { missed, existingTail, answeredKeys, allQuestions, baseDeckDedupeKeys, profileCache } =
    opts;
  let seq = opts.seqStart;

  const locked: ReinforcedMockQuestion[] = [];
  const pending: ReinforcedMockQuestion[] = [];
  for (const item of existingTail) {
    if (answeredKeys.has(item.dedupeKey)) locked.push(item);
    else pending.push(item);
  }

  const missedBase =
    (missed as ReinforcedMockQuestion).reinforcementMeta?.baseDedupeKey ?? missed.dedupeKey;
  const excludeForRelated = new Set<string>(baseDeckDedupeKeys);
  for (const item of existingTail) {
    excludeForRelated.add(item.reinforcementMeta?.baseDedupeKey ?? item.dedupeKey);
  }
  excludeForRelated.add(missedBase);

  const { triggerProfile, matches } = findRelatedQuestionsForMiss(
    missed,
    allQuestions,
    excludeForRelated,
    profileCache,
  );

  const missedBaseId =
    (missed as ReinforcedMockQuestion).reinforcementMeta?.baseId ??
    missed.id.replace(/__(?:rep\d+|rel)_\d+$/, '');
  const cleanMissed: MockQuestion = { ...missed, id: missedBaseId };
  delete (cleanMissed as ReinforcedMockQuestion).reinforcementMeta;
  const missedIsObj = isObjectiveReinforceable(cleanMissed);

  const newRepeats: ReinforcedMockQuestion[] = [1, 2, 3].map((repIdx) => {
    seq += 1;
    return {
      ...cleanMissed,
      id: `${missedBaseId}__rep${repIdx}_${seq}`,
      dedupeKey: `${missedBase}::reinf_rep${repIdx}_${seq}`,
      reinforcementMeta: {
        kind: 'repeat',
        baseId: missedBaseId,
        baseDedupeKey: missedBase,
        triggerDedupeKey: missed.dedupeKey,
        repeatIndex: repIdx,
        repeatTotal: 3,
        reasons: [
          missedIsObj
            ? `错题原题重练（第 ${repIdx} / 3 遍）`
            : `薄弱题原题重练（第 ${repIdx} / 3 遍）`,
        ],
        triggerCategories: triggerProfile.categoryLabels,
      },
    };
  });

  const newRelated: ReinforcedMockQuestion[] = matches.map((m) => {
    seq += 1;
    const relBase = m.question.dedupeKey;
    return {
      ...m.question,
      id: `${m.question.id}__rel_${seq}`,
      dedupeKey: `${relBase}::reinf_rel_${seq}`,
      reinforcementMeta: {
        kind: 'related',
        baseId: m.question.id,
        baseDedupeKey: relBase,
        triggerDedupeKey: missed.dedupeKey,
        reasons: m.reasons,
        triggerCategories: triggerProfile.categoryLabels,
      },
    };
  });

  let prevKey = '';
  let prevRun = 0;
  for (const it of locked) {
    const bk = it.reinforcementMeta?.baseDedupeKey ?? it.dedupeKey;
    if (bk === prevKey) prevRun += 1;
    else {
      prevKey = bk;
      prevRun = 1;
    }
  }

  const interleavedPending = interleaveReinforcementPending(
    [...pending, ...newRepeats, ...newRelated],
    prevKey,
    prevRun,
  );

  return {
    nextTail: [...locked, ...interleavedPending],
    nextSeq: seq,
    addedRepeats: newRepeats.length,
    addedRelated: newRelated.length,
    triggerCategories: triggerProfile.categoryLabels,
  };
}
