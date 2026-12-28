import type { MockPracticeState, MockQuestion } from '../types';

export type PhysExamPreset = 'syllabus' | 'highfreq' | 'balanced' | 'unseen';

export type ComposedSectionKind = 'mcq' | 'blank' | 'calc' | 'short';

export type SyllabusModuleId = 'electro' | 'magnet' | 'induction' | 'modern';

export interface SyllabusModuleBreakdown {
  id: SyllabusModuleId;
  label: string;
  formulaLabel: string;
  smallCount: number;
  bigCount: number;
  points: number;
  targetPoints: number;
}

export interface SyllabusMatchInfo {
  inOutline: boolean;
  isKeyExercise: boolean;
  isOffSyllabus: boolean;
  matchedPoint: string;
  moduleId: SyllabusModuleId;
}

export interface ComposedQuestionSlot {
  question: MockQuestion;
  section: ComposedSectionKind;
  points: number;
  slotLabel: string;
  moduleId: SyllabusModuleId;
  syllabusPoint: string;
  inOutline: boolean;
  isKeyExercise: boolean;
}

export interface ComposedPhysExamPaper {
  seed: number;
  preset: PhysExamPreset;
  presetLabel: string;
  deckId: number;
  title: string;
  createdAt: number;
  mcqs: MockQuestion[]; // 10 × 3 = 30
  blanks: MockQuestion[]; // 10 × 3 = 30
  calcs: MockQuestion[]; // 3 × 10 = 30
  shorts: MockQuestion[]; // 2 × 5 = 10
  slots: ComposedQuestionSlot[];
  questions: MockQuestion[];
  chapterBreakdown: Record<string, number>;
  moduleBreakdown: SyllabusModuleBreakdown[];
  syllabusAlignedCount: number;
  keyExerciseCount: number;
  mcqPointsEach: number;
  blankPointsEach: number;
  calcPointsEach: number;
  shortPointsEach: number;
  totalPoints: number;
}

export const PHYS_EXAM_PRESETS: Array<{
  id: PhysExamPreset;
  label: string;
  badge: string;
  desc: string;
}> = [
  {
    id: 'syllabus',
    label: '2026 复习要点组卷',
    badge: '大纲 25/19/19/37',
    desc: '严格按照 2026 秋官方复习要点分值占比与必考知识点抽题，优先官方模拟卷、重点习题与雨课堂练习，避开大纲未列考内容',
  },
  {
    id: 'highfreq',
    label: '真题与官方模拟冲刺',
    badge: '历年真题优先',
    desc: '严格保持 25/19/19/37 分值占比，优先抽取 2026 官方模拟 A/B 卷、广工历年真题、外校真题与雨课堂随堂测验',
  },
  {
    id: 'balanced',
    label: '全库均衡模考',
    badge: '全部套卷均衡',
    desc: '严格保持 25/19/19/37 分值占比，在全库各类试卷、清华题库、课件例题与教材习题中均衡抽题',
  },
  {
    id: 'unseen',
    label: '错题与未刷优先',
    badge: '查漏补缺',
    desc: '严格保持 25/19/19/37 分值占比，优先挑选历史错题与尚未刷过的新题组成 100 分实战套卷',
  },
];

/**
 * Official 2026 Fall Review Outline key exercise numbers listed by chapter.
 * Source: 2026 秋大学物理 A(2) 期末考试复习要点
 */
const OFFICIAL_KEY_EXERCISES: Record<string, Set<number>> = {
  '11': new Set([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 26, 28, 33]),
  '12': new Set([1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20]),
  '13': new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 18, 19, 20, 21, 22, 23, 24, 25, 28, 31]),
  '14': new Set([1, 2, 3, 4, 6, 7, 9, 10, 11, 12, 13, 14, 17, 18, 19, 20, 21, 23, 25, 26, 27, 32]),
  '15': new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 21, 22, 23]),
  '16': new Set([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26,
    27, 28, 39, 40, 41, 45, 49,
  ]),
  '17': new Set([1, 2, 3, 5, 6, 7, 8, 9]),
};

interface SyllabusRule {
  point: string;
  re: RegExp;
}

const SYLLABUS_TOPIC_RULES: Record<string, SyllabusRule[]> = {
  ch11: [
    { point: '高斯定理应用', re: /高斯|电通量|球壳|球面|均匀带电球|无限长带电|带电平面/ },
    { point: '电势求解与电势差', re: /电势|等势|电场力做功|电势梯度|电势能/ },
    { point: '库仑定律与场强叠加', re: /库仑|场强|电场强度|点电荷|电偶极子|叠加/ },
    { point: '静电场能量', re: /电场能|能量密度|静电能/ },
  ],
  ch12: [
    { point: '静电平衡与电荷分布', re: /静电平衡|导体|屏蔽|接地|感应电荷|同心球壳|空腔|平行金属板/ },
    { point: '电位移矢量与介质高斯定理', re: /电位移|\\vec\{D\}|电介质|极化|相对介电|电容|极板/ },
    { point: '静电场能量与储能', re: /电场能|储能|能量密度|电容器.*能/ },
  ],
  ch13: [
    { point: '磁感应强度与磁通量', re: /磁感应强度|毕奥|萨伐尔|载流直导线|圆环|圆弧|螺线管|磁通量/ },
    { point: '安培环路定理', re: /安培环路|\\oint.*B|同轴电缆|无限长圆柱|载流圆筒/ },
    { point: '洛伦兹力与安培力', re: /洛伦兹|安培力|载流导线.*受力|磁场.*受力|回旋|偏转|速度选择器/ },
    { point: '霍尔效应', re: /霍尔|Hall|载流子|上下表面|前后表面/ },
    { point: '磁矩与磁力矩', re: /磁矩|磁力矩|载流线圈.*力矩|转向/ },
  ],
  ch14: [
    { point: '法拉第电磁感应定律', re: /法拉第|磁通量.*变化|感应电动势|楞次|感应电流|感应电量/ },
    { point: '动生电动势', re: /动生|导体棒|切割磁感线|导轨|旋转.*棒|轮辐|转盘/ },
    { point: '感生电场与感生电动势', re: /感生电场|涡旋电场|感生电动势|变化磁场|圆柱形磁场/ },
    { point: '自感互感与互感电动势', re: /自感|互感|耦合|螺绕环.*互感|直导线.*矩形框/ },
    { point: '自感磁能', re: /磁场能|自感磁能|磁能密度|\\frac\{1\}\{2\}LI\^2/ },
  ],
  ch15: [
    { point: '牛顿与狭义相对论时空观', re: /牛顿时空|狭义相对性原理|光速不变|同时.*相对|洛伦兹变换|相对论时空/ },
    { point: '长度收缩与时间膨胀', re: /长度收缩|尺缩|动尺|时间膨胀|时间延缓|动钟|原时|固有时间|固有长度|寿命|介子/ },
    { point: '相对论质量与动能', re: /相对论质量|动质量|静质量|相对论动能|质能|静止能量|加速做功|总能量/ },
  ],
  ch16: [
    { point: '光电效应及机制', re: /光电效应|遏止电压|红限|截止频率|逸出功|光电子|饱和光电流/ },
    { point: '康普顿效应', re: /康普顿|散射波长|康普顿波长|散射角/ },
    { point: '德布罗意物质波', re: /德布罗意|物质波|电子衍射|加速电压.*波长/ },
    { point: '玻尔氢原子理论与光谱', re: /玻尔|氢原子|能级|跃迁|赖曼|巴耳末|里德伯|电离能|激发能|氢光谱/ },
    { point: '海森堡不确定关系', re: /不确定关系|测不准|海森堡|\\Delta x.*\\Delta p|单缝衍射/ },
    { point: '波函数及其性质', re: /波函数|概率密度|归一化|标准条件|无限深势阱|薛定谔/ },
    { point: '算符与坐标动量对易关系', re: /算符|对易|角动量|本征值|本征函数|\[x,\s*p/ },
    { point: '四个量子数与全同粒子', re: /四个量子数|主量子数|角量子数|磁量子数|自旋|泡利|简并|壳层|费米子|玻色子/ },
  ],
  ch17: [
    { point: '激光的特性与机理', re: /激光|受激辐射|粒子数反转|相干性|方向性|单色性|谐振腔/ },
    { point: '半导体能带特点', re: /能带|禁带|价带|导带|本征半导体|N型|P型|施主|受主|杂质半导体|PN结/ },
  ],
};

// Topics present in the broader textbook / QBank but NOT listed in the 2026 Fall Review Outline
const OFF_SYLLABUS_RULES: Record<string, RegExp> = {
  ch13: /顺磁质|抗磁质|铁磁质|磁化强度|磁化率|磁滞回线|居里温度|磁介质中的安培|磁化面电流|磁场强度\s*\$?\\?vec\{?H\}?/,
  ch14: /位移电流|全电流|坡印廷|能流密度|电磁波.*速度|电磁波.*偏振|平面电磁波|辐射压|麦克斯韦方程组.*积分形式/,
  ch16: /黑体辐射|维恩位移|斯特藩|玻尔兹曼常量|单色辐出度|绝对黑体|施特恩|格拉赫|隧道效应|势垒穿透|一维谐振子|零点能/,
};

export function chapterToSyllabusModule(chapterId: string): SyllabusModuleId {
  if (chapterId === 'ch11' || chapterId === 'ch12') return 'electro';
  if (chapterId === 'ch13') return 'magnet';
  if (chapterId === 'ch14') return 'induction';
  return 'modern';
}

function matchesOfficialExerciseNumber(q: MockQuestion): boolean {
  const combined = `${q.sourceLabel ?? ''} ${q.stemMarkdown.slice(0, 80)}`;
  const matches = combined.matchAll(/(?:习题|思考题|例题|图)\s*\*?(1[1-7])[-－](\d+)/g);
  for (const m of matches) {
    const chNum = m[1];
    const exNum = Number(m[2]);
    if (OFFICIAL_KEY_EXERCISES[chNum]?.has(exNum)) {
      return true;
    }
  }
  return false;
}

export function evaluateSyllabusMatch(q: MockQuestion): SyllabusMatchInfo {
  const moduleId = chapterToSyllabusModule(q.chapterId);
  const text = `${q.stemMarkdown} ${q.answerMarkdown.slice(0, 260)} ${q.sourceLabel ?? ''}`;
  const isOfficialMock2026 = q.paperId === 29 || q.paperId === 30;
  const isKeyExercise = isOfficialMock2026 || matchesOfficialExerciseNumber(q);

  const rules = SYLLABUS_TOPIC_RULES[q.chapterId] ?? [];
  let matchedPoint = '';
  for (const r of rules) {
    if (r.re.test(text)) {
      matchedPoint = r.point;
      break;
    }
  }

  const offRe = OFF_SYLLABUS_RULES[q.chapterId];
  // 2026 official mock papers are always considered in-outline
  const isOffSyllabus = Boolean(!isOfficialMock2026 && offRe && offRe.test(text) && !matchedPoint);
  const inOutline = isOfficialMock2026 || (!isOffSyllabus && (Boolean(matchedPoint) || isKeyExercise));

  if (!matchedPoint) {
    if (moduleId === 'electro') matchedPoint = '静电场与导体介质';
    else if (moduleId === 'magnet') matchedPoint = '稳恒磁场基础';
    else if (moduleId === 'induction') matchedPoint = '电磁感应综合';
    else if (q.chapterId === 'ch15') matchedPoint = '狭义相对论基础';
    else if (q.chapterId === 'ch17') matchedPoint = '激光与固体能带';
    else matchedPoint = '量子物理基础';
  }

  return {
    inOutline,
    isKeyExercise,
    isOffSyllabus,
    matchedPoint,
    moduleId,
  };
}

// Deterministic PRNG (Mulberry32)
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isWrongNow(q: MockQuestion, ps: MockPracticeState): boolean {
  if (ps.selfRatings[q.dedupeKey] === 'missed') return true;
  const hist = ps.attemptHistory[q.dedupeKey];
  if (hist && hist.length > 0) {
    const latest = hist[0];
    if (latest.isCorrect === false || latest.selfRating === 'missed') return true;
  }
  return false;
}

function isUnseenNow(q: MockQuestion, ps: MockPracticeState): boolean {
  const hist = ps.attemptHistory[q.dedupeKey];
  if (hist && hist.length > 0) return false;
  if (ps.submittedKeys[q.dedupeKey]) return false;
  if (ps.selfRatings[q.dedupeKey]) return false;
  return true;
}

function questionWeight(
  q: MockQuestion,
  preset: PhysExamPreset,
  info: SyllabusMatchInfo,
  ps?: MockPracticeState,
): number {
  let w = 0;

  if (preset === 'syllabus') {
    if (info.isOffSyllabus) w -= 180;
    if (info.inOutline) w += 95;
    if (info.isKeyExercise) w += 55;
    if (q.paperId === 29 || q.paperId === 30) w += 50; // 2026 Official Mock A/B
    else if (q.paperId <= 3) w += 38; // GDUT 2024 A/B & 2022 B2
    else if (q.paperId >= 4 && q.paperId <= 17) w += 30; // Rain Classroom HW/Quiz & PPT examples
    else if (q.isRealExam) w += 24;
    if (q.hasDiagram) w += 6;
    return w;
  }

  // All other presets also gently respect the 2026 review outline so off-syllabus items stay rare
  if (info.isOffSyllabus) w -= 60;
  if (info.inOutline) w += 24;

  if (preset === 'highfreq') {
    if (q.isRealExam) w += 85;
    if (q.paperId === 29 || q.paperId === 30) w += 75;
    else if (q.paperId <= 3) w += 65;
    else if (q.paperId >= 31 && q.paperId <= 33) w += 42;
    else if ((q.paperId >= 4 && q.paperId <= 17) || (q.paperId >= 23 && q.paperId <= 28)) w += 35;
    if (info.isKeyExercise) w += 20;
    if (q.hasDiagram) w += 8;
  } else if (preset === 'unseen' && ps) {
    if (isWrongNow(q, ps)) w += 130;
    else if (isUnseenNow(q, ps)) w += 85;
    else w += 10;
    if (q.isRealExam) w += 16;
    if (info.isKeyExercise) w += 12;
  } else {
    // balanced across all available papers while keeping syllabus compliance
    if (q.isRealExam) w += 18;
    if (info.isKeyExercise) w += 14;
  }
  return w;
}

function rankAndShuffle(
  pool: MockQuestion[],
  preset: PhysExamPreset,
  rng: () => number,
  infoMap: Map<string, SyllabusMatchInfo>,
  ps?: MockPracticeState,
): MockQuestion[] {
  const shuffled = deterministicShuffle(pool, rng);
  const jitter = preset === 'balanced' ? 42 : preset === 'syllabus' ? 28 : 20;
  return shuffled.sort((a, b) => {
    const wa = questionWeight(a, preset, infoMap.get(a.id)!, ps) + Math.floor(rng() * jitter);
    const wb = questionWeight(b, preset, infoMap.get(b.id)!, ps) + Math.floor(rng() * jitter);
    return wb - wa;
  });
}

function isShortConceptualEssay(q: MockQuestion): boolean {
  if (q.type !== '问答题') return false;
  if (/5\s*分/.test(q.score ?? '')) return true;
  const stem = q.stemMarkdown;
  const isConceptual =
    /简述|陈述|表述|解释|说明|为什么|区别|异同|特点|条件|意义|何谓|试述|假设|讨论|概念|原理|比较|指出/.test(
      stem,
    );
  return isConceptual && stem.length <= 280;
}

const CHAPTER_ORDER: Record<string, number> = {
  ch11: 11,
  ch12: 12,
  ch13: 13,
  ch14: 14,
  ch15: 15,
  ch16: 16,
  ch17: 17,
};

function sortByChapter(arr: MockQuestion[]): MockQuestion[] {
  return [...arr].sort((a, b) => {
    const ca = CHAPTER_ORDER[a.chapterId] ?? 99;
    const cb = CHAPTER_ORDER[b.chapterId] ?? 99;
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Pick questions respecting per-chapter quotas without repeating dedupeKey, near-identical stems,
 * or over-concentrating on a single sub-topic within the same section.
 */
function pickWithQuotas(
  pool: MockQuestion[],
  quotas: Array<{ chapters: string[]; count: number }>,
  usedDedupe: Set<string>,
  usedStemPrefix: Set<string>,
  pointCounts: Map<string, number>,
  preset: PhysExamPreset,
  rng: () => number,
  infoMap: Map<string, SyllabusMatchInfo>,
  ps?: MockPracticeState,
): MockQuestion[] {
  const picked: MockQuestion[] = [];
  const normStem = (q: MockQuestion) =>
    q.stemMarkdown.replace(/\s+/g, '').replace(/[【】[\]()（）]/g, '').slice(0, 32);

  const tryAdd = (q: MockQuestion, maxPerPoint: number): boolean => {
    const dk = q.dedupeKey || q.id;
    const sp = normStem(q);
    if (usedDedupe.has(dk) || (sp.length >= 16 && usedStemPrefix.has(sp))) return false;
    const info = infoMap.get(q.id)!;
    const ptCount = pointCounts.get(info.matchedPoint) ?? 0;
    if (ptCount >= maxPerPoint) return false;
    usedDedupe.add(dk);
    if (sp.length >= 16) usedStemPrefix.add(sp);
    pointCounts.set(info.matchedPoint, ptCount + 1);
    picked.push(q);
    return true;
  };

  for (const quota of quotas) {
    const chSet = new Set(quota.chapters);
    const baseCands = pool.filter((q) => chSet.has(q.chapterId));
    // In syllabus mode, attempt strictly in-outline candidates first, then relax if a chapter lacks pool depth
    const primaryCands =
      preset === 'syllabus'
        ? baseCands.filter((q) => !infoMap.get(q.id)!.isOffSyllabus)
        : baseCands;
    const rankedPrimary = rankAndShuffle(primaryCands, preset, rng, infoMap, ps);
    const rankedAll = rankAndShuffle(baseCands, preset, rng, infoMap, ps);

    let got = 0;
    // Pass 1: maximize topic diversity (at most 2 questions per exact syllabus point)
    for (const c of rankedPrimary) {
      if (got >= quota.count) break;
      if (tryAdd(c, 2)) got += 1;
    }
    // Pass 2: relax topic cap if needed within primary pool
    if (got < quota.count) {
      for (const c of rankedPrimary) {
        if (got >= quota.count) break;
        if (tryAdd(c, 99)) got += 1;
      }
    }
    // Pass 3: fallback to full chapter pool if primary pool ran dry
    if (got < quota.count) {
      for (const c of rankedAll) {
        if (got >= quota.count) break;
        if (tryAdd(c, 99)) got += 1;
      }
    }
  }

  const totalTarget = quotas.reduce((sum, q) => sum + q.count, 0);
  if (picked.length < totalTarget) {
    const fallback = rankAndShuffle(pool, preset, rng, infoMap, ps);
    for (const c of fallback) {
      if (picked.length >= totalTarget) break;
      tryAdd(c, 99);
    }
  }
  return picked;
}

/**
 * Compose a 100-point University Physics A(2) Final Paper strictly matching the
 * 2026 Fall Official Review Outline (2026 秋大学物理 A(2) 期末考试复习要点):
 *
 *   Question types:
 *     Part I   单项选择题: 10 × 3分 = 30分
 *     Part II  填空题:     10 × 3分 = 30分
 *     Part III 计算题:      3 × 10分 = 30分
 *     Part IV  简答题:      2 × 5分  = 10分
 *
 *   Module score weights (exact match to official outline):
 *     1. 静电场（Ch11 + Ch12）: 3×5 + 10 = 25分  (单选 3 [Ch11=2, Ch12=1] + 填空 2 [Ch11=1, Ch12=1] + 计算 1)
 *     2. 稳恒电流的磁场（Ch13）: 3×3 + 10 = 19分  (单选 1 + 填空 2 + 计算 1)
 *     3. 电磁感应（Ch14）:       3×3 + 10 = 19分  (单选 1 + 填空 2 + 计算 1)
 *     4. 近现代物理（Ch15–17）:  3×9 + 5 + 5 = 37分 (单选 5 [Ch15=1, Ch16=3, Ch17=1] + 填空 4 [Ch15=1, Ch16=3] + 简答 2 [Ch15=1, Ch16/17=1])
 *
 *   Total = 25 questions, 100 points.
 */
export function composePhysStandardExam(
  allQuestions: MockQuestion[],
  opts: {
    preset: PhysExamPreset;
    seed?: number;
    practiceState?: MockPracticeState;
  },
): ComposedPhysExamPaper {
  const seed = opts.seed ?? Math.floor(Date.now() % 1000000);
  const rng = mulberry32(seed);
  const { preset, practiceState } = opts;

  const infoMap = new Map<string, SyllabusMatchInfo>();
  for (const q of allQuestions) {
    infoMap.set(q.id, evaluateSyllabusMatch(q));
  }

  const usedDedupe = new Set<string>();
  const usedStemPrefix = new Set<string>();
  const pointCounts = new Map<string, number>();

  // Part I: 10 single-choice MCQs × 3 pts = 30 pts
  // Electro: 3 (ch11=2, ch12=1) | Magnet: 1 (ch13=1) | Induction: 1 (ch14=1) | Modern: 5 (ch15=1, ch16=3, ch17=1)
  const mcqPool = allQuestions.filter(
    (q) => q.type === '单选题' && Boolean(q.answerKeys?.length) && q.options.length >= 2,
  );
  const mcqs = sortByChapter(
    pickWithQuotas(
      mcqPool,
      [
        { chapters: ['ch11'], count: 2 },
        { chapters: ['ch12'], count: 1 },
        { chapters: ['ch13'], count: 1 },
        { chapters: ['ch14'], count: 1 },
        { chapters: ['ch15'], count: 1 },
        { chapters: ['ch16'], count: 3 },
        { chapters: ['ch17'], count: 1 },
      ],
      usedDedupe,
      usedStemPrefix,
      pointCounts,
      preset,
      rng,
      infoMap,
      practiceState,
    ),
  );

  // Part II: 10 fill-in-the-blank × 3 pts = 30 pts
  // Electro: 2 (ch11=1, ch12=1) | Magnet: 2 (ch13=2) | Induction: 2 (ch14=2) | Modern: 4 (ch15=1, ch16=3)
  // Combined with Part I: Electro=5 (15), Magnet=3 (9), Induction=3 (9), Modern=9 (27)
  const blankPool = allQuestions.filter((q) => q.type === '填空题');
  const blanks = sortByChapter(
    pickWithQuotas(
      blankPool,
      [
        { chapters: ['ch11'], count: 1 },
        { chapters: ['ch12'], count: 1 },
        { chapters: ['ch13'], count: 2 },
        { chapters: ['ch14'], count: 2 },
        { chapters: ['ch15'], count: 1 },
        { chapters: ['ch16', 'ch17'], count: 3 },
      ],
      usedDedupe,
      usedStemPrefix,
      pointCounts,
      preset,
      rng,
      infoMap,
      practiceState,
    ),
  );

  // Part III: 3 major calculation problems × 10 pts = 30 pts
  // Q21: Electro (Ch11/12) 10pts, Q22: Magnet (Ch13) 10pts, Q23: Induction (Ch14) 10pts
  const essayPool = allQuestions.filter((q) => q.type === '问答题');
  const calcPool = essayPool.filter((q) => !/5\s*分/.test(q.score ?? ''));
  const calcs = sortByChapter(
    pickWithQuotas(
      calcPool,
      [
        { chapters: ['ch12', 'ch11'], count: 1 },
        { chapters: ['ch13'], count: 1 },
        { chapters: ['ch14'], count: 1 },
      ],
      usedDedupe,
      usedStemPrefix,
      pointCounts,
      preset,
      rng,
      infoMap,
      practiceState,
    ),
  );

  // Part IV: 2 modern physics short-answer questions × 5 pts = 10 pts
  // Q24: Ch15 Relativity (5pts), Q25: Ch16/Ch17 Quantum / Laser / Band Theory (5pts)
  const modernShortPrimary = essayPool.filter(
    (q) =>
      (q.chapterId === 'ch15' || q.chapterId === 'ch16' || q.chapterId === 'ch17') &&
      isShortConceptualEssay(q),
  );
  const modernShortFallback = essayPool.filter(
    (q) => q.chapterId === 'ch15' || q.chapterId === 'ch16' || q.chapterId === 'ch17',
  );
  const shortPool =
    (preset === 'syllabus' || preset === 'highfreq') && modernShortPrimary.length >= 2
      ? [...modernShortPrimary, ...modernShortFallback.filter((q) => !modernShortPrimary.includes(q))]
      : modernShortFallback;

  const shorts = sortByChapter(
    pickWithQuotas(
      shortPool,
      [
        { chapters: ['ch15'], count: 1 },
        { chapters: ['ch16', 'ch17'], count: 1 },
      ],
      usedDedupe,
      usedStemPrefix,
      pointCounts,
      preset,
      rng,
      infoMap,
      practiceState,
    ),
  );

  const makeSlot = (
    q: MockQuestion,
    section: ComposedSectionKind,
    points: number,
    slotLabel: string,
  ): ComposedQuestionSlot => {
    const info = infoMap.get(q.id) ?? evaluateSyllabusMatch(q);
    return {
      question: q,
      section,
      points,
      slotLabel,
      moduleId: info.moduleId,
      syllabusPoint: info.matchedPoint,
      inOutline: info.inOutline,
      isKeyExercise: info.isKeyExercise,
    };
  };

  const slots: ComposedQuestionSlot[] = [
    ...mcqs.map((q, i) => makeSlot(q, 'mcq', 3, `单选 ${i + 1}`)),
    ...blanks.map((q, i) => makeSlot(q, 'blank', 3, `填空 ${i + 1}`)),
    ...calcs.map((q, i) => makeSlot(q, 'calc', 10, `计算 ${i + 1}`)),
    ...shorts.map((q, i) => makeSlot(q, 'short', 5, `简答 ${i + 1}`)),
  ];

  const questions = slots.map((s) => s.question);
  const chapterBreakdown: Record<string, number> = {};
  for (const q of questions) {
    chapterBreakdown[q.chapterId] = (chapterBreakdown[q.chapterId] ?? 0) + 1;
  }

  const modAcc: Record<SyllabusModuleId, { smallCount: number; bigCount: number; points: number }> =
    {
      electro: { smallCount: 0, bigCount: 0, points: 0 },
      magnet: { smallCount: 0, bigCount: 0, points: 0 },
      induction: { smallCount: 0, bigCount: 0, points: 0 },
      modern: { smallCount: 0, bigCount: 0, points: 0 },
    };

  let syllabusAlignedCount = 0;
  let keyExerciseCount = 0;
  for (const s of slots) {
    if (s.inOutline) syllabusAlignedCount += 1;
    if (s.isKeyExercise) keyExerciseCount += 1;
    const acc = modAcc[s.moduleId];
    acc.points += s.points;
    if (s.section === 'mcq' || s.section === 'blank') acc.smallCount += 1;
    else acc.bigCount += 1;
  }

  const moduleBreakdown: SyllabusModuleBreakdown[] = [
    {
      id: 'electro',
      label: '静电场与导体介质',
      formulaLabel: '3×5+10=25分',
      smallCount: modAcc.electro.smallCount,
      bigCount: modAcc.electro.bigCount,
      points: modAcc.electro.points,
      targetPoints: 25,
    },
    {
      id: 'magnet',
      label: '稳恒电流的磁场',
      formulaLabel: '3×3+10=19分',
      smallCount: modAcc.magnet.smallCount,
      bigCount: modAcc.magnet.bigCount,
      points: modAcc.magnet.points,
      targetPoints: 19,
    },
    {
      id: 'induction',
      label: '电磁感应',
      formulaLabel: '3×3+10=19分',
      smallCount: modAcc.induction.smallCount,
      bigCount: modAcc.induction.bigCount,
      points: modAcc.induction.points,
      targetPoints: 19,
    },
    {
      id: 'modern',
      label: '近现代物理',
      formulaLabel: '3×9+5+5=37分',
      smallCount: modAcc.modern.smallCount,
      bigCount: modAcc.modern.bigCount,
      points: modAcc.modern.points,
      targetPoints: 37,
    },
  ];

  const presetMeta = PHYS_EXAM_PRESETS.find((p) => p.id === preset) ?? PHYS_EXAM_PRESETS[0];
  const totalPoints = slots.reduce((sum, s) => sum + s.points, 0);

  return {
    seed,
    preset,
    presetLabel: presetMeta.label,
    deckId: -10000 - (seed % 9000),
    title: `广工大物 A(2) 百分制模考 · ${presetMeta.label} #${String(seed % 10000).padStart(4, '0')}`,
    createdAt: Date.now(),
    mcqs,
    blanks,
    calcs,
    shorts,
    slots,
    questions,
    chapterBreakdown,
    moduleBreakdown,
    syllabusAlignedCount,
    keyExerciseCount,
    mcqPointsEach: 3,
    blankPointsEach: 3,
    calcPointsEach: 10,
    shortPointsEach: 5,
    totalPoints,
  };
}

export function getComposedScoreSteps(section: ComposedSectionKind): number[] {
  if (section === 'blank') return [3, 2, 1, 0];
  if (section === 'calc') return [10, 8, 6, 4, 2, 0];
  if (section === 'short') return [5, 4, 3, 2, 0];
  return [3, 0];
}

export function exportComposedExamMarkdown(exam: ComposedPhysExamPaper): string {
  const lines: string[] = [];
  lines.push(`# ${exam.title}`);
  lines.push('');
  lines.push(
    `> **卷面结构**：单项选择题 ${exam.mcqs.length} 题（每题 ${exam.mcqPointsEach} 分，共 ${exam.mcqs.length * exam.mcqPointsEach} 分）＋ 填空题 ${exam.blanks.length} 题（每题 ${exam.blankPointsEach} 分，共 ${exam.blanks.length * exam.blankPointsEach} 分）＋ 计算题 ${exam.calcs.length} 题（每题 ${exam.calcPointsEach} 分，共 ${exam.calcs.length * exam.calcPointsEach} 分）＋ 简答题 ${exam.shorts.length} 题（每题 ${exam.shortPointsEach} 分，共 ${exam.shorts.length * exam.shortPointsEach} 分）＝ **${exam.totalPoints} 分**`,
  );
  lines.push(
    `> **复习要点分值分布**：${exam.moduleBreakdown.map((m) => `${m.label} ${m.points} 分（目标 ${m.targetPoints} 分）`).join(' · ')}`,
  );
  lines.push(`> **组卷模式**：${exam.presetLabel} · 随机种子 \`#${exam.seed}\` · 建议作答时长 120 分钟`);
  lines.push('');
  lines.push('---');
  lines.push('');

  lines.push(`## 一、单项选择题（共 ${exam.mcqs.length} 小题，每小题 ${exam.mcqPointsEach} 分，共 ${exam.mcqs.length * exam.mcqPointsEach} 分）`);
  lines.push('');
  exam.mcqs.forEach((q, idx) => {
    const slot = exam.slots[idx];
    lines.push(`**${idx + 1}.** [${q.chapterId.toUpperCase()} · ${slot.syllabusPoint} · ${q.sourceLabel ?? q.id}] ${q.stemMarkdown}`);
    lines.push('');
    for (const opt of q.options) {
      lines.push(`- **${opt.key}.** ${opt.text}`);
    }
    lines.push('');
  });

  lines.push(`## 二、填空题（共 ${exam.blanks.length} 小题，每小题 ${exam.blankPointsEach} 分，共 ${exam.blanks.length * exam.blankPointsEach} 分）`);
  lines.push('');
  exam.blanks.forEach((q, idx) => {
    const slot = exam.slots[exam.mcqs.length + idx];
    lines.push(`**${exam.mcqs.length + idx + 1}.** [${q.chapterId.toUpperCase()} · ${slot.syllabusPoint} · ${q.sourceLabel ?? q.id}] ${q.stemMarkdown}`);
    lines.push('');
  });

  lines.push(`## 三、计算题（共 ${exam.calcs.length} 小题，每小题 ${exam.calcPointsEach} 分，共 ${exam.calcs.length * exam.calcPointsEach} 分）`);
  lines.push('');
  const calcStart = exam.mcqs.length + exam.blanks.length;
  exam.calcs.forEach((q, idx) => {
    const slot = exam.slots[calcStart + idx];
    lines.push(`### 第 ${calcStart + idx + 1} 题（${exam.calcPointsEach} 分 · ${q.chapterId.toUpperCase()} · ${slot.syllabusPoint}）`);
    lines.push('');
    lines.push(q.stemMarkdown);
    lines.push('');
  });

  lines.push(`## 四、简答题（共 ${exam.shorts.length} 小题，每小题 ${exam.shortPointsEach} 分，共 ${exam.shorts.length * exam.shortPointsEach} 分）`);
  lines.push('');
  const shortStart = calcStart + exam.calcs.length;
  exam.shorts.forEach((q, idx) => {
    const slot = exam.slots[shortStart + idx];
    lines.push(`### 第 ${shortStart + idx + 1} 题（${exam.shortPointsEach} 分 · ${q.chapterId.toUpperCase()} · ${slot.syllabusPoint}）`);
    lines.push('');
    lines.push(q.stemMarkdown);
    lines.push('');
  });

  lines.push('---');
  lines.push('');
  lines.push('## 五、参考答案与详细解析');
  lines.push('');
  exam.slots.forEach((slot, idx) => {
    const q = slot.question;
    const keyTag = q.answerKeys?.length ? ` · 标答 **${q.answerKeys.join('')}**` : '';
    lines.push(`### 第 ${idx + 1} 题（${slot.slotLabel} · ${slot.points} 分 · ${slot.syllabusPoint}${keyTag}）`);
    lines.push('');
    lines.push(q.answerMarkdown);
    lines.push('');
  });

  return lines.join('\n');
}
