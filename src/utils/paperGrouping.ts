import type { MockPaper } from '../types';

export type PaperGroupId =
  | 'gdut_official'
  | 'external_exams'
  | 'tsinghua_qbank'
  | 'rain_classroom'
  | 'ppt_textbook'
  | 'comprehensive';

export interface PaperGroupBucket {
  id: PaperGroupId;
  label: string;
  shortLabel: string;
  items: MockPaper[];
}

export function classifyPaperGroup(paper: MockPaper): PaperGroupId {
  const t = paper.title;
  if (paper.id === 29 || paper.id === 30 || paper.id <= 3 || t.includes('广工')) {
    return 'gdut_official';
  }
  if ((paper.id >= 34 && paper.id <= 37) || (t.includes('清华') && !t.includes('教材与清华'))) {
    return 'tsinghua_qbank';
  }
  if (
    paper.id === 31 ||
    paper.id === 32 ||
    paper.id === 33 ||
    paper.id === 38 ||
    t.includes('工科物理') ||
    t.includes('工科大学物理') ||
    t.includes('太原理工') ||
    t.includes('复习卷') ||
    t.includes('复习题') ||
    t.includes('外校') ||
    t.includes('A(1)') ||
    t.includes('B(I)')
  ) {
    return 'external_exams';
  }
  if (t.includes('雨课堂')) {
    return 'rain_classroom';
  }
  if (t.includes('死角补全') || t.includes('跨章节') || (paper.id >= 25 && paper.id <= 28)) {
    return 'comprehensive';
  }
  return 'ppt_textbook';
}

export function groupPapersForUi(papers: MockPaper[], query = ''): PaperGroupBucket[] {
  const q = query.trim().toLowerCase();
  const buckets: PaperGroupBucket[] = [
    { id: 'gdut_official', label: '2026 官方模拟与广工历年真题', shortLabel: '广工真题与模拟', items: [] },
    { id: 'external_exams', label: '外校期末真题与电学复习卷', shortLabel: '外校真题与复习卷', items: [] },
    { id: 'tsinghua_qbank', label: '清华大学《大学物理》分册题库', shortLabel: '清华大物题库', items: [] },
    { id: 'rain_classroom', label: '雨课堂 2026 秋作业与随堂测验', shortLabel: '雨课堂作业测验', items: [] },
    { id: 'ppt_textbook', label: 'PPT 课件经典例题与教材全量习题', shortLabel: '课件例题与教材', items: [] },
    { id: 'comprehensive', label: '考点死角补全与跨章节综合卷', shortLabel: '死角补全与综合', items: [] },
  ];
  const byId = new Map(buckets.map((b) => [b.id, b]));

  for (const p of papers) {
    if (
      q &&
      !p.title.toLowerCase().includes(q) &&
      !p.typeSummary.toLowerCase().includes(q) &&
      !String(p.id).includes(q)
    ) {
      continue;
    }
    byId.get(classifyPaperGroup(p))!.items.push(p);
  }

  // Sort GDUT official group so 2026 Official Mock A (29) & B (30) appear first, then 2024 A/B & 2022 B2
  const gdut = byId.get('gdut_official')!;
  gdut.items.sort((a, b) => {
    const rank = (id: number) => (id === 29 ? 0 : id === 30 ? 1 : id + 10);
    return rank(a.id) - rank(b.id);
  });

  // Sort PPT & textbook group so Paper #39 (Ch 11-12 2026 syllabus textbook items) appears first before Ch 13-17
  const pt = byId.get('ppt_textbook')!;
  pt.items.sort((a, b) => {
    const rank = (id: number) => (id === 39 ? 0 : id >= 18 && id <= 22 ? id - 17 : id + 20);
    return rank(a.id) - rank(b.id);
  });

  return buckets.filter((b) => b.items.length > 0);
}
