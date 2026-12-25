import type { MockPracticeState, MockQuestion } from '../types';

export type PhysExamPreset = 'balanced' | 'highfreq' | 'unseen';

export type ComposedSectionKind = 'mcq' | 'blank' | 'calc' | 'short';

export interface ComposedQuestionSlot {
  question: MockQuestion;
  section: ComposedSectionKind;
  points: number;
  slotLabel: string;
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
    id: 'balanced',
    label: '均衡全真模考',
    badge: '100分标准卷',
    desc: '严格复刻广工 2024–2025 A/B 卷结构：10单选×3分 + 10填空×3分 + 3计算×10分 + 2简答×5分',
  },
  {
    id: 'highfreq',
    label: '真题与雨课堂冲刺',
    badge: '考前押题',
    desc: '优先抽取广工历年真题、雨课堂随堂测验与课件压轴例题，直击高频考点',
  },
  {
    id: 'unseen',
    label: '错题与未刷优先',
    badge: '查漏补缺',
    desc: '优先挑选你的历史错题与尚未刷过的新题组成 100 分实战套卷',
  },
];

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
  ps?: MockPracticeState,
): number {
  let w = 0;
  if (preset === 'highfreq') {
    if (q.isRealExam) w += 90;
    if (q.paperId <= 3 || q.paperId === 29 || q.paperId === 30) w += 70; // GDUT 26 Official Mock A/B + 24A / 24B / 22B
    else if ((q.paperId >= 4 && q.paperId <= 16) || q.paperId >= 23) w += 42; // Rain Classroom + PPT examples + blindspot/cross-chapter
    if (q.hasDiagram) w += 10;
  } else if (preset === 'unseen' && ps) {
    if (isWrongNow(q, ps)) w += 120;
    else if (isUnseenNow(q, ps)) w += 80;
    else w += 10;
    if (q.isRealExam) w += 15;
  } else {
    // balanced: slight bonus for rich answers and real exams without starving exercises
    if (q.isRealExam) w += 20;
    if ((q.paperId >= 4 && q.paperId <= 16) || q.paperId >= 23) w += 12;
  }
  return w;
}

function rankAndShuffle(
  pool: MockQuestion[],
  preset: PhysExamPreset,
  rng: () => number,
  ps?: MockPracticeState,
): MockQuestion[] {
  // Shuffle first for deterministic tie-breaking, then sort into weight tiers with jitter
  const shuffled = deterministicShuffle(pool, rng);
  if (preset === 'balanced') {
    return shuffled.sort((a, b) => {
      const wa = questionWeight(a, preset, ps) + Math.floor(rng() * 35);
      const wb = questionWeight(b, preset, ps) + Math.floor(rng() * 35);
      return wb - wa;
    });
  }
  return shuffled.sort((a, b) => {
    const wa = questionWeight(a, preset, ps) + Math.floor(rng() * 18);
    const wb = questionWeight(b, preset, ps) + Math.floor(rng() * 18);
    return wb - wa;
  });
}

function isShortConceptualEssay(q: MockQuestion): boolean {
  if (q.type !== '问答题') return false;
  if (/5\s*分/.test(q.score ?? '')) return true;
  const stem = q.stemMarkdown;
  const isConceptual =
    /简述|陈述|表述|解释|说明|为什么|区别|异同|特点|条件|意义|何谓|试述|假设|讨论|概念|原理/.test(
      stem,
    );
  return isConceptual && stem.length <= 260;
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
 * Pick `target` questions respecting per-chapter quotas without repeating dedupeKey or near-identical stems.
 */
function pickWithQuotas(
  pool: MockQuestion[],
  quotas: Array<{ chapters: string[]; count: number }>,
  usedDedupe: Set<string>,
  usedStemPrefix: Set<string>,
  preset: PhysExamPreset,
  rng: () => number,
  ps?: MockPracticeState,
): MockQuestion[] {
  const picked: MockQuestion[] = [];
  const normStem = (q: MockQuestion) =>
    q.stemMarkdown.replace(/\s+/g, '').replace(/[【】\[\]()（）]/g, '').slice(0, 32);

  const tryAdd = (q: MockQuestion): boolean => {
    const dk = q.dedupeKey || q.id;
    const sp = normStem(q);
    if (usedDedupe.has(dk) || (sp.length >= 16 && usedStemPrefix.has(sp))) return false;
    usedDedupe.add(dk);
    if (sp.length >= 16) usedStemPrefix.add(sp);
    picked.push(q);
    return true;
  };

  for (const quota of quotas) {
    const chSet = new Set(quota.chapters);
    const cands = rankAndShuffle(
      pool.filter((q) => chSet.has(q.chapterId)),
      preset,
      rng,
      ps,
    );
    let got = 0;
    for (const c of cands) {
      if (got >= quota.count) break;
      if (tryAdd(c)) got += 1;
    }
  }

  const totalTarget = quotas.reduce((sum, q) => sum + q.count, 0);
  if (picked.length < totalTarget) {
    const fallback = rankAndShuffle(pool, preset, rng, ps);
    for (const c of fallback) {
      if (picked.length >= totalTarget) break;
      tryAdd(c);
    }
  }
  return picked;
}

/**
 * Compose a full 100-point GDUT University Physics A(2) Standard Final Paper:
 *   Part I   单项选择题: 10 × 3分 = 30分 (Ch11–Ch17 stratified)
 *   Part II  填空题:     10 × 3分 = 30分 (Ch11–Ch16/17 stratified)
 *   Part III 计算题:      3 × 10分 = 30分 (Ch11–12 静电/介质 + Ch13 磁场 + Ch14 电磁感应)
 *   Part IV  简答题:      2 × 5分  = 10分 (Ch15 狭义相对论 + Ch16–17 量子/激光)
 * Total = 25 questions, 100 points.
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

  const usedDedupe = new Set<string>();
  const usedStemPrefix = new Set<string>();

  // Part I: 10 single-choice MCQs × 3 pts = 30 pts
  const mcqPool = allQuestions.filter(
    (q) => q.type === '单选题' && Boolean(q.answerKeys?.length) && q.options.length >= 2,
  );
  const mcqs = sortByChapter(
    pickWithQuotas(
      mcqPool,
      [
        { chapters: ['ch11'], count: 2 },
        { chapters: ['ch12'], count: 2 },
        { chapters: ['ch13'], count: 2 },
        { chapters: ['ch14'], count: 1 },
        { chapters: ['ch15'], count: 1 },
        { chapters: ['ch16'], count: 1 },
        { chapters: ['ch17'], count: 1 },
      ],
      usedDedupe,
      usedStemPrefix,
      preset,
      rng,
      practiceState,
    ),
  );

  // Part II: 10 fill-in-the-blank × 3 pts = 30 pts
  const blankPool = allQuestions.filter((q) => q.type === '填空题');
  const blanks = sortByChapter(
    pickWithQuotas(
      blankPool,
      [
        { chapters: ['ch11'], count: 1 },
        { chapters: ['ch12'], count: 2 },
        { chapters: ['ch13'], count: 2 },
        { chapters: ['ch14'], count: 2 },
        { chapters: ['ch15'], count: 1 },
        { chapters: ['ch16', 'ch17'], count: 2 },
      ],
      usedDedupe,
      usedStemPrefix,
      preset,
      rng,
      practiceState,
    ),
  );

  // Part III: 3 major calculation problems × 10 pts = 30 pts
  // Mirrors GDUT A/B Finals: Q21 (Ch11/12 Electrostatics/Dielectric), Q22 (Ch13 Magnetism), Q23 (Ch14 Induction)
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
      preset,
      rng,
      practiceState,
    ),
  );

  // Part IV: 2 short-answer / modern physics problems × 5 pts = 10 pts
  // Mirrors GDUT A/B Finals: Q24 (Ch15 Relativity), Q25 (Ch16/17 Quantum / Laser)
  const modernShortPrimary = essayPool.filter(
    (q) => (q.chapterId === 'ch15' || q.chapterId === 'ch16' || q.chapterId === 'ch17') && isShortConceptualEssay(q),
  );
  const modernShortFallback = essayPool.filter(
    (q) => q.chapterId === 'ch15' || q.chapterId === 'ch16' || q.chapterId === 'ch17',
  );
  // Combine so genuine 5-pt short answers appear in pool alongside Ch15/16/17 exercises for rich variety
  const shortPool =
    preset === 'highfreq' && modernShortPrimary.length >= 2
      ? [...modernShortPrimary, ...modernShortFallback]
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
      preset,
      rng,
      practiceState,
    ),
  );

  const slots: ComposedQuestionSlot[] = [
    ...mcqs.map((q, i) => ({
      question: q,
      section: 'mcq' as const,
      points: 3,
      slotLabel: `单选 ${i + 1}`,
    })),
    ...blanks.map((q, i) => ({
      question: q,
      section: 'blank' as const,
      points: 3,
      slotLabel: `填空 ${i + 1}`,
    })),
    ...calcs.map((q, i) => ({
      question: q,
      section: 'calc' as const,
      points: 10,
      slotLabel: `计算 ${i + 1}`,
    })),
    ...shorts.map((q, i) => ({
      question: q,
      section: 'short' as const,
      points: 5,
      slotLabel: `简答 ${i + 1}`,
    })),
  ];

  const questions = slots.map((s) => s.question);
  const chapterBreakdown: Record<string, number> = {};
  for (const q of questions) {
    chapterBreakdown[q.chapterId] = (chapterBreakdown[q.chapterId] ?? 0) + 1;
  }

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
  lines.push(`> **组卷模式**：${exam.presetLabel} · 随机种子 \`#${exam.seed}\` · 建议作答时长 120 分钟`);
  lines.push('');
  lines.push('---');
  lines.push('');

  lines.push(`## 一、单项选择题（本大题共 ${exam.mcqs.length} 小题，每小题 ${exam.mcqPointsEach} 分，共 ${exam.mcqs.length * exam.mcqPointsEach} 分）`);
  lines.push('');
  exam.mcqs.forEach((q, idx) => {
    lines.push(`**${idx + 1}.** [${q.chapterId.toUpperCase()} · ${q.sourceLabel ?? q.id}] ${q.stemMarkdown}`);
    lines.push('');
    for (const opt of q.options) {
      lines.push(`- **${opt.key}.** ${opt.text}`);
    }
    lines.push('');
  });

  lines.push(`## 二、填空题（本大题共 ${exam.blanks.length} 小题，每小题 ${exam.blankPointsEach} 分，共 ${exam.blanks.length * exam.blankPointsEach} 分）`);
  lines.push('');
  exam.blanks.forEach((q, idx) => {
    lines.push(`**${exam.mcqs.length + idx + 1}.** [${q.chapterId.toUpperCase()} · ${q.sourceLabel ?? q.id}] ${q.stemMarkdown}`);
    lines.push('');
  });

  lines.push(`## 三、计算题（本大题共 ${exam.calcs.length} 小题，每小题 ${exam.calcPointsEach} 分，共 ${exam.calcs.length * exam.calcPointsEach} 分）`);
  lines.push('');
  const calcStart = exam.mcqs.length + exam.blanks.length;
  exam.calcs.forEach((q, idx) => {
    lines.push(`### 第 ${calcStart + idx + 1} 题（${exam.calcPointsEach} 分 · ${q.chapterId.toUpperCase()}）`);
    lines.push('');
    lines.push(q.stemMarkdown);
    lines.push('');
  });

  lines.push(`## 四、简答题（本大题共 ${exam.shorts.length} 小题，每小题 ${exam.shortPointsEach} 分，共 ${exam.shorts.length * exam.shortPointsEach} 分）`);
  lines.push('');
  const shortStart = calcStart + exam.calcs.length;
  exam.shorts.forEach((q, idx) => {
    lines.push(`### 第 ${shortStart + idx + 1} 题（${exam.shortPointsEach} 分 · ${q.chapterId.toUpperCase()}）`);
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
    lines.push(`### 第 ${idx + 1} 题（${slot.slotLabel} · ${slot.points} 分${keyTag}）`);
    lines.push('');
    lines.push(q.answerMarkdown);
    lines.push('');
  });

  return lines.join('\n');
}
