import type { MockQuestion } from '../types';

export type PhysMcqTopicId =
  | 'all'
  | 'ch11-gauss-field'
  | 'ch11-potential'
  | 'ch12-conductor'
  | 'ch12-capacitor'
  | 'ch13-biotsavart'
  | 'ch13-ampere-media'
  | 'ch13-lorentz-hall'
  | 'ch14-induction'
  | 'ch14-self-maxwell'
  | 'ch15-relativity'
  | 'ch16-photon-bohr'
  | 'ch16-17-wave-laser';

export interface PhysMcqTopicMeta {
  id: Exclude<PhysMcqTopicId, 'all'>;
  chapterTag: string;
  label: string;
  shortLabel: string;
  hint: string;
  patterns: RegExp[];
  preferredChapters: string[];
}

export const PHYS_MCQ_TOPICS: PhysMcqTopicMeta[] = [
  {
    id: 'ch11-gauss-field',
    chapterTag: '第11章',
    label: '库仑叠加与高斯定理',
    shortLabel: '高斯/场强',
    hint: '点电荷叠加、电偶极子、对称带电球/柱/面、立方体与缺口割补法',
    preferredChapters: ['ch11'],
    patterns: [
      /高斯定理|电通量|高斯面|立方体|正方体|缺口|割补|偏心.*腔|挖去|非均匀.*球|体电荷密度|库仑|点电荷|电偶极子|偶极矩|带电圆环|带电圆盘|带电细棒|均匀带电球|无限大.*带电平面|场强.*叠加/i,
    ],
  },
  {
    id: 'ch11-potential',
    chapterTag: '第11章',
    label: '静电场环路与电势梯度',
    shortLabel: '电势/梯度',
    hint: '静电场保守性、电势积分与叠加、等势面、电势能与电场力做功',
    preferredChapters: ['ch11'],
    patterns: [
      /电势|电位|等势面|电势差|电势能|电势梯度|环路定理.*静电|保守场|电场力.*功|外力.*功|移动.*电荷.*功/i,
    ],
  },
  {
    id: 'ch12-conductor',
    chapterTag: '第12章',
    label: '导体静电平衡与空腔屏蔽',
    shortLabel: '导体/屏蔽',
    hint: '静电平衡条件、空腔导体感应电荷、静电屏蔽、接地与金属球壳',
    preferredChapters: ['ch12'],
    patterns: [
      /静电平衡|静电屏蔽|空腔导体|导体球壳|金属球壳|金属球|金属板|导体表面|导体内|接地|感应电荷|孤立导体|导体带电/i,
    ],
  },
  {
    id: 'ch12-capacitor',
    chapterTag: '第12章',
    label: '电介质、电容与电场能量',
    shortLabel: '电容/介质',
    hint: '有介质高斯定理 D、极化束缚电荷、平板/圆柱/球形电容、断电定Q与接电定U',
    preferredChapters: ['ch12'],
    patterns: [
      /电介质|介电常数|极化|极化强度|有极分子|无极分子|双层介质|电位移|束缚电荷|自由电荷|电容器|平行板|极板|电容.*串|电容.*并|断开电源|接电源|电场能量|能量密度.*E/i,
    ],
  },
  {
    id: 'ch13-biotsavart',
    chapterTag: '第13章',
    label: '毕奥-萨伐尔与磁场叠加',
    shortLabel: '毕萨/叠加',
    hint: '电流元公式、直导线/半无限长导线/圆弧/载流圆环圆心与轴线磁感应强度、稳恒电流密度',
    preferredChapters: ['ch13'],
    patterns: [
      /毕奥|萨伐尔|电流元|半无限长|弯成.*半圆|圆弧|载流圆环|圆线圈|载流直导线|圆心.*磁感应强度|轴线.*磁感应强度|电流密度|欧姆定律.*微分|稳恒电流/i,
    ],
  },
  {
    id: 'ch13-ampere-media',
    chapterTag: '第13章',
    label: '安培环路定理与磁介质',
    shortLabel: '环路/磁介质',
    hint: '安培环路定理、载流圆柱/同轴电缆/螺线管/螺绕环、磁场高斯定理与磁介质 H',
    preferredChapters: ['ch13'],
    patterns: [
      /安培环路|环路定理|同轴电缆|螺线管|螺绕环|载流圆柱|实心圆柱|空心圆柱|偏心.*空腔|无限大.*载流平面|磁通量.*闭合|磁场.*高斯定理|磁介质|磁场强度|顺磁|抗磁|铁磁|磁化强度|磁导率|磁滞/i,
    ],
  },
  {
    id: 'ch13-lorentz-hall',
    chapterTag: '第13章',
    label: '洛伦兹力、安培力与霍尔效应',
    shortLabel: '磁力/霍尔',
    hint: '带电粒子在磁场中的回旋与偏转、安培力、载流线圈磁力矩与霍尔效应',
    preferredChapters: ['ch13'],
    patterns: [
      /洛伦兹|回旋|螺距|半径.*磁场|进入.*磁场|穿过.*磁场|速度选择器|质谱|安培力|载流导线.*受力|磁场力|磁力矩|磁矩|载流线圈.*力矩|霍尔|载流子|迁移率|高斯计/i,
    ],
  },
  {
    id: 'ch14-induction',
    chapterTag: '第14章',
    label: '法拉第定律、动生与感生电动势',
    shortLabel: '动生/感生',
    hint: '法拉第电磁感应定律、楞次定律、平动与转动导体棒动生电动势、变化磁场与涡旋感生电场',
    preferredChapters: ['ch14'],
    patterns: [
      /法拉第|楞次|感应电动势|感应电流|动生|切割磁感线|导体棒|金属棒|金属半圆|转动.*电动势|收尾速度|焦耳热|滑轨|导轨|感生|涡旋电场|贝塔加速器|电子感应加速器|变化.*磁场.*电场|非静电力|磁通量.*变化/i,
    ],
  },
  {
    id: 'ch14-self-maxwell',
    chapterTag: '第14章',
    label: '自感互感、磁能与麦克斯韦电磁波',
    shortLabel: '自互感/电磁波',
    hint: '自感系数 L、互感系数 M、磁场能量密度、位移电流、全电流定律与麦克斯韦平面电磁波',
    preferredChapters: ['ch14'],
    patterns: [
      /自感|互感|顺接|反接|时间常数|磁场能量|磁能|能量密度.*B|RL\s*电路|位移电流|全电流|麦克斯韦|电磁波|坡印廷|能流密度|光压|辐射压|横波|电矢.*磁矢|电磁场/i,
    ],
  },
  {
    id: 'ch15-relativity',
    chapterTag: '第15章',
    label: '狭义相对论时空与动力学',
    shortLabel: '狭义相对论',
    hint: '基本假设、同时相对性、时钟延缓与长度收缩、洛伦兹变换、质速/动能与能量-动量关系',
    preferredChapters: ['ch15'],
    patterns: [
      /相对论|惯性系|同时|时间延缓|时钟变慢|动钟|长度收缩|固有长度|固有时间|倾角|洛伦兹变换|速度变换|多普勒|时空间隔|类时|类空|光速不变|质速|静止质量|静能|相对论动能|能量.*动量|宇航员|飞船|火箭|介子|光年/i,
    ],
  },
  {
    id: 'ch16-photon-bohr',
    chapterTag: '第16章',
    label: '黑体、光电效应、康普顿与玻尔',
    shortLabel: '光电/康普顿/玻尔',
    hint: '黑体辐射、爱因斯坦光电效应方程、康普顿散射波长偏移与玻尔氢原子能级跃迁',
    preferredChapters: ['ch16'],
    patterns: [
      /黑体|斯特藩|维恩|普朗克|热辐射|光电效应|遏止电压|红限|截止频率|逸出功|光电子|光子|康普顿|散射波长|反冲电子|玻尔|氢原子|类氢|弗兰克|杜安|伦琴|能级|跃迁|赖曼|巴耳末|里德伯|光谱线/i,
    ],
  },
  {
    id: 'ch16-17-wave-laser',
    chapterTag: '第16–17章',
    label: '物质波、势阱算符简并度与激光能带',
    shortLabel: '量子/激光能带',
    hint: '德布罗意物质波、不确定关系、波函数与势阱、隧道与谐振子、算符对易关系、简并度与泡利原理、激光与半导体能带',
    preferredChapters: ['ch16', 'ch17'],
    patterns: [
      /德布罗意|物质波|电子衍射|不确定关系|不确定度|测不准|波函数|概率密度|几率密度|归一化|薛定谔|势阱|势垒|隧道效应|衰减常数|谐振子|零点能|算符|对易|厄米|简并|简并度|量子数|壳层|支壳层|泡利|自旋|费米子|玻色子|激光|受激辐射|自发辐射|粒子数反转|谐振腔|纵模|三能级|四能级|全息|相干|能带|能带交叠|价带|导带|禁带|满带|费米能级|超导|迈斯纳|半导体|绝缘体|本征|N\s*型|P\s*型/i,
    ],
  },
];

const CHAPTER_DEFAULT_TOPIC: Record<string, Exclude<PhysMcqTopicId, 'all'>> = {
  ch11: 'ch11-gauss-field',
  ch12: 'ch12-conductor',
  ch13: 'ch13-biotsavart',
  ch14: 'ch14-induction',
  ch15: 'ch15-relativity',
  ch16: 'ch16-photon-bohr',
  ch17: 'ch16-17-wave-laser',
};

export function classifyPhysMcqTopic(q: MockQuestion): Exclude<PhysMcqTopicId, 'all'> {
  const hay = [
    q.stemMarkdown,
    q.options.map((o) => o.text).join(' '),
    q.searchKeyword ?? '',
    q.sourceLabel ?? '',
    q.answerMarkdown.slice(0, 260),
  ].join(' ');

  let bestId: Exclude<PhysMcqTopicId, 'all'> | null = null;
  let bestScore = -1;

  for (const topic of PHYS_MCQ_TOPICS) {
    const matchesChapter = topic.preferredChapters.includes(q.chapterId);
    let score = 0;
    for (const pat of topic.patterns) {
      if (pat.test(hay)) {
        score += 4;
      }
    }
    if (score > 0 && matchesChapter) {
      score += 3;
    }
    if (score > bestScore && score > 0) {
      bestScore = score;
      bestId = topic.id;
    }
  }

  if (bestId) return bestId;
  return CHAPTER_DEFAULT_TOPIC[q.chapterId] ?? 'ch11-gauss-field';
}

export function getPhysTopicMeta(
  id: Exclude<PhysMcqTopicId, 'all'>,
): PhysMcqTopicMeta | undefined {
  return PHYS_MCQ_TOPICS.find((t) => t.id === id);
}

/**
 * Deduplicated pure objective MCQ pool for topic sprint mode.
 * Prefers official GDUT finals -> Rain Classroom quizzes/homework -> textbook exercises.
 */
export function buildDeduplicatedPhysMcqPool(
  questions: MockQuestion[],
  opts?: { includeMulti?: boolean },
): MockQuestion[] {
  const includeMulti = Boolean(opts?.includeMulti);
  const allowedTypes = includeMulti
    ? new Set(['单选题', '多选题', '判断题'])
    : new Set(['单选题', '判断题']);

  const bestByKey = new Map<string, MockQuestion>();

  const rankOf = (q: MockQuestion): number => {
    let r = 0;
    if (q.isRealExam) r += 100;
    if (q.paperId <= 3 || q.paperId === 29 || q.paperId === 30) r += 80;
    else if ((q.paperId >= 4 && q.paperId <= 13) || q.paperId >= 23) r += 40; // Rain Classroom HW & quizzes
    if (q.hasDiagram) r += 12;
    r += Math.min(20, Math.floor(q.answerMarkdown.length / 40));
    return r;
  };

  for (const q of questions) {
    if (!allowedTypes.has(q.type)) continue;
    if (!q.answerKeys || q.answerKeys.length === 0 || q.options.length === 0) continue;
    const key = q.dedupeKey || q.id;
    const prev = bestByKey.get(key);
    if (!prev || rankOf(q) > rankOf(prev)) {
      bestByKey.set(key, q);
    }
  }

  const chOrder: Record<string, number> = {
    ch11: 11,
    ch12: 12,
    ch13: 13,
    ch14: 14,
    ch15: 15,
    ch16: 16,
    ch17: 17,
  };

  return Array.from(bestByKey.values()).sort((a, b) => {
    const ca = chOrder[a.chapterId] ?? 99;
    const cb = chOrder[b.chapterId] ?? 99;
    if (ca !== cb) return ca - cb;
    if (a.paperId !== b.paperId) return a.paperId - b.paperId;
    return a.num - b.num;
  });
}

export function countPhysMcqsByTopic(
  pool: MockQuestion[],
): Record<PhysMcqTopicId, number> {
  const counts: Record<PhysMcqTopicId, number> = {
    all: pool.length,
    'ch11-gauss-field': 0,
    'ch11-potential': 0,
    'ch12-conductor': 0,
    'ch12-capacitor': 0,
    'ch13-biotsavart': 0,
    'ch13-ampere-media': 0,
    'ch13-lorentz-hall': 0,
    'ch14-induction': 0,
    'ch14-self-maxwell': 0,
    'ch15-relativity': 0,
    'ch16-photon-bohr': 0,
    'ch16-17-wave-laser': 0,
  };
  for (const q of pool) {
    const tid = classifyPhysMcqTopic(q);
    counts[tid] += 1;
  }
  return counts;
}
