import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  FileArchive,
  FileText,
  Flame,
  Image as ImageIcon,
  Layers,
  Lock,
  Network,
  Play,
  Presentation,
  Printer,
  Search,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Chapter,
  ContextDrawerTarget,
  MaterialsManifest,
  MockExamDataset,
  MockPracticeState,
  UserAnnotationState,
} from '../types';
import type { StudyCardSummary, StudyProblemSummary } from '../data/studyIndex.generated';
import { RENDERED_CHAPTER_BLUEPRINTS } from '../data/blueprintHtml.generated';
import { formatRelativeTime } from '../utils/resumeStore';
import type { ResumeState } from '../utils/resumeStore';
import { stripMarkdownPlain } from '../utils/markdownPlain';
import { groupPapersForUi, type PaperGroupId } from '../utils/paperGrouping';
import { InteractiveMindMapStage } from './InteractiveMindMapStage';
import { RichInline } from './RichExamContent';
import { EmptyState, ScrollStrip, SkeletonCards, UsageTipPopover } from './UiPrimitives';

type PdfOpenTarget = Extract<ContextDrawerTarget, { kind: 'pdf' }>;

interface MindMapItem {
  id: string;
  label: string;
  file: string;
  chapterId: string;
  caption: string;
}

const MIND_MAPS: MindMapItem[] = [
  {
    id: 'overview',
    label: '全书总纲',
    file: 'overview-mindmap.svg',
    chapterId: 'all',
    caption: '广工《大学物理 A(2)》第 11–17 章全书知识框架全景（纯矢量 SVG 绘制）',
  },
  {
    id: 'ch11',
    label: '第11章 静电场',
    file: 'ch11-mindmap.svg',
    chapterId: 'ch11',
    caption: '第 11 章：库仑定律、场强叠加积分、电通量与高斯定理、环路定理、电势与电势梯度',
  },
  {
    id: 'ch12',
    label: '第12章 导体电介质',
    file: 'ch12-mindmap.svg',
    chapterId: 'ch12',
    caption: '第 12 章：导体静电平衡与屏蔽、电介质极化与 D 的高斯定理、三大电容器与静电场能量',
  },
  {
    id: 'ch13',
    label: '第13章 稳恒磁场',
    file: 'ch13-mindmap.svg',
    chapterId: 'ch13',
    caption: '第 13 章：稳恒电流与毕-萨定律、磁场高斯与安培环路定理、洛伦兹/安培/霍尔效应与磁介质 H',
  },
  {
    id: 'ch14',
    label: '第14章 电磁感应',
    file: 'ch14-mindmap.svg',
    chapterId: 'ch14',
    caption: '第 14 章：法拉第与楞次定律、动生与感生电动势、自感互感与磁能、位移电流与麦克斯韦电磁波',
  },
  {
    id: 'ch15',
    label: '第15章 狭义相对论',
    file: 'ch15-mindmap.svg',
    chapterId: 'ch15',
    caption: '第 15 章：两条基本假设、同时相对性、时间延缓与长度收缩、洛伦兹变换与相对论质能动力学',
  },
  {
    id: 'ch16',
    label: '第16章 量子物理',
    file: 'ch16-mindmap.svg',
    chapterId: 'ch16',
    caption: '第 16 章：黑体辐射、光电效应与康普顿散射、玻尔理论、物质波、不确定关系与势阱波函数/量子数',
  },
  {
    id: 'ch17',
    label: '第17章 激光与能带',
    file: 'ch17-mindmap.svg',
    chapterId: 'ch17',
    caption: '第 17 章：受激辐射与粒子数反转、激光四特性、导体/绝缘体/半导体禁带宽度与本征/杂质半导体',
  },
];

const FIELD_SYMMETRY_ROWS = [
  {
    law: '场源通量定律（高斯定理）',
    electro: '$\\oint \\vec{E}\\cdot\\mathrm{d}\\vec{S} = \\dfrac{\\sum q_i}{\\varepsilon_0}$（有源场，电场线起于正荷止于负荷）',
    magneto: '$\\oint \\vec{B}\\cdot\\mathrm{d}\\vec{S} = 0$（无源场，磁感线必为闭合曲线）',
    media: '$\\oint \\vec{D}\\cdot\\mathrm{d}\\vec{S} = \\sum q_0$（仅自由电荷）',
    trap: '通量只看面内净电荷 $\\sum q_i$，但面上 $\\vec{E}$ 由内外全部电荷共同决定',
  },
  {
    law: '环路积分定律（环流定理）',
    electro: '$\\oint \\vec{E}\\cdot\\mathrm{d}\\vec{l} = 0$（保守无旋场，可引入电势 $U$）',
    magneto: '$\\oint \\vec{B}\\cdot\\mathrm{d}\\vec{l} = \\mu_0 \\sum I_i$（有旋场，右手螺旋定电流正负）',
    media: '$\\oint \\vec{H}\\cdot\\mathrm{d}\\vec{l} = \\sum I_0$（仅传导电流）',
    trap: '一段非闭合直导线不可用安培环路定理！感生电场 $\\oint \\vec{E}_i\\cdot\\mathrm{d}\\vec{l} \\neq 0$',
  },
  {
    law: '核心对称分布（柱 / 球）',
    electro: '球面内 $0$ 外 $\\dfrac{q}{4\\pi\\varepsilon_0 r^2}$；无限长线 $\\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}$；平面 $\\dfrac{\\sigma}{2\\varepsilon_0}$',
    magneto: '直导线 $\\dfrac{\\mu_0 I}{2\\pi r}$；圆心 $\\dfrac{\\mu_0 I\\theta}{4\\pi R}$；螺线管 $\\mu_0 nI$；圆柱内 $\\dfrac{\\mu_0 I r}{2\\pi R^2}$',
    media: '$\\vec{E} = \\dfrac{\\vec{D}}{\\varepsilon_0\\varepsilon_r}$；$\\vec{B} = \\mu_0\\mu_r \\vec{H}$',
    trap: '同轴电缆 $r > c$ 净电流为 $0$ 故 $B = 0$；球面内等势 $U = \\dfrac{q}{4\\pi\\varepsilon_0 R}$',
  },
  {
    law: '场能量密度与储能',
    electro: '$w_e = \\dfrac{1}{2}\\varepsilon_0\\varepsilon_r E^2 = \\dfrac{1}{2}\\vec{D}\\cdot\\vec{E}$；$W = \\dfrac{Q^2}{2C} = \\dfrac{1}{2}CU^2$',
    magneto: '$w_m = \\dfrac{B^2}{2\\mu_0\\mu_r} = \\dfrac{1}{2}\\vec{B}\\cdot\\vec{H}$；$W = \\dfrac{1}{2}LI^2$',
    media: '电磁波能量均分：$w_e = w_m$',
    trap: '电容插介质：断电源定 $Q \\Rightarrow W$ 减小；接电源定 $U \\Rightarrow W$ 增大',
  },
  {
    law: '时变电磁耦合（麦克斯韦）',
    electro: '变化磁场激发涡旋电场：$\\oint \\vec{E}_i\\cdot\\mathrm{d}\\vec{l} = -\\dfrac{\\mathrm{d}\\Phi_B}{\\mathrm{d}t}$',
    magneto: '变化电场等价位移电流：$\\oint \\vec{H}\\cdot\\mathrm{d}\\vec{l} = \\sum I_0 + \\dfrac{\\mathrm{d}\\Phi_D}{\\mathrm{d}t}$',
    media: '波速 $u = \\dfrac{1}{\\sqrt{\\varepsilon\\mu}}$，坡印廷矢量 $\\vec{S} = \\vec{E}\\times\\vec{H}$',
    trap: '位移电流不生焦耳热，但激发磁场；充电平板电容器 $I_d = I_c$',
  },
];

const MODERN_PHYS_ROWS = [
  {
    topic: '狭义相对论时空观',
    formula: '$\\gamma = \\dfrac{1}{\\sqrt{1-v^2/c^2}}$，$\\Delta t = \\gamma\\Delta\\tau$，$l = \\dfrac{l_0}{\\gamma}$',
    cond: '原时同地最短，原长静止最长',
    freq: '24A/B简答·选填',
    note: '$0.6c \\to \\gamma=\\dfrac{5}{4}$；$0.8c \\to \\gamma=\\dfrac{5}{3}$；$\\dfrac{\\sqrt{3}}{2}c \\to \\gamma=2$',
  },
  {
    topic: '相对论质能与动量',
    formula: '$E_k = (\\gamma-1)m_0c^2$，$E^2 = (pc)^2 + (m_0c^2)^2$',
    cond: '加速做功 $W = \\Delta E_k = \\Delta m c^2$',
    freq: '24A填16·B选7',
    note: '完全非弹性碰撞静质量增大，总能量守恒',
  },
  {
    topic: '光电效应与康普顿',
    formula: '$h\\nu = eU_a + A$；$\\Delta\\lambda = \\lambda_C(1-\\cos\\varphi)$',
    cond: '$\\lambda_C = \\dfrac{h}{m_0c} \\approx 2.426\\,\\mathrm{pm}$',
    freq: '24A填17/简答',
    note: '$U_a$ 仅随 $\\nu$ 增；$\\Delta\\lambda$ 仅与散射角 $\\varphi$ 有关',
  },
  {
    topic: '玻尔氢原子能级',
    formula: '$E_n = -\\dfrac{13.6}{n^2}\\,\\mathrm{eV}$，$\\dfrac{1}{\\lambda} = R\\left(\\dfrac{1}{k^2} - \\dfrac{1}{n^2}\\right)$',
    cond: '赖曼 $k=1$（紫外），巴耳末 $k=2$（可见）',
    freq: '24A填19·B填18',
    note: '赖曼最长波 $2\\to 1$ 需 $10.2\\,\\mathrm{eV}$；$\\dfrac{1}{\\lambda_3}=\\dfrac{1}{\\lambda_1}+\\dfrac{1}{\\lambda_2}$',
  },
  {
    topic: '物质波与不确定关系',
    formula: '$\\lambda = \\dfrac{h}{p} = \\dfrac{h}{\\sqrt{2m_0eU}}$；$\\Delta x\\cdot\\Delta p_x \\ge \\dfrac{\\hbar}{2}$',
    cond: '波包越窄 $\\Delta x$ 越小，$\\Delta p$ 越大',
    freq: '24A填18/20·B选9',
    note: '单缝衍射中央明纹宽 $d = \\dfrac{2Dh}{ap}$',
  },
  {
    topic: '势阱、量子数与能带',
    formula: '$E_n = \\dfrac{n^2h^2}{8ma^2}$；主壳层 $2n^2$ 电子；$\\Delta E_g$ 窄',
    cond: '$l=0,\\dots,n-1$，$m_l=-l,\\dots,+l$，$m_s=\\pm\\dfrac{1}{2}$',
    freq: '24A选9/10·B填19/20',
    note: '基态势阱 $[\\frac{a}{4},\\frac{3a}{4}]$ 概率 $\\dfrac{1}{2}+\\dfrac{1}{\\pi}\\approx 81.8\\%$',
  },
];

interface KnowledgeFrameworkProps {
  chapters: Chapter[];
  cardIndex: StudyCardSummary[];
  problemIndex: StudyProblemSummary[];
  userState: UserAnnotationState;
  mockPractice: MockPracticeState;
  mockDataset: MockExamDataset | null;
  mockLoading: boolean;
  resumeState: ResumeState;
  dueSrsCount: number;
  inWeChat: boolean;
  manifest: MaterialsManifest | null;
  manifestLoading: boolean;
  manifestError: string | null;
  onRetryManifest: () => void;
  onClearResume: () => void;
  onExportNotesMd: () => void;
  onSwitchView: (view: 'framework' | 'cheatsheet' | 'knowledge' | 'problems' | 'mockbank' | 'reader') => void;
  onJumpToCard: (cardId: string) => void;
  onJumpToProblem: (problemId: string) => void;
  onJumpToChapterCards: (chapterId: string) => void;
  onJumpToChapterProblems: (chapterId: string) => void;
  onJumpToChapterQuiz: (chapterId: string) => void;
  onJumpToPaper: (paperId: number, questionIdx?: number) => void;
  onJumpToComposeExam: () => void;
  onJumpToSrsReview: () => void;
  onJumpToReaderDoc: (docFile: string, isPpt: boolean) => void;
  onOpenPptRef: (docFile: string, slideNum: number) => void;
  onOpenPdf: (target: PdfOpenTarget) => void;
}

export function KnowledgeFramework({
  chapters,
  cardIndex,
  problemIndex,
  userState,
  mockPractice,
  mockDataset,
  mockLoading,
  resumeState,
  dueSrsCount,
  inWeChat,
  manifest,
  manifestLoading,
  manifestError,
  onRetryManifest,
  onClearResume,
  onExportNotesMd,
  onSwitchView,
  onJumpToCard,
  onJumpToProblem,
  onJumpToChapterCards,
  onJumpToChapterProblems,
  onJumpToChapterQuiz,
  onJumpToPaper,
  onJumpToComposeExam,
  onJumpToSrsReview,
  onJumpToReaderDoc,
  onOpenPptRef,
  onOpenPdf,
}: KnowledgeFrameworkProps) {
  const [activeMapId, setActiveMapId] = useState<string>('overview');
  const [homePaperCat, setHomePaperCat] = useState<'all' | PaperGroupId>('all');
  const [homePaperQuery, setHomePaperQuery] = useState<string>('');
  const [matCategory, setMatCategory] = useState<string>('all');
  const [matQuery, setMatQuery] = useState<string>('');
  const [showCollectionDetails, setShowCollectionDetails] = useState(false);
  const [showOfficialOutline, setShowOfficialOutline] = useState(true);
  const [previewImgUrl, setPreviewImgUrl] = useState<{ url: string; title: string } | null>(null);
  const baseUrl = import.meta.env.BASE_URL;

  const activeMap = MIND_MAPS.find((m) => m.id === activeMapId) ?? MIND_MAPS[0];
  const totalPapersCount = mockDataset?.papers.length ?? 38;
  const totalQuestionsCount = mockDataset?.summary.totalQuestions ?? 1000;

  const homePaperGroups = useMemo(() => {
    if (!mockDataset) return [];
    return groupPapersForUi(mockDataset.papers, homePaperQuery);
  }, [mockDataset, homePaperQuery]);

  const homePaperGroupsAll = useMemo(() => {
    if (!mockDataset) return [];
    return groupPapersForUi(mockDataset.papers);
  }, [mockDataset]);

  const homeVisiblePapers = useMemo(() => {
    if (homePaperCat === 'all') {
      return homePaperGroups.flatMap((g) => g.items);
    }
    return homePaperGroups.find((g) => g.id === homePaperCat)?.items ?? [];
  }, [homePaperGroups, homePaperCat]);

  const homePaperProgress = useMemo(() => {
    const map = new Map<number, { done: number; total: number }>();
    if (!mockDataset) return map;
    for (const p of mockDataset.papers) {
      map.set(p.id, { done: 0, total: p.questionCount });
    }
    for (const q of mockDataset.questions) {
      const done =
        Boolean(mockPractice.doneKeys[q.dedupeKey]) ||
        Boolean(mockPractice.submittedKeys[q.dedupeKey]) ||
        Boolean(mockPractice.selfRatings[q.dedupeKey]);
      if (done) {
        const entry = map.get(q.paperId);
        if (entry) entry.done += 1;
      }
    }
    return map;
  }, [mockDataset, mockPractice.doneKeys, mockPractice.submittedKeys, mockPractice.selfRatings]);

  const categories = useMemo(() => {
    if (!manifest) return [];
    const counts: Record<string, number> = {};
    manifest.files.forEach((f) => {
      counts[f.category] = (counts[f.category] ?? 0) + 1;
    });
    return Object.entries(counts);
  }, [manifest]);

  const filteredFiles = useMemo(() => {
    if (!manifest) return [];
    const q = matQuery.trim().toLowerCase();
    return manifest.files.filter((f) => {
      if (matCategory !== 'all' && f.category !== matCategory) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.fileName.toLowerCase().includes(q) ||
        f.note.toLowerCase().includes(q)
      );
    });
  }, [manifest, matCategory, matQuery]);

  const chapterStats = useMemo(() => {
    const map: Record<string, { cards: number; problems: number }> = {};
    chapters.forEach((ch) => {
      map[ch.id] = {
        cards: cardIndex.filter((c) => c.chapterId === ch.id).length,
        problems: problemIndex.filter((p) => p.chapterId === ch.id).length,
      };
    });
    return map;
  }, [chapters, cardIndex, problemIndex]);

  const chapterMasteryRows = useMemo(() => {
    const subs = mockPractice.paperSubmissions;
    const latestQuizAcc = subs.length > 0 ? subs[0].accuracyPct : null;
    const rows = chapters.map((ch) => {
      const chCards = cardIndex.filter((c) => c.chapterId === ch.id);
      let anchorsTotal = 0;
      let anchorsDone = 0;
      for (const c of chCards) {
        anchorsTotal += c.anchorCount;
        for (let idx = 0; idx < c.anchorCount; idx += 1) {
          if (userState.checkedIds[`${c.id}-a-${idx}`]) anchorsDone += 1;
        }
      }
      const cardPct = anchorsTotal > 0 ? Math.round((anchorsDone / anchorsTotal) * 100) : 0;

      const chProbs = problemIndex.filter((p) => p.chapterId === ch.id);
      const probsDone = chProbs.filter((p) => Boolean(userState.solvedProblems[p.id])).length;
      const probPct = chProbs.length > 0 ? Math.round((probsDone / chProbs.length) * 100) : null;

      const chTitleShort = ch.title.slice(0, 2);
      const chSubs = subs.filter(
        (s) =>
          s.paperTitle?.includes(`第${ch.num}章`) ||
          s.paperTitle?.includes(chTitleShort) ||
          s.paperTitle?.toLowerCase().includes(ch.id),
      );
      const quizPct =
        chSubs.length > 0
          ? Math.round(chSubs.reduce((sum, s) => sum + s.accuracyPct, 0) / chSubs.length)
          : null;

      const parts = [cardPct];
      if (probPct !== null) parts.push(probPct);
      if (quizPct !== null) parts.push(quizPct);
      const overallPct = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
      const started = anchorsDone > 0 || probsDone > 0 || quizPct !== null;

      let weakestKind: 'cards' | 'problems' | 'quiz' = 'cards';
      let weakestLabel = '补强考点卡';
      if (probPct !== null && probPct <= cardPct) {
        weakestKind = 'problems';
        weakestLabel = '练本章真题';
      } else if (quizPct !== null && quizPct < 80) {
        weakestKind = 'quiz';
        weakestLabel = '刷本章客观题';
      } else if (cardPct === 100 && (probPct === null || probPct === 100)) {
        weakestKind = 'quiz';
        weakestLabel = '冲刺章节刷题';
      }

      return {
        ch,
        anchorsDone,
        anchorsTotal,
        cardPct,
        probsDone,
        probsTotal: chProbs.length,
        probPct,
        quizPct: quizPct ?? latestQuizAcc,
        hasDirectQuiz: quizPct !== null,
        started,
        overallPct,
        weakestKind,
        weakestLabel,
      };
    });

    const anyStarted = rows.some((r) => r.started);
    if (anyStarted) {
      return [...rows].sort((a, b) => a.overallPct - b.overallPct || a.ch.num - b.ch.num);
    }
    return rows;
  }, [chapters, cardIndex, problemIndex, userState, mockPractice.paperSubmissions]);

  const hasAnyMasteryData = useMemo(
    () => chapterMasteryRows.some((r) => r.started),
    [chapterMasteryRows],
  );

  const hasResume = Boolean(
    resumeState.knowledgeCardId || resumeState.problemId || resumeState.paperId || dueSrsCount > 0,
  );
  const resumeRelTime = formatRelativeTime(resumeState.updatedAt);

  return (
    <div className="framework-page">
      {/* Print-only A4 Header */}
      <header className="print-only-header">
        <h1>广工《大学物理 A(2)》考前速查纸（A4 双栏打印版）</h1>
        <p>覆盖第 11–17 章核心公式、静电场与磁场对称对照、电磁感应与近代物理速查 · 大学物理 A(2) 工作台</p>
      </header>

      {/* Hero Panel */}
      <section className="hero-panel no-print" aria-label="大学物理 A(2) 复习总览">
        <div className="hero-panel__top">
          <div className="hero-panel__copy">
            <div className="hero-panel__eyebrow">
              <span className="badge badge--accent">广工《大学物理 A(2)》期末备考工作台 · 2026秋</span>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => window.print()}
                  title="将 7 章高频公式、真题避坑与两张速查表排成 A4 双栏黑白打印版"
                >
                  <Printer size={14} aria-hidden="true" />
                  <span>打印 A4 速查纸</span>
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={onExportNotesMd}
                  title="汇总导出所有考点个人笔记、已掌握打卡与错题本（Markdown）"
                >
                  <FileText size={14} aria-hidden="true" />
                  <span>导出我的笔记</span>
                </button>
                <UsageTipPopover
                  label="功能说明"
                  summary={`该页集成 2026 秋官方期末复习要点、8 张纯矢量思维导图、第 11–17 章考点蓝图、全部 ${totalPapersCount} 套试卷分类直选、按复习要点自动组卷入口与 ${manifest?.totalFiles ?? 67} 份原始资料；顶部导航或 Ctrl/⌘ K 可直达考点精读、真题精讲、在线刷题与全文检索。`}
                />
              </div>
            </div>
            <h1 className="hero-panel__title">导图与资料总览</h1>
            <p className="hero-panel__lead">
              一站汇聚 2026 秋《大学物理 A(2)》官方期末复习要点与模拟题 A/B 卷、36 份教学与雨课堂补录课件（813 页）、广工历年真题、外校期末真题与电学复习卷、清华大学《大学物理》四册题库、23 次雨课堂作业、44 节随堂测验、课件例题与教材习题，共 {totalPapersCount} 套试卷 {totalQuestionsCount} 题在线刷题，支持按每套试卷直选及按 2026 复习要点自动组卷。
            </p>
            <button
              type="button"
              className="btn btn--ghost btn--xs hero-expander-btn"
              aria-expanded={showCollectionDetails}
              onClick={() => setShowCollectionDetails((v) => !v)}
            >
              <span>{showCollectionDetails ? '收起收录详情' : '查看收录详情'}</span>
              <ChevronDown
                size={14}
                aria-hidden="true"
                style={{
                  transform: showCollectionDetails ? 'rotate(180deg)' : 'none',
                  transition: 'transform 160ms var(--ease-out)',
                }}
              />
            </button>
            {showCollectionDetails && (
              <p className="hero-panel__details">
                <RichInline
                  text={`完整收录肖万能老师 2026-12-24 发布的《26秋物理A(2)复习要点》与两套官方模拟题 A/B 卷及评分标准（附完整原压缩包下载）；24 份大学物理 A(2) 教学主课件（561 页）+ 12 份 2026 秋雨课堂补录高清课件（252 页），合计 36 份 813 页支持站内 PDF 逐页预览与全文/OCR 检索；题库全面覆盖广工 2024–2025 秋 A2 真题 A/B 卷、2022 B2 真题、外校历年工科物理期末真题与下册必刷复习卷、清华大学《大学物理》电学/磁学/相对论/量子力学四册题库、雨课堂 23 次课后作业与 44 节随堂测验、36 份 PPT 课件经典例题、《大学物理学（下）》课后习题，以及 4 套死角补全与跨章交叉融合卷，合计 ${totalPapersCount} 套 ${totalQuestionsCount} 题。`}
                />
              </p>
            )}
          </div>
        </div>

        <div className="kpi-grid" aria-label="资料统计">
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--accent" aria-hidden="true">
              <Network size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">8</span>
              <span className="kpi-tile__label">矢量思维导图（总纲+Ch11–17）</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--success" aria-hidden="true">
              <Layers size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">{totalPapersCount} 套 · {totalQuestionsCount} 题</span>
              <span className="kpi-tile__label">全量在线套卷（广工/外校/清华/雨课堂/教材）</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--info" aria-hidden="true">
              <Presentation size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">{manifest?.pptSlidesIndexed ?? 813}</span>
              <span className="kpi-tile__label">页教学与雨课堂补录 PPT</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--warn" aria-hidden="true">
              <FileArchive size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">{manifest?.totalFiles ?? 65}</span>
              <span className="kpi-tile__label">份可查可下课程原件</span>
            </div>
          </div>
        </div>
      </section>

      {/* Continue Learning (继续学习) Strip */}
      {hasResume && (
        <section className="resume-strip no-print" aria-label="继续上次学习">
          <div className="resume-strip__head">
            <Clock size={15} aria-hidden="true" />
            <strong>继续学习</strong>
            {resumeRelTime && <span className="resume-strip__time">{resumeRelTime}</span>}
          </div>
          <div className="resume-strip__actions">
            {dueSrsCount > 0 && (
              <button type="button" className="btn btn--primary btn--sm" onClick={onJumpToSrsReview}>
                <Play size={13} aria-hidden="true" />
                <span>今日错题待复习（{dueSrsCount} 题）</span>
              </button>
            )}
            {resumeState.paperId && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onJumpToPaper(resumeState.paperId!, resumeState.questionIdx)}
              >
                <Layers size={13} aria-hidden="true" />
                <span>
                  续刷：{resumeState.paperTitle?.slice(0, 14) ?? `套卷 ${resumeState.paperId}`} 第{' '}
                  {(resumeState.questionIdx ?? 0) + 1} 题
                  {resumeState.paperUpdatedAt
                    ? ` · ${formatRelativeTime(resumeState.paperUpdatedAt)}`
                    : ''}
                </span>
              </button>
            )}
            {resumeState.problemId && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onJumpToProblem(resumeState.problemId!)}
              >
                <ClipboardCheck size={13} aria-hidden="true" />
                <span>
                  续看真题：{stripMarkdownPlain(resumeState.problemTitle ?? '').slice(0, 14)}
                  {resumeState.problemUpdatedAt
                    ? ` · ${formatRelativeTime(resumeState.problemUpdatedAt)}`
                    : ''}
                </span>
              </button>
            )}
            {resumeState.knowledgeCardId && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onJumpToCard(resumeState.knowledgeCardId!)}
              >
                <BookOpen size={13} aria-hidden="true" />
                <span>
                  续读考点：{stripMarkdownPlain(resumeState.knowledgeCardTitle ?? '').slice(0, 14)}
                  {resumeState.knowledgeCardUpdatedAt
                    ? ` · ${formatRelativeTime(resumeState.knowledgeCardUpdatedAt)}`
                    : ''}
                </span>
              </button>
            )}
            {(resumeState.paperId || resumeState.problemId || resumeState.knowledgeCardId) && (
              <button
                type="button"
                className="btn btn--ghost btn--xs"
                onClick={onClearResume}
                title="清除最近学习记录"
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>清除</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Featured High-ROI Exam Cram Banner */}
      <section className="cram-home-banner no-print" aria-label="考前必背高回报速记宝典入口">
        <div className="cram-home-banner__copy">
          <div className="badge-row">
            <span className="badge badge--ink">
              <Flame size={12} aria-hidden="true" />
              考前 48 小时最高 ROI
            </span>
            <span className="badge badge--warning num">8 大板块 · 135 条必背干货</span>
            <span className="badge badge--success">支持遮盖默背自测 + A4 打印</span>
          </div>
          <h2 className="cram-home-banner__title">考前必背 · 公式、常数换算、二级结论与大题模板一站速记</h2>
          <p className="cram-home-banner__sub">
            <RichInline text="汇总第 11–17 章必背核心公式、物理常数/SI 单位/$hc \approx 1240\,\mathrm{eV\cdot nm}$ 速算、选填 3 秒二级结论、5 张定性对照大表、广工第 21–23 题采分模板、第 24–25 题简答满分话术与正负号避坑红黑榜。" />
          </p>
        </div>
        <div className="cram-home-banner__action">
          <a
            href="?view=cheatsheet"
            className="btn btn--primary"
            onClick={(e) => {
              e.preventDefault();
              onSwitchView('cheatsheet');
            }}
          >
            <Flame size={15} aria-hidden="true" />
            <span>进入考前必背</span>
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* 4 Balanced Module Entry Cards (h3 titles, no redundant self-link card) */}
      <section className="module-grid no-print" aria-label="四大工作区模块入口">
        <a
          href="?view=knowledge"
          className="module-card"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('knowledge');
          }}
        >
          <div className="module-card__top">
            <span className="module-card__icon">
              <BookOpen size={18} aria-hidden="true" />
            </span>
            <span className="badge num">31 卡 · 63 原文</span>
          </div>
          <h3 className="module-card__title">考点精读</h3>
          <p className="module-card__desc">PPT 考纲提炼与教材逐字原文双栏对照打卡</p>
          <span className="module-card__go">
            进入精读 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>

        <a
          href="?view=problems"
          className="module-card"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('problems');
          }}
        >
          <div className="module-card__top">
            <span className="module-card__icon">
              <ClipboardCheck size={18} aria-hidden="true" />
            </span>
            <span className="badge num">21 道精讲</span>
          </div>
          <h3 className="module-card__title">真题精讲</h3>
          <p className="module-card__desc">分步推导、8 个交互物理原理图解与考场满分答案</p>
          <span className="module-card__go">
            看真题精讲 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>

        <a
          href="?view=mockbank"
          className="module-card"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('mockbank');
          }}
        >
          <div className="module-card__top">
            <span className="module-card__icon">
              <Layers size={18} aria-hidden="true" />
            </span>
            <span className="badge num">{totalPapersCount} 卷 · {totalQuestionsCount} 题</span>
          </div>
          <h3 className="module-card__title">在线刷题</h3>
          <p className="module-card__desc">按每套试卷直选、按 2026 复习要点 100 分组卷、广工真题、外校真题、清华题库与雨课堂全收录</p>
          <span className="module-card__go">
            开始刷题 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>

        <a
          href="?view=reader"
          className="module-card"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('reader');
          }}
        >
          <div className="module-card__top">
            <span className="module-card__icon">
              <Search size={18} aria-hidden="true" />
            </span>
            <span className="badge num">4,033 单元</span>
          </div>
          <h3 className="module-card__title">全文检索</h3>
          <p className="module-card__desc">秒搜教材整理版 Word、813 页 PPT 与真题/清华题库</p>
          <span className="module-card__go">
            打开检索 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>
      </section>

      {/* Official 2026 Fall Final Review Outline & Mock Exams Panel */}
      <section className="official-outline-card no-print" aria-label="2026秋大物A2官方期末复习要点与模拟卷">
        <div className="official-outline-card__head">
          <div className="official-outline-card__title-wrap">
            <div className="badge-row">
              <span className="badge badge--ink">2026-12-24 肖万能老师雨课堂公告</span>
              <span className="badge badge--accent num">期末官方复习提纲</span>
              <span className="badge badge--success num">答疑 2026.1.12 15:00–21:00 · 实验四号楼 604 室</span>
            </div>
            <h2 className="official-outline-card__title">2026 秋《大学物理 A(2)》期末考试官方复习要点与两套模拟卷</h2>
            <p className="official-outline-card__quote">
              “各位同学，复习的关键是确保掌握‘复习要点’中提到的所有知识点，复习效果可大致参考两套模拟练习的题量和难度，祝大家取得理想的成绩！”
            </p>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--xs"
            aria-expanded={showOfficialOutline}
            onClick={() => setShowOfficialOutline((v) => !v)}
          >
            <span>{showOfficialOutline ? '收起五章提纲' : '展开五章提纲'}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              style={{
                transform: showOfficialOutline ? 'rotate(180deg)' : 'none',
                transition: 'transform 160ms var(--ease-out)',
              }}
            />
          </button>
        </div>

        <div className="official-outline-card__metrics" aria-label="官方考试题型与分值分布">
          <div className="outline-metric">
            <span className="outline-metric__label">题型分值（满分 100）</span>
            <strong className="outline-metric__val num">选择 10×3 ＋ 填空 10×3 ＋ 计算 3×10 ＋ 简答 2×5</strong>
          </div>
          <div className="outline-metric">
            <span className="outline-metric__label">静电场（含导体介质）</span>
            <strong className="outline-metric__val num">25 分（3×5＋10）</strong>
          </div>
          <div className="outline-metric">
            <span className="outline-metric__label">稳恒电流的磁场</span>
            <strong className="outline-metric__val num">19 分（3×3＋10）</strong>
          </div>
          <div className="outline-metric">
            <span className="outline-metric__label">电磁感应与电磁场</span>
            <strong className="outline-metric__val num">19 分（3×3＋10）</strong>
          </div>
          <div className="outline-metric outline-metric--highlight">
            <span className="outline-metric__label">近现代物理（相对论/量子/激光固体）</span>
            <strong className="outline-metric__val num">37 分（3×9＋5＋5）</strong>
          </div>
        </div>

        <div className="official-outline-card__actions">
          <button type="button" className="btn btn--primary btn--sm" onClick={onJumpToComposeExam}>
            <Target size={14} aria-hidden="true" />
            <span>按 2026 复习要点一键组卷（100 分）</span>
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => onJumpToPaper(29)}>
            <Play size={14} aria-hidden="true" />
            <span>在线刷 2026 官方模拟 A 卷（25 题）</span>
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => onJumpToPaper(30)}>
            <Play size={14} aria-hidden="true" />
            <span>在线刷 2026 官方模拟 B 卷（25 题）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() =>
              onOpenPdf({
                kind: 'pdf',
                pdfUrl: 'materials/notes/gdut-2026-fall-a2-review-outline.pdf',
                title: '2026 秋大学物理 A(2) 期末考试复习要点',
                subtitle: '肖万能老师官方原件 PDF · 共 1 页',
                pageNum: 1,
                totalPages: 1,
                docKey: 'rc26-outline',
              })
            }
          >
            <FileText size={14} aria-hidden="true" />
            <span>预览复习要点原件 PDF</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() =>
              onOpenPdf({
                kind: 'pdf',
                pdfUrl: 'materials/exams/gdut-2026-fall-a2-mock-a.pdf',
                title: '广工 2026 秋《大学物理 A(2)》官方模拟题 A 卷',
                subtitle: '4 页官方原卷 PDF',
                pageNum: 1,
                totalPages: 4,
                docKey: 'rc26-mock-a',
              })
            }
          >
            <FileText size={14} aria-hidden="true" />
            <span>模拟 A 卷原件</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() =>
              onOpenPdf({
                kind: 'pdf',
                pdfUrl: 'materials/exams/gdut-2026-fall-a2-mock-b.pdf',
                title: '广工 2026 秋《大学物理 A(2)》官方模拟题 B 卷',
                subtitle: '4 页官方原卷 PDF',
                pageNum: 1,
                totalPages: 4,
                docKey: 'rc26-mock-b',
              })
            }
          >
            <FileText size={14} aria-hidden="true" />
            <span>模拟 B 卷原件</span>
          </button>
          <a
            className="btn btn--secondary btn--sm"
            href={`${baseUrl}materials/exams/gdut-2026-fall-a2-review-pack.zip`}
            download="2026秋大学物理A2复习大纲.zip"
          >
            <Download size={14} aria-hidden="true" />
            <span>下载完整原压缩包 (.zip)</span>
          </a>
        </div>

        {showOfficialOutline && (
          <div className="official-outline-grid">
            {[
              {
                title: '一、真空中的静电场、静电场中的导体和电介质',
                weight: '25 分 · 3×5+10',
                chapterId: 'ch11',
                points:
                  '库仑定律；电场、电势的概念；高斯定理应用；电势的求解；电场能；静电平衡求解电荷分布和电场；电位移矢量概念及有电介质存在的高斯定理。',
                exercises:
                  '第 11 章重点习题：思考题 11-4、5、6、8、10、11；习题 11-4~20、26、28、33。第 12 章重点习题：例题 12-1、2、3；思考题 12-1~5、9、10；习题 12-1~7、10~17、19、20。课件及作业中的相关练习题。',
              },
              {
                title: '二、稳恒电流的磁场',
                weight: '19 分 · 3×3+10',
                chapterId: 'ch13',
                points:
                  '磁感应强度的求解及磁通量的计算；安培环路定理的理解；洛伦兹力及安培力的求解；霍尔效应；磁矩、磁力矩定义及求解。',
                exercises:
                  '重点习题：例题 13-1、4、5、8、10；思考题 13-7、8；习题 13-2~13、18~25、28、31。课件及作业中的相关练习题。',
              },
              {
                title: '三、电磁感应及麦克斯韦电磁场理论',
                weight: '19 分 · 3×3+10',
                chapterId: 'ch14',
                points:
                  '法拉第电磁感应定律；动生电动势；感生电场及感生电动势；自感、互感系数及互感电动势；自感磁能。',
                exercises:
                  '重点习题：例题 14-1、3、7、9、13、14；思考题 14-1~4、6、7、9、11、12；习题 14-1~3、6、7、9~13、17~21、23、25、26、27、32。课件及作业中的相关练习题。',
              },
              {
                title: '四、狭义相对论',
                weight: '近现代物理 37 分',
                chapterId: 'ch15',
                points:
                  '牛顿时空观；狭义相对性原理及狭义时空观；长度收缩和时间膨胀；相对论质量、相对论动能。',
                exercises:
                  '重点习题：例题 15-1、2、3、4；思考题 15-1、2；习题 15-1~15、21、22、23。课件及作业中的相关练习题。',
              },
              {
                title: '五、量子力学、激光原理及固体的能带结构',
                weight: '近现代物理 37 分',
                chapterId: 'ch16',
                points:
                  '光电效应及其产生机制；康普顿效应；德布罗意波长；玻尔氢原子理论及氢原子光谱；海森堡不确定关系；波函数及其性质；位置、动量、角动量算符及坐标动量的对易关系；四个量子数；费米子、玻色子分类；激光的特性；半导体能带特点。',
                exercises:
                  '重点习题：图 16-11；例题 16-1~7；思考题 16-4、8、9、18、20、21；习题 16-2~28、39、40、41、45、49；思考题 17-3；习题 17-1、2、5~9。课件及作业中的相关练习题。',
              },
            ].map((mod) => (
              <article key={mod.title} className="official-outline-item">
                <div className="official-outline-item__top">
                  <h3 className="official-outline-item__title">{mod.title}</h3>
                  <div className="official-outline-item__bar">
                    <span className="badge badge--accent num">{mod.weight}</span>
                    <button
                      type="button"
                      className="btn btn--ghost btn--xs"
                      onClick={() => onJumpToChapterQuiz(mod.chapterId)}
                    >
                      刷本章题
                    </button>
                  </div>
                </div>
                <p className="official-outline-item__points">
                  <strong>必考知识点：</strong>
                  {mod.points}
                </p>
                <p className="official-outline-item__ex">{mod.exercises}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* All Papers Direct Selector on Classic Workbench Homepage */}
      <section className="fw-section no-print" aria-label="全部试卷套卷直选">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">全部套卷直选（{totalPapersCount} 套 · {totalQuestionsCount} 题）</h2>
            <p className="fw-section__sub">
              直接按分类或关键词选择任意一套试卷进入刷题，或按 2026 秋复习要点生成一套 100 分模拟卷。
            </p>
          </div>
          <div className="btn-group">
            <button type="button" className="btn btn--primary btn--sm" onClick={onJumpToComposeExam}>
              <Target size={14} aria-hidden="true" />
              <span>按复习要点组 100 分卷</span>
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => onSwitchView('mockbank')}
            >
              <Layers size={14} aria-hidden="true" />
              <span>进入完整刷题库</span>
            </button>
          </div>
        </div>

        {mockLoading && !mockDataset ? (
          <SkeletonCards count={4} label="正在加载全部试卷目录…" />
        ) : mockDataset ? (
          <div className="paper-shelf paper-shelf--home">
            <div className="paper-shelf__head">
              <div className="paper-shelf__cats" role="tablist" aria-label="按来源筛选试卷">
                <button
                  type="button"
                  role="tab"
                  aria-selected={homePaperCat === 'all'}
                  className={homePaperCat === 'all' ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                  onClick={() => setHomePaperCat('all')}
                >
                  <span>全部套卷</span>
                  <span className="chip__count num">{mockDataset.papers.length}</span>
                </button>
                {homePaperGroupsAll.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={homePaperCat === g.id}
                    className={homePaperCat === g.id ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                    onClick={() => setHomePaperCat(g.id)}
                  >
                    <span>{g.shortLabel}</span>
                    <span className="chip__count num">{g.items.length}</span>
                  </button>
                ))}
              </div>

              <div className="search-field paper-shelf__search">
                <Search size={14} className="search-field__icon" aria-hidden="true" />
                <input
                  type="search"
                  className="search-field__input"
                  placeholder="搜索套卷名、题型或编号…"
                  value={homePaperQuery}
                  onChange={(e) => setHomePaperQuery(e.target.value)}
                />
                {homePaperQuery && (
                  <button
                    type="button"
                    className="icon-btn icon-btn--xs"
                    aria-label="清空套卷搜索词"
                    onClick={() => setHomePaperQuery('')}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {homeVisiblePapers.length === 0 ? (
              <div className="paper-shelf__empty">没有找到匹配的试卷，可清空筛选词或切换分类。</div>
            ) : (
              <div className="paper-shelf__grid paper-shelf__grid--home" role="list" aria-label="全部套卷列表">
                {homeVisiblePapers.map((p) => {
                  const prog = homePaperProgress.get(p.id) ?? { done: 0, total: p.questionCount };
                  const round = mockPractice.paperRounds[p.id] ?? 1;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="listitem"
                      className="paper-shelf__card"
                      onClick={() => onJumpToPaper(p.id)}
                    >
                      <div className="paper-shelf__card-top">
                        <span className="paper-shelf__card-id num">套卷 #{p.id}</span>
                        <span className="num">
                          已做 {prog.done}/{prog.total}
                        </span>
                      </div>
                      <div className="paper-shelf__card-title">{p.title}</div>
                      <div className="paper-shelf__card-meta num">
                        <span>{p.typeSummary}</span>
                        <span>第 {round} 轮</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Quick Start Shortcuts + Resource Links */}
      <section className="quick-start-panel no-print" aria-label="快速开始">
        <div className="quick-start-panel__head">
          <h2 className="section-label">快速开始</h2>
          <span className="section-hint">一键进入 2026 秋官方模拟 A/B 卷与 2024–2025 广工 A2 期末真题 A/B 卷</span>
        </div>

        <div className="shortcut-grid">
          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(29)}>
            <div className="shortcut-card__top">
              <span className="badge badge--ink">2026 官方模拟 A卷</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2026 秋官方模拟题 A 卷（附评分标准）</strong>
            <span className="shortcut-card__meta num">25 题 · 9 幅原卷高清图 · 偏心球壳 / 互感全解</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(30)}>
            <div className="shortcut-card__top">
              <span className="badge badge--ink">2026 官方模拟 B卷</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2026 秋官方模拟题 B 卷（附评分标准）</strong>
            <span className="shortcut-card__meta num">25 题 · 9 幅原卷高清图 · 辐条轮 / 旋转环全解</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(1)}>
            <div className="shortcut-card__top">
              <span className="badge badge--accent">广工真题 A卷</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2024–2025 秋《大学物理 A2》A 卷</strong>
            <span className="shortcut-card__meta num">25 题 · 10 单选 + 10 填空 + 3 计算 + 2 简答</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(2)}>
            <div className="shortcut-card__top">
              <span className="badge badge--accent">广工真题 B卷</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2024–2025 秋《大学物理 A2》B 卷</strong>
            <span className="shortcut-card__meta num">25 题 · 同心球壳 / 圆弧磁场 / 互感全解</span>
          </button>
        </div>

        <div className="quick-resources-row" aria-label="常用原件直达">
          <a
            className="btn btn--secondary btn--sm"
            href={`${baseUrl}materials/textbook/Univ_Physics_Ch13_17_LaTeX.docx`}
            download="大学物理学下_第13至17章整理版.docx"
          >
            <Download size={14} aria-hidden="true" />
            <span>教材 Ch13–17 LaTeX 整理版 Word</span>
          </a>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onOpenPptRef('RC_07_Ch13_14_Magnetic_Induction_Summary_20261102.pdf', 1)}
          >
            <Presentation size={14} aria-hidden="true" />
            <span>雨课堂 · 磁场与电磁感应小结 (33页)</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() =>
              onOpenPdf({
                kind: 'pdf',
                pdfUrl: 'materials/exams/gdut-2024-2025-a2-ab.pdf',
                title: '广工 2024–2025 秋《大学物理 A2》期末真题 A/B 卷',
                subtitle: '8 页原卷高清扫描 PDF',
                pageNum: 1,
                totalPages: 8,
                docKey: 'exam-gdut-2024-a2',
              })
            }
          >
            <FileText size={14} aria-hidden="true" />
            <span>2024–2025 A2 真题原卷 PDF</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() =>
              onOpenPdf({
                kind: 'pdf',
                pdfUrl: 'materials/notes/univ-physics-all-formulas.pdf',
                title: '大学物理全书核心公式总汇总',
                subtitle: '12 页高频公式速查 PDF',
                pageNum: 1,
                totalPages: 12,
                docKey: 'formulas',
              })
            }
          >
            <FileText size={14} aria-hidden="true" />
            <span>大物全书公式汇总 PDF</span>
          </button>
        </div>
      </section>

      {/* Section 1: 8 Pure Vector SVG Mind Maps */}
      <section id="mindmap-section" className="fw-section no-print" aria-label="全书与分章矢量思维导图">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">全书与分章矢量思维导图</h2>
            <p className="fw-section__sub">
              8 张纯矢量 SVG（总纲 + 第 11–17 章），滚轮缩放至 800% 依然锐利，支持拖拽平移、双击定点放大与全屏查看。
            </p>
          </div>
          <span className="badge badge--accent num">8 张纯矢量 SVG</span>
        </div>

        <ScrollStrip role="tablist" ariaLabel="切换思维导图" className="fw-strip">
          {MIND_MAPS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              className={activeMapId === m.id ? 'chip chip--active' : 'chip'}
              aria-selected={activeMapId === m.id}
              onClick={() => setActiveMapId(m.id)}
            >
              {m.label}
            </button>
          ))}
        </ScrollStrip>

        <InteractiveMindMapStage
          src={`${baseUrl}mindmaps/${activeMap.file}`}
          alt={activeMap.caption}
          downloadName={activeMap.file}
          title={activeMap.label}
          subtitle={activeMap.caption}
        />

        <div className="mindmap-caption">
          <span>
            <RichInline text={activeMap.caption} />
          </span>
          {activeMap.chapterId !== 'all' && (
            <div className="btn-group">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onJumpToChapterCards(activeMap.chapterId)}
              >
                <BookOpen size={14} aria-hidden="true" />
                <span>本章精读</span>
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onJumpToChapterProblems(activeMap.chapterId)}
              >
                <ClipboardCheck size={14} aria-hidden="true" />
                <span>本章真题</span>
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onJumpToChapterQuiz(activeMap.chapterId)}
              >
                <Layers size={14} aria-hidden="true" />
                <span>本章刷题</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Chapter Mastery Map (各章掌握热力图) */}
      <section className="fw-section no-print" aria-label="各章掌握度分布">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">各章掌握热力图</h2>
            <p className="fw-section__sub">
              {hasAnyMasteryData
                ? '已按薄弱程度从低到高排序，优先攻克排在最前的章节。'
                : '尚未记录复习进度，推荐先从第 11 章考点卡起步，或直接刷一套期末真题卷摸底。'}
            </p>
          </div>
          {!hasAnyMasteryData && (
            <div className="btn-group">
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onJumpToChapterCards('ch11')}
              >
                <span>从第 11 章考点卡开始</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onJumpToPaper(1)}
              >
                <span>先刷期末真题摸底</span>
              </button>
            </div>
          )}
        </div>

        <div className="mastery-map">
          {chapterMasteryRows.map((row, idx) => {
            const tone = !row.started
              ? 'mastery-row__pct--idle'
              : row.overallPct >= 80
                ? 'mastery-row__pct--ok'
                : row.overallPct >= 40
                  ? 'mastery-row__pct--mid'
                  : 'mastery-row__pct--low';
            const isPriorityWeak = hasAnyMasteryData && idx === 0 && row.overallPct < 80;
            return (
              <div key={row.ch.id} className="mastery-row">
                <div className="mastery-row__name">
                  <div className="mastery-row__title-line">
                    <strong>
                      第{row.ch.num}章 {row.ch.title}
                    </strong>
                    {isPriorityWeak && <span className="badge badge--warning">优先补强</span>}
                  </div>
                  <span className="mastery-row__stats num">
                    考点 {row.anchorsDone}/{row.anchorsTotal}
                    {row.probsTotal > 0 ? ` · 真题 ${row.probsDone}/${row.probsTotal}` : ''}
                    {row.hasDirectQuiz && row.quizPct !== null ? ` · 刷题 ${row.quizPct}%` : ''}
                  </span>
                </div>
                <div className="mastery-row__bar-wrap">
                  <div className="mini-progress mini-progress--md">
                    <span
                      className={`mini-progress__fill ${tone}`}
                      style={{ width: row.started ? `${Math.max(4, row.overallPct)}%` : '0%' }}
                    />
                  </div>
                  <span className={`mastery-row__pct num ${tone}`}>
                    {row.started ? `${row.overallPct}%` : '未开始'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  onClick={() => {
                    if (!row.started) onJumpToChapterCards(row.ch.id);
                    else if (row.weakestKind === 'cards') onJumpToChapterCards(row.ch.id);
                    else if (row.weakestKind === 'problems') onJumpToChapterProblems(row.ch.id);
                    else onJumpToChapterQuiz(row.ch.id);
                  }}
                >
                  <span>{row.started ? row.weakestLabel : '开始本章'}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Chapter Blueprint Cards (2-column grid, build-time pre-rendered KaTeX, printable A4) */}
      <section className="fw-section print-section" aria-label="分章知识框架蓝图">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">分章考点蓝图与高频公式</h2>
            <p className="fw-section__sub">
              每章汇总核心考点、必背公式与真题避坑，一键联动精读、真题、刷题、课件与教材。
            </p>
          </div>
        </div>

        <div className="blueprint-grid">
          {RENDERED_CHAPTER_BLUEPRINTS.map((bp) => {
            const ch = chapters.find((c) => c.id === bp.chapterId);
            const st = chapterStats[bp.chapterId] ?? { cards: 0, problems: 0 };
            return (
              <article key={bp.chapterId} className="blueprint-card">
                <header className="blueprint-card__head">
                  <div className="blueprint-card__title-group">
                    <span className="blueprint-card__eyebrow">{bp.layerTag}</span>
                    <h3 className="blueprint-card__title">
                      第 {ch?.num} 章 {ch?.title}
                    </h3>
                  </div>
                  <span className="badge num">
                    {st.cards} 卡 · {st.problems} 精讲
                  </span>
                </header>

                <ul className="blueprint-list">
                  {bp.sectionsHtml.map((html, idx) => (
                    <li key={idx} dangerouslySetInnerHTML={{ __html: html }} />
                  ))}
                </ul>

                <div className="blueprint-formulas">
                  <div className="blueprint-formulas__label">高频公式与速算结论</div>
                  {bp.formulasHtml.map((html, idx) => (
                    <div
                      key={idx}
                      className="blueprint-formula-line"
                      dangerouslySetInnerHTML={{ __html: html }}
                    />
                  ))}
                </div>

                <div className="callout callout--warning">
                  <AlertTriangle size={15} className="callout__icon" aria-hidden="true" />
                  <div className="callout__body">
                    <strong>真题避坑：</strong>
                    <span dangerouslySetInnerHTML={{ __html: bp.examTrapsHtml }} />
                  </div>
                </div>

                <footer className="blueprint-actions">
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => onJumpToChapterCards(bp.chapterId)}
                  >
                    <BookOpen size={13} aria-hidden="true" />
                    <span>考纲精读</span>
                  </button>
                  {st.problems > 0 && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--xs"
                      onClick={() => onJumpToChapterProblems(bp.chapterId)}
                    >
                      <ClipboardCheck size={13} aria-hidden="true" />
                      <span>真题精讲</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs btn--ghost-accent"
                    onClick={() => onJumpToChapterQuiz(bp.chapterId)}
                  >
                    <Layers size={13} aria-hidden="true" />
                    <span>章节刷题</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => onOpenPptRef(bp.pptFile, 1)}
                  >
                    <Presentation size={13} aria-hidden="true" />
                    <span>看课件</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => onJumpToReaderDoc(bp.textbookDoc, false)}
                  >
                    <Search size={13} aria-hidden="true" />
                    <span>查教材</span>
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Reference Cheat-Sheet Tables (printable A4) */}
      <section className="fw-section print-section" aria-label="电磁对称定律与近代物理公式速查表">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">电磁对称定律与近代物理公式速查表</h2>
            <p className="fw-section__sub">考前 3 分钟速览：静电场 vs 稳恒磁场对称定律对照，以及相对论、量子与激光能带高频公式。</p>
          </div>
          <button
            type="button"
            className="btn btn--secondary btn--sm no-print"
            onClick={() => window.print()}
          >
            <Printer size={14} aria-hidden="true" />
            <span>打印 A4 速查纸</span>
          </button>
        </div>

        <div className="table-card">
          <div className="table-card__head">
            <h3>静电场 vs 稳恒磁场 vs 时变电磁场核心定律对照</h3>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>定律 / 物理维度</th>
                  <th>静电场（Ch11–Ch12）</th>
                  <th>稳恒磁场（Ch13）</th>
                  <th>介质 / 电磁统一</th>
                  <th>考场高频避坑</th>
                </tr>
              </thead>
              <tbody>
                {FIELD_SYMMETRY_ROWS.map((r) => (
                  <tr key={r.law}>
                    <td>
                      <strong>
                        <RichInline text={r.law} />
                      </strong>
                    </td>
                    <td>
                      <RichInline text={r.electro} />
                    </td>
                    <td>
                      <RichInline text={r.magneto} />
                    </td>
                    <td>
                      <RichInline text={r.media} />
                    </td>
                    <td>
                      <RichInline text={r.trap} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="table-card" style={{ marginTop: 'var(--space-5)' }}>
          <div className="table-card__head">
            <h3>近代物理（狭义相对论 · 量子物理 · 激光与能带）高频公式速查</h3>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>核心专题</th>
                  <th>必背公式</th>
                  <th>物理条件</th>
                  <th>真题高频</th>
                  <th>速算 / 易错提示</th>
                </tr>
              </thead>
              <tbody>
                {MODERN_PHYS_ROWS.map((r) => (
                  <tr key={r.topic}>
                    <td>
                      <strong>
                        <RichInline text={r.topic} />
                      </strong>
                    </td>
                    <td>
                      <RichInline text={r.formula} />
                    </td>
                    <td>
                      <RichInline text={r.cond} />
                    </td>
                    <td>
                      <span className="badge badge--accent">{r.freq}</span>
                    </td>
                    <td>
                      <RichInline text={r.note} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4: Full Course Materials Center */}
      <section className="fw-section no-print" aria-label="全套课程资料档案库">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">资料中心</h2>
            <p className="fw-section__sub">
              全部 36 份教学与雨课堂补录 PPT（813 页）、教材整理版 Word、广工真题试卷、清华大物题库与错题公式笔记均支持站内预览与原件下载。
            </p>
          </div>
          {manifest && (
            <span className="badge badge--accent num">
              {manifest.totalFiles} 份 · {manifest.totalSizeMB} MB
            </span>
          )}
        </div>

        {manifestLoading && <SkeletonCards count={6} label="正在读取资料清单…" />}
        {manifestError && (
          <div className="callout callout--error">
            <AlertTriangle size={16} className="callout__icon" aria-hidden="true" />
            <div className="callout__body">
              <p>资料清单加载失败：{manifestError}</p>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                style={{ marginTop: '8px' }}
                onClick={onRetryManifest}
              >
                重试加载
              </button>
            </div>
          </div>
        )}

        {manifest && (
          <>
            <div className="materials-toolbar">
              <ScrollStrip role="group" ariaLabel="按资料类型筛选" className="materials-toolbar__chips">
                <button
                  type="button"
                  className={matCategory === 'all' ? 'chip chip--active' : 'chip'}
                  aria-pressed={matCategory === 'all'}
                  onClick={() => setMatCategory('all')}
                >
                  全部 <span className="chip__count num">{manifest.totalFiles}</span>
                </button>
                {categories.map(([cat, cnt]) => (
                  <button
                    key={cat}
                    type="button"
                    className={matCategory === cat ? 'chip chip--active' : 'chip'}
                    aria-pressed={matCategory === cat}
                    onClick={() => setMatCategory(cat)}
                  >
                    {cat} <span className="chip__count num">{cnt}</span>
                  </button>
                ))}
              </ScrollStrip>

              <div className="search-field materials-toolbar__search">
                <Search size={15} className="search-field__icon" aria-hidden="true" />
                <input
                  type="search"
                  className="search-field__input"
                  placeholder="筛选文件名或关键词…"
                  value={matQuery}
                  onChange={(e) => setMatQuery(e.target.value)}
                />
                {matQuery && (
                  <button
                    type="button"
                    className="icon-btn icon-btn--xs"
                    aria-label="清空资料筛选词"
                    onClick={() => setMatQuery('')}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {filteredFiles.length === 0 ? (
              <EmptyState
                icon={<FileText size={24} />}
                title="没有找到匹配的资料"
                description="试试切换资料分类或更换文件名关键词。"
                action={
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => {
                      setMatCategory('all');
                      setMatQuery('');
                    }}
                  >
                    重置筛选
                  </button>
                }
              />
            ) : (
              <div className="materials-grid">
                {filteredFiles.map((f) => {
                  const isImg = f.ext === 'png' || f.ext === 'jpg';
                  const isPpt = f.ext === 'ppt' || f.ext === 'pptx';
                  const isDocx = f.ext === 'docx';
                  const isPdf = f.ext === 'pdf';
                  const isEncrypted = /密码|加密/.test(`${f.title} ${f.note}`);
                  const ftClass = isPdf
                    ? 'ft-badge--pdf'
                    : isPpt
                      ? 'ft-badge--ppt'
                      : isDocx
                        ? 'ft-badge--docx'
                        : 'ft-badge--img';
                  const docKeyMap: Record<string, string> = {
                    'exam-final': 'exam-final',
                    'exam-paper1': 'exam-paper1',
                    'exam-q40': 'exam-q40',
                    'classic-ex': 'classic-ex',
                    'note-keypoints': 'key-points',
                    'note-fund': 'fund-sum',
                    'note-labmanual': 'lab-manual',
                    'note-mistakes': 'mistakes-log',
                  };
                  return (
                    <article key={f.id} className="material-card">
                      <div className="material-card__top">
                        <div className="material-card__badges">
                          <span className={`ft-badge ${ftClass}`}>{f.ext.toUpperCase()}</span>
                          <span className="badge">{f.category}</span>
                          {isEncrypted && (
                            <span className="badge badge--warning">
                              <Lock size={11} aria-hidden="true" />
                              需课程密码
                            </span>
                          )}
                        </div>
                        <span className="material-card__size num">{f.sizeLabel}</span>
                      </div>

                      <h3 className="material-card__title" title={f.title}>
                        {f.title}
                      </h3>
                      <p className="material-card__file" title={f.fileName}>
                        {f.fileName}
                      </p>
                      <p className="material-card__note" title={f.note}>
                        {f.note}
                      </p>

                      <div className="material-card__actions">
                        {isPpt && f.previewPdfUrl && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => {
                              const cleanName = f.urlPath.split('/').pop() ?? '';
                              onOpenPptRef(cleanName, 1);
                            }}
                          >
                            <Presentation size={14} aria-hidden="true" />
                            <span>在线预览（{f.pages}页）</span>
                          </button>
                        )}
                        {isPdf && f.previewPdfUrl && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() =>
                              onOpenPdf({
                                kind: 'pdf',
                                pdfUrl: f.previewPdfUrl!,
                                title: f.title,
                                subtitle: f.fileName,
                                pageNum: 1,
                                totalPages: f.pages,
                                downloadUrl: f.urlPath,
                                downloadName: f.fileName,
                                docKey: docKeyMap[f.id],
                              })
                            }
                          >
                            <FileText size={14} aria-hidden="true" />
                            <span>站内翻页（{f.pages}页）</span>
                          </button>
                        )}
                        {isDocx && f.indexed && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => onJumpToReaderDoc(f.fileName, false)}
                          >
                            <Search size={14} aria-hidden="true" />
                            <span>全文检索</span>
                          </button>
                        )}
                        {isImg && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() =>
                              setPreviewImgUrl({ url: `${baseUrl}${f.urlPath}`, title: f.title })
                            }
                          >
                            <ImageIcon size={14} aria-hidden="true" />
                            <span>查看大图</span>
                          </button>
                        )}

                        <a
                          className="btn btn--secondary btn--sm"
                          href={`${baseUrl}${f.urlPath}`}
                          download={f.fileName}
                        >
                          <Download size={14} aria-hidden="true" />
                          <span>下载原件</span>
                        </a>
                        {inWeChat && (
                          <span className="wechat-dl-tip">微信内无法下载，请点右上角 ··· 在浏览器打开</span>
                        )}

                        {(isPdf || isImg) && (
                          <a
                            className="icon-btn icon-btn--sm"
                            href={`${baseUrl}${f.urlPath}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`在新窗口打开 ${f.title}`}
                            title="新窗口打开"
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* Lightbox Modal for Exam 592 original scans */}
      {previewImgUrl && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={previewImgUrl.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewImgUrl(null);
          }}
        >
          <div className="viewer-modal viewer-modal--img">
            <header className="viewer-modal__head">
              <strong className="viewer-modal__title">{previewImgUrl.title}</strong>
              <div className="btn-group">
                <a className="btn btn--secondary btn--sm" href={previewImgUrl.url} download>
                  <Download size={14} aria-hidden="true" />
                  <span>下载原图</span>
                </a>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => {
                    setPreviewImgUrl(null);
                    onJumpToPaper(2);
                  }}
                >
                  <span>去刷 A卷真题</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="关闭大图预览"
                  onClick={() => setPreviewImgUrl(null)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </header>
            <div className="viewer-modal__canvas">
              <img src={previewImgUrl.url} alt={previewImgUrl.title} className="viewer-modal__img" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
