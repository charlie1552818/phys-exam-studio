const SYNONYM_MAP: Record<string, string[]> = {
  高斯: ['高斯定理', '电通量', '磁通量', '对称场强'],
  电偶极子: ['偶极矩', '中垂线', '力矩'],
  电势: ['电位', '电势差', '电势梯度', '环路定理'],
  导体: ['静电平衡', '静电屏蔽', '空腔导体', '接地'],
  电介质: ['极化', '电位移矢量', '介电常数', '束缚电荷'],
  电容: ['电容器', '平行板', '同轴圆柱', '电场能量'],
  毕萨: ['毕奥-萨伐尔', '毕奥萨伐尔', '电流元', '磁感应强度'],
  安培: ['安培环路定理', '安培力', '磁力矩', '同轴电缆'],
  洛伦兹: ['洛伦兹力', '洛伦兹变换', '洛伦兹因子', '回旋半径'],
  霍尔: ['霍尔效应', '霍尔电压', '载流子'],
  磁介质: ['磁场强度', '顺磁质', '抗磁质', '铁磁质', '磁滞回线'],
  法拉第: ['电磁感应定律', '感应电动势', '楞次定律'],
  动生: ['动生电动势', '切割磁感线', '转动导体棒'],
  感生: ['感生电动势', '涡旋电场', '感生电场'],
  自感: ['自感系数', '螺线管自感', '磁场能量'],
  互感: ['互感系数', '互感电动势', '矩形线框'],
  位移电流: ['全电流', '麦克斯韦', '变化电场'],
  麦克斯韦: ['麦克斯韦方程组', '位移电流', '电磁波'],
  相对论: ['狭义相对论', '同时相对性', '时钟延缓', '长度收缩', '质能关系'],
  黑体: ['黑体辐射', '斯特藩', '维恩位移', '普朗克'],
  光电: ['光电效应', '遏止电压', '截止频率', '逸出功', '爱因斯坦'],
  康普顿: ['康普顿散射', '康普顿波长', '散射角', '反冲电子'],
  玻尔: ['玻尔理论', '氢原子', '能级跃迁', '赖曼系', '巴耳末系'],
  德布罗意: ['物质波', '德布罗意波长', '电子衍射'],
  不确定: ['不确定关系', '海森堡', '波包'],
  波函数: ['概率密度', '归一化', '薛定谔方程', '势阱'],
  势阱: ['一维无限深势阱', '定态薛定谔方程', '本征能量'],
  量子数: ['主量子数', '角量子数', '磁量子数', '自旋', '泡利不相容'],
  激光: ['受激辐射', '粒子数反转', '谐振腔', '相干性', '全息'],
  能带: ['价带', '导带', '禁带', '满带', '本征半导体', 'N型', 'P型'],
};

const SHORT_SHORTHAND_KEYS = new Set(['高斯', '毕萨', '安培', '霍尔', '动生', '感生', '光电', '玻尔', '势阱', '能带']);

const FALSE_COMPOUND_GUARD: Record<string, RegExp> = {};

const PINYIN_INITIALS: Record<string, string[]> = {
  gs: ['高斯定理'],
  gsdl: ['高斯定理'],
  jdc: ['静电场'],
  jdph: ['静电平衡'],
  jdpb: ['静电屏蔽'],
  djz: ['电介质'],
  drq: ['电容器'],
  dcnl: ['电场能量'],
  bs: ['毕奥-萨伐尔'],
  ap: ['安培环路定理'],
  aphl: ['安培环路定理'],
  llz: ['洛伦兹'],
  he: ['霍尔效应'],
  cjz: ['磁介质'],
  dcgy: ['电磁感应'],
  dsdds: ['动生电动势'],
  gsdds: ['感生电动势'],
  wxdc: ['涡旋电场'],
  zghg: ['自感互感'],
  wydl: ['位移电流'],
  mksw: ['麦克斯韦'],
  dcb: ['电磁波'],
  xdl: ['狭义相对论'],
  szyh: ['时钟延缓'],
  cdss: ['长度收缩'],
  gdyx: ['光电效应'],
  kpd: ['康普顿散射'],
  be: ['玻尔理论'],
  dbly: ['德布罗意波'],
  bqd: ['不确定关系'],
  bhs: ['波函数'],
  xde: ['薛定谔方程'],
  pl: ['泡利不相容'],
  jg: ['激光'],
  nb: ['能带结构'],
  bdt: ['半导体'],
};

const FUZZY_ASCII_TERMS = [
  'gauss',
  'ampere',
  'lorentz',
  'faraday',
  'lenz',
  'maxwell',
  'hall',
  'compton',
  'bohr',
  'debroglie',
  'heisenberg',
  'schrodinger',
  'pauli',
  'laser',
];

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let diffs = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      diffs += 1;
      if (diffs > 1) return false;
      if (a.length > b.length) i += 1;
      else if (b.length > a.length) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  return diffs + (a.length - i) + (b.length - j) <= 1;
}

export interface ExpandedQuery {
  raw: string;
  terms: string[];
  expandedAliases: string[];
  isShortAlias: boolean;
  exactOnly: boolean;
  availableAliases: string[];
}

export function expandSearchQuery(
  rawQuery: string,
  options?: { exactOnly?: boolean },
): ExpandedQuery {
  const raw = rawQuery.trim().toLowerCase();
  const exactOnly = Boolean(options?.exactOnly);
  if (!raw) {
    return {
      raw: '',
      terms: [],
      expandedAliases: [],
      isShortAlias: false,
      exactOnly,
      availableAliases: [],
    };
  }

  const tokens = raw.split(/\s+/).filter(Boolean);
  const terms = new Set<string>([raw, ...tokens]);
  const aliases: string[] = [];

  for (const tok of tokens) {
    const syn = SYNONYM_MAP[tok];
    if (syn) {
      for (const s of syn) {
        if (!aliases.includes(s)) aliases.push(s);
      }
    }
    const py = PINYIN_INITIALS[tok];
    if (py) {
      for (const s of py) {
        if (!aliases.includes(s)) aliases.push(s);
      }
    }
    if (/^[a-z]{3,}$/.test(tok)) {
      for (const cand of FUZZY_ASCII_TERMS) {
        if (cand !== tok && editDistanceAtMostOne(tok, cand)) {
          if (!aliases.includes(cand)) aliases.push(cand);
        }
      }
    }
  }

  if (!exactOnly) {
    for (const a of aliases) terms.add(a.toLowerCase());
  }

  return {
    raw,
    terms: Array.from(terms),
    expandedAliases: exactOnly ? [] : aliases,
    isShortAlias: !exactOnly && tokens.some((t) => SHORT_SHORTHAND_KEYS.has(t)),
    exactOnly,
    availableAliases: aliases,
  };
}

function matchesStandaloneShort(lowHaystack: string, shortTerm: string): boolean {
  const guard = FALSE_COMPOUND_GUARD[shortTerm];
  if (!guard) return lowHaystack.includes(shortTerm);
  const cleaned = lowHaystack.replace(new RegExp(guard.source, 'g'), ' ');
  return cleaned.includes(shortTerm);
}

export function scoreSmartText(haystack: string, expanded: ExpandedQuery): number {
  if (expanded.terms.length === 0) return 3;
  const low = haystack.toLowerCase();

  if (expanded.exactOnly) {
    return low.includes(expanded.raw) ? 3 : 0;
  }

  if (expanded.isShortAlias) {
    const primary = expanded.expandedAliases[0]?.toLowerCase();
    if (primary && low.includes(primary)) return 3;
    for (let i = 1; i < expanded.expandedAliases.length; i += 1) {
      if (low.includes(expanded.expandedAliases[i].toLowerCase())) return 2;
    }
    if (matchesStandaloneShort(low, expanded.raw)) return 2;
    return 0;
  }

  if (expanded.raw && low.includes(expanded.raw)) return 3;
  for (const a of expanded.expandedAliases) {
    if (low.includes(a.toLowerCase())) return 1;
  }
  return 0;
}

export function matchesSmartText(haystack: string, expanded: ExpandedQuery): boolean {
  return scoreSmartText(haystack, expanded) > 0;
}

export function pickHighlightTerm(haystack: string, expanded: ExpandedQuery): string | undefined {
  if (expanded.terms.length === 0) return undefined;
  const low = haystack.toLowerCase();
  if (expanded.exactOnly) return low.includes(expanded.raw) ? expanded.raw : undefined;

  if (expanded.isShortAlias) {
    for (const a of expanded.expandedAliases) {
      const al = a.toLowerCase();
      if (low.includes(al)) return a;
    }
    if (matchesStandaloneShort(low, expanded.raw)) return expanded.raw;
    return undefined;
  }

  if (expanded.raw && low.includes(expanded.raw)) return expanded.raw;
  for (const a of expanded.expandedAliases) {
    if (low.includes(a.toLowerCase())) return a;
  }
  return undefined;
}
