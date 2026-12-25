import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileText,
  Grid2x2,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  Chapter,
  ContextDrawerTarget,
  MockExamDataset,
  MockPracticeState,
  MockQuestion,
} from '../types';
import { CRAM_CONSTANTS, CRAM_FORMULAS, type CramChapterId } from '../data/examCramDataCore';
import type { EffectiveThemeResult, ThemeMode } from '../utils/themeSchedule';
import {
  captureQuestionToClipboard,
  type CaptureAnswerTone,
} from '../utils/questionScreenshot';
import { AppearanceMenu } from './AppearanceMenu';
import { DiagramRenderer } from './InteractiveDiagrams';
import { QuestionPhysicsVisualizer } from './QuestionPhysicsVisualizer';
import { RichExamContent, RichInline } from './RichExamContent';
import { ToastNotice } from './UiPrimitives';

type MinimalTab = 'formulas' | 'practice';
type PdfOpenTarget = Extract<ContextDrawerTarget, { kind: 'pdf' }>;

const CHAPTER_TABS: Array<{ id: CramChapterId; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'ch11', label: '11 静电场' },
  { id: 'ch12', label: '12 导体介质' },
  { id: 'ch13', label: '13 稳恒磁场' },
  { id: 'ch14', label: '14 电磁感应' },
  { id: 'ch15', label: '15 相对论' },
  { id: 'ch16', label: '16 量子物理' },
  { id: 'ch17', label: '17 激光能带' },
];

const CHAPTER_NAME: Record<string, string> = {
  ch11: '第 11 章 静电场',
  ch12: '第 12 章 导体与电介质',
  ch13: '第 13 章 稳恒磁场',
  ch14: '第 14 章 电磁感应与电磁波',
  ch15: '第 15 章 狭义相对论',
  ch16: '第 16 章 量子物理基础',
  ch17: '第 17 章 激光与固体能带',
};

function cleanDisplayText(s: string): string {
  return s.replace(/→/g, '，');
}

function isExactMatch(selected: string[], answerKeys?: string[]): boolean {
  if (!answerKeys || answerKeys.length === 0 || selected.length === 0) return false;
  return [...selected].sort().join('') === [...answerKeys].sort().join('');
}

export function MinimalStudyApp({
  chapters,
  dataset,
  loading,
  error,
  onRetryLoad,
  practiceState,
  onRecordOptionSelect,
  onSubmitMultiOption,
  onResetQuestionRound,
  themeState,
  onSelectTheme,
  onResetThemeAuto,
  onOpenPdf,
  initialTab = 'formulas',
}: {
  chapters: Chapter[];
  dataset: MockExamDataset | null;
  loading: boolean;
  error: string | null;
  onRetryLoad: () => void;
  practiceState: MockPracticeState;
  onRecordOptionSelect: (
    dedupeKey: string,
    optionKey: string,
    isMulti: boolean,
    instantGrade: boolean,
    answerKeys: string[] | undefined,
    round: number,
    forceFreshRedo?: boolean,
  ) => void;
  onSubmitMultiOption: (
    dedupeKey: string,
    answerKeys: string[] | undefined,
    round: number,
    forceFreshRedo?: boolean,
  ) => void;
  onResetQuestionRound: (dedupeKey: string) => void;
  themeState: EffectiveThemeResult;
  onSelectTheme: (theme: ThemeMode) => void;
  onResetThemeAuto: () => void;
  onOpenPdf: (target: PdfOpenTarget) => void;
  initialTab?: MinimalTab;
}) {
  const [tab, setTab] = useState<MinimalTab>(initialTab);
  const [formulaCh, setFormulaCh] = useState<CramChapterId>('all');
  const [formulaQuery, setFormulaQuery] = useState('');
  const [openVisualIds, setOpenVisualIds] = useState<Record<string, boolean>>({});
  const [showConstants, setShowConstants] = useState(false);
  const [showOutline, setShowOutline] = useState(false);

  // Part 2: Practice state
  // Scope can be "paper:29" or "chapter:ch11"
  const [scope, setScope] = useState<string>('paper:29');
  const [curIndex, setCurIndex] = useState(0);
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);
  const baseUrl = import.meta.env.BASE_URL;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  // Filtered formulas for Part 1
  const filteredFormulas = useMemo(() => {
    const q = formulaQuery.trim().toLowerCase();
    return CRAM_FORMULAS.filter((f) => {
      if (formulaCh !== 'all' && f.chapterId !== formulaCh) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.condition.toLowerCase().includes(q) ||
        f.memoryTip.toLowerCase().includes(q) ||
        f.formula.toLowerCase().includes(q)
      );
    });
  }, [formulaCh, formulaQuery]);

  // Grouped papers for clean <select>
  const groupedPapers = useMemo(() => {
    const papers = dataset?.papers ?? [];
    const official = papers
      .filter((p) => p.id === 29 || p.id === 30 || p.id <= 3)
      .sort((a, b) => {
        const rank = (id: number) => (id === 29 ? 0 : id === 30 ? 1 : id + 10);
        return rank(a.id) - rank(b.id);
      });
    const synthesis = papers.filter((p) => p.id >= 25 && p.id <= 28);
    const rain = papers.filter((p) => p.title.includes('雨课堂'));
    const examples = papers.filter((p) => p.title.includes('例题'));
    const textbook = papers.filter(
      (p) =>
        !official.includes(p) &&
        !synthesis.includes(p) &&
        !rain.includes(p) &&
        !examples.includes(p),
    );
    return { official, synthesis, rain, examples, textbook };
  }, [dataset]);

  // Active question deck for Part 2
  const activeQuestions = useMemo<MockQuestion[]>(() => {
    if (!dataset) return [];
    if (scope.startsWith('paper:')) {
      const pid = Number(scope.slice(6));
      const paper = dataset.papers.find((p) => p.id === pid);
      if (paper) {
        const byId = new Map(dataset.questions.map((q) => [q.id, q]));
        return paper.questionIds
          .map((id) => byId.get(id))
          .filter((x): x is MockQuestion => Boolean(x));
      }
    }
    if (scope.startsWith('chapter:')) {
      const cid = scope.slice(8);
      if (cid === 'all') return dataset.questions;
      return dataset.questions.filter((q) => q.chapterId === cid);
    }
    return dataset.questions;
  }, [dataset, scope]);

  const safeIndex = Math.min(Math.max(0, curIndex), Math.max(0, activeQuestions.length - 1));
  const currentQ = activeQuestions[safeIndex] ?? null;

  useEffect(() => {
    setCurIndex(0);
    setSheetOpen(false);
  }, [scope]);

  // Keyboard navigation in Part 2
  useEffect(() => {
    if (tab !== 'practice' || activeQuestions.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, activeQuestions.length]);

  const handleJumpFormulaToPractice = (chId: string) => {
    setScope(`chapter:${chId}`);
    setTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpPaper = (pid: number) => {
    setScope(`paper:${pid}`);
    setTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCaptureCurrent = async () => {
    if (!currentQ || !cardRef.current || capturing) return;
    setCapturing(true);
    try {
      const sel = practiceState.selectedOptions[currentQ.dedupeKey] ?? [];
      const submitted = Boolean(practiceState.submittedKeys[currentQ.dedupeKey]);
      let answerSummary = '未作答';
      let answerTone: CaptureAnswerTone = 'neutral';
      if (currentQ.options.length > 0 && sel.length > 0) {
        answerSummary = sel.join('、');
        if (submitted && currentQ.answerKeys?.length) {
          answerTone = isExactMatch(sel, currentQ.answerKeys) ? 'correct' : 'wrong';
        }
      }
      const res = await captureQuestionToClipboard({
        sourceEl: cardRef.current,
        answerSummary,
        answerTone,
        footerRightText: `${currentQ.sourceLabel ?? `套卷 ${currentQ.paperId}`}  第 ${currentQ.num} 题  ${currentQ.type}`,
        filename: `${currentQ.id}.png`,
      });
      showToast(res.status === 'copied' ? '题目与作答截图已复制到剪贴板' : '已下载题目与作答 PNG');
    } catch {
      showToast('截图生成失败，请重试');
    } finally {
      setCapturing(false);
    }
  };

  const currentSel = currentQ ? practiceState.selectedOptions[currentQ.dedupeKey] ?? [] : [];
  const currentSubmitted = currentQ ? Boolean(practiceState.submittedKeys[currentQ.dedupeKey]) : false;
  const currentRevealed = currentQ
    ? Boolean(revealedMap[currentQ.dedupeKey] || (currentSubmitted && currentQ.options.length > 0))
    : false;
  const isMulti = currentQ ? currentQ.type === '多选题' || (currentQ.answerKeys?.length ?? 0) > 1 : false;

  return (
    <div className="min-shell">
      {/* Quiet, single-row header: Brand + ONLY TWO tabs + Appearance switcher */}
      <header className="min-header">
        <div className="min-header__inner">
          <div className="min-brand">
            <img src={`${baseUrl}favicon.svg?v=3`} alt="" width="24" height="24" className="min-brand__mark" />
            <span className="min-brand__name">大学物理 A(2)</span>
          </div>

          <nav className="min-tabs" role="tablist" aria-label="核心学习分区">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'formulas'}
              className={tab === 'formulas' ? 'min-tab min-tab--active' : 'min-tab'}
              onClick={() => setTab('formulas')}
            >
              公式与应用场景
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'practice'}
              className={tab === 'practice' ? 'min-tab min-tab--active' : 'min-tab'}
              onClick={() => setTab('practice')}
            >
              题目与详解
            </button>
          </nav>

          <AppearanceMenu
            themeState={themeState}
            onSelectTheme={onSelectTheme}
            onResetAuto={onResetThemeAuto}
            compact
          />
        </div>
      </header>

      <main className="min-main">
        {/* ================= PART 1: FORMULAS & APPLICATION SCENARIOS ================= */}
        {tab === 'formulas' && (
          <section className="min-section" aria-label="做题公式与应用场景">
            <header className="min-page-head">
              <h1 className="min-page-head__title">做题公式与应用场景</h1>
              <p className="min-page-head__lead">
                按章节整理第 11 至 17 章高频主方程与应用场景，可直接展开交互物理图解或跳转练习对应章节题目。
              </p>
            </header>

            <div className="min-toolbar">
              <div className="min-chapter-strip" role="group" aria-label="按章节筛选公式">
                {CHAPTER_TABS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className={formulaCh === ch.id ? 'min-pill min-pill--active' : 'min-pill'}
                    aria-pressed={formulaCh === ch.id}
                    onClick={() => setFormulaCh(ch.id)}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
              <div className="min-search">
                <Search size={15} aria-hidden="true" className="min-search__icon" />
                <input
                  type="search"
                  className="min-search__input"
                  placeholder="搜索公式、物理量或题型场景"
                  value={formulaQuery}
                  onChange={(e) => setFormulaQuery(e.target.value)}
                />
                {formulaQuery && (
                  <button
                    type="button"
                    className="min-search__clear"
                    aria-label="清空搜索"
                    onClick={() => setFormulaQuery('')}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="min-formula-list">
              {filteredFormulas.map((f) => {
                const visOpen = Boolean(openVisualIds[f.id]);
                return (
                  <article key={f.id} className="min-formula-row">
                    <div className="min-formula-row__top">
                      <h2 className="min-formula-row__name">{f.name}</h2>
                      <span className="min-formula-row__ch">{CHAPTER_NAME[f.chapterId] ?? f.chapterId}</span>
                    </div>

                    <div className="min-formula-row__math">
                      <RichInline text={f.formula} />
                    </div>

                    <dl className="min-formula-row__meta">
                      <div className="min-formula-row__pair">
                        <dt>应用场景</dt>
                        <dd>
                          <RichInline text={cleanDisplayText(f.condition)} />
                        </dd>
                      </div>
                      <div className="min-formula-row__pair">
                        <dt>解题要点</dt>
                        <dd>
                          <RichInline text={cleanDisplayText(f.memoryTip)} />
                        </dd>
                      </div>
                    </dl>

                    <div className="min-formula-row__actions">
                      <button
                        type="button"
                        className="min-text-btn"
                        aria-expanded={visOpen}
                        onClick={() =>
                          setOpenVisualIds((prev) => ({ ...prev, [f.id]: !prev[f.id] }))
                        }
                      >
                        <SlidersHorizontal size={14} aria-hidden="true" />
                        <span>{visOpen ? '收起交互图解' : '展开交互图解'}</span>
                      </button>
                      <button
                        type="button"
                        className="min-text-btn min-text-btn--accent"
                        onClick={() => handleJumpFormulaToPractice(f.chapterId)}
                      >
                        <span>去练本章题目</span>
                        <ChevronRight size={14} aria-hidden="true" />
                      </button>
                    </div>

                    {visOpen && (
                      <div className="min-formula-row__vis">
                        <QuestionPhysicsVisualizer
                          formulaId={f.id}
                          chapterId={f.chapterId}
                          defaultOpen
                          showDerivationFlow
                        />
                      </div>
                    )}
                  </article>
                );
              })}

              {filteredFormulas.length === 0 && (
                <div className="min-empty">
                  <p>没有匹配的公式条目，请更换关键词或切换至全部章节。</p>
                </div>
              )}
            </div>

            {/* Quiet collapsible reference drawers at the bottom of Part 1 */}
            <div className="min-quiet-drawers">
              <div className="min-drawer-item">
                <button
                  type="button"
                  className="min-drawer-trigger"
                  aria-expanded={showConstants}
                  onClick={() => setShowConstants((v) => !v)}
                >
                  <span>常用物理常数与单位换算</span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={showConstants ? 'min-chev min-chev--open' : 'min-chev'}
                  />
                </button>
                {showConstants && (
                  <div className="min-drawer-body">
                    <div className="min-const-table-wrap">
                      <table className="min-const-table">
                        <thead>
                          <tr>
                            <th>符号</th>
                            <th>名称</th>
                            <th>数值与单位</th>
                            <th>速算要点</th>
                          </tr>
                        </thead>
                        <tbody>
                          {CRAM_CONSTANTS.map((c) => (
                            <tr key={c.id}>
                              <td><RichInline text={c.symbol} /></td>
                              <td>{c.name}</td>
                              <td><RichInline text={c.value} /></td>
                              <td><RichInline text={c.shortcut} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              <div className="min-drawer-item">
                <button
                  type="button"
                  className="min-drawer-trigger"
                  aria-expanded={showOutline}
                  onClick={() => setShowOutline((v) => !v)}
                >
                  <span>2026 秋官方期末复习要点、分值占比与原件下载</span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={showOutline ? 'min-chev min-chev--open' : 'min-chev'}
                  />
                </button>
                {showOutline && (
                  <div className="min-drawer-body">
                    <p className="min-outline-line">
                      <strong>分值占比：</strong>静电场 25 分，稳恒磁场 19 分，电磁感应 19 分，近现代物理 37 分，满分 100 分。
                    </p>
                    <p className="min-outline-line">
                      <strong>考前答疑：</strong>2026 年 1 月 12 日 15:00 至 21:00，实验四号楼 604 室。
                    </p>
                    <div className="min-outline-actions">
                      <button type="button" className="min-btn min-btn--primary" onClick={() => handleJumpPaper(29)}>
                        刷 2026 官方模拟 A 卷
                      </button>
                      <button type="button" className="min-btn" onClick={() => handleJumpPaper(30)}>
                        刷 2026 官方模拟 B 卷
                      </button>
                      <button
                        type="button"
                        className="min-btn"
                        onClick={() =>
                          onOpenPdf({
                            kind: 'pdf',
                            pdfUrl: 'materials/notes/gdut-2026-fall-a2-review-outline.pdf',
                            title: '2026 秋大学物理 A(2) 期末考试复习要点',
                            subtitle: '肖万能老师官方原件 PDF',
                            pageNum: 1,
                            totalPages: 1,
                            docKey: 'rc26-outline',
                          })
                        }
                      >
                        <FileText size={14} aria-hidden="true" />
                        <span>预览复习要点 PDF</span>
                      </button>
                      <a
                        className="min-btn"
                        href={`${baseUrl}materials/exams/gdut-2026-fall-a2-review-pack.zip`}
                        download="2026秋大学物理A2复习大纲.zip"
                      >
                        <Download size={14} aria-hidden="true" />
                        <span>下载原压缩包</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ================= PART 2: QUESTIONS, VISUALIZATIONS & SOLUTIONS ================= */}
        {tab === 'practice' && (
          <section className="min-section" aria-label="题目、可视化与详解">
            {loading && (
              <div className="min-empty">
                <p>正在加载全量题库，请稍候。</p>
              </div>
            )}

            {error && !loading && (
              <div className="min-empty">
                <p>题库加载失败：{error}</p>
                <button type="button" className="min-btn min-btn--primary" onClick={onRetryLoad}>
                  重新加载
                </button>
              </div>
            )}

            {dataset && !loading && (
              <>
                {/* Quiet single-row control bar */}
                <div className="min-practice-bar">
                  <label className="min-select-wrap">
                    <span className="sr-only">选择套卷或章节</span>
                    <select
                      className="min-select"
                      value={scope}
                      onChange={(e) => setScope(e.target.value)}
                    >
                      <optgroup label="2026 官方模拟与历年真题">
                        {groupedPapers.official.map((p) => (
                          <option key={p.id} value={`paper:${p.id}`}>
                            套卷 {p.id} · {p.title}（{p.questionCount}题）
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="按章节刷全库">
                        <option value="chapter:all">全书全部题目（{dataset.questions.length}题）</option>
                        {chapters.map((ch) => (
                          <option key={ch.id} value={`chapter:${ch.id}`}>
                            第 {ch.num} 章 {ch.title}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="死角补全与跨章交叉卷">
                        {groupedPapers.synthesis.map((p) => (
                          <option key={p.id} value={`paper:${p.id}`}>
                            套卷 {p.id} · {p.title}（{p.questionCount}题）
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="雨课堂作业与随堂测验">
                        {groupedPapers.rain.map((p) => (
                          <option key={p.id} value={`paper:${p.id}`}>
                            套卷 {p.id} · {p.title}（{p.questionCount}题）
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="课件例题与教材课后习题">
                        {[...groupedPapers.examples, ...groupedPapers.textbook].map((p) => (
                          <option key={p.id} value={`paper:${p.id}`}>
                            套卷 {p.id} · {p.title}（{p.questionCount}题）
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </label>

                  <div className="min-practice-bar__right">
                    <span className="min-counter num">
                      {activeQuestions.length > 0 ? `${safeIndex + 1} / ${activeQuestions.length}` : '0 / 0'}
                    </span>
                    <button
                      type="button"
                      className="min-icon-btn"
                      aria-expanded={sheetOpen}
                      aria-label="展开或收起题号列表"
                      onClick={() => setSheetOpen((v) => !v)}
                    >
                      <Grid2x2 size={15} aria-hidden="true" />
                      <span>题号</span>
                    </button>
                    <button
                      type="button"
                      className="min-icon-btn"
                      disabled={!currentQ || capturing}
                      onClick={() => void handleCaptureCurrent()}
                      aria-label="截图复制当前题目与作答"
                    >
                      {capturing ? (
                        <Loader2 size={15} className="spin" aria-hidden="true" />
                      ) : (
                        <Camera size={15} aria-hidden="true" />
                      )}
                      <span>截图</span>
                    </button>
                  </div>
                </div>

                {/* Collapsible calm question number sheet */}
                {sheetOpen && activeQuestions.length > 0 && (
                  <div className="min-sheet" role="navigation" aria-label="题号导航">
                    {activeQuestions.map((q, idx) => {
                      const sel = practiceState.selectedOptions[q.dedupeKey] ?? [];
                      const sub = Boolean(practiceState.submittedKeys[q.dedupeKey]);
                      let cls = 'min-sheet__cell num';
                      if (idx === safeIndex) cls += ' min-sheet__cell--cur';
                      else if (sub && q.answerKeys?.length) {
                        cls += isExactMatch(sel, q.answerKeys)
                          ? ' min-sheet__cell--ok'
                          : ' min-sheet__cell--bad';
                      } else if (revealedMap[q.dedupeKey]) {
                        cls += ' min-sheet__cell--seen';
                      }
                      return (
                        <button
                          key={q.id}
                          type="button"
                          className={cls}
                          onClick={() => {
                            setCurIndex(idx);
                            setSheetOpen(false);
                          }}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                )}

                {currentQ && (
                  <article className="min-question" ref={cardRef}>
                    <header className="min-question__head">
                      <span className="min-question__num num">第 {currentQ.num} 题</span>
                      <span className="min-question__type">{currentQ.type}</span>
                      {currentQ.score && <span className="min-question__score num">{currentQ.score}</span>}
                      <span className="min-question__ch">{CHAPTER_NAME[currentQ.chapterId] ?? currentQ.chapterId}</span>
                    </header>

                    <div className="min-question__stem">
                      <RichExamContent markdown={currentQ.stemMarkdown} />
                    </div>

                    <DiagramRenderer type={currentQ.diagramType} />

                    {/* Interactive options for MCQs */}
                    {currentQ.options.length > 0 && (
                      <div className="min-options" role="group" aria-label="题目选项">
                        {currentQ.options.map((opt) => {
                          const picked = currentSel.includes(opt.key);
                          const isAns = Boolean(currentQ.answerKeys?.includes(opt.key));
                          let cls = 'min-opt';
                          if (currentSubmitted) {
                            if (isAns) cls += ' min-opt--correct';
                            else if (picked) cls += ' min-opt--wrong';
                          } else if (picked) {
                            cls += ' min-opt--picked';
                          }
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              className={cls}
                              onClick={() => {
                                if (currentSubmitted) return;
                                onRecordOptionSelect(
                                  currentQ.dedupeKey,
                                  opt.key,
                                  isMulti,
                                  true,
                                  currentQ.answerKeys,
                                  1,
                                );
                              }}
                            >
                              <span className="min-opt__key">{opt.key}</span>
                              <span className="min-opt__text">
                                <RichInline text={opt.text} />
                              </span>
                              {currentSubmitted && isAns && (
                                <Check size={16} className="min-opt__mark" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Controls for multi-choice submit, redo, and reveal solution */}
                    <div className="min-question__actions" data-capture-ignore="true">
                      {isMulti && !currentSubmitted && currentSel.length > 0 && (
                        <button
                          type="button"
                          className="min-btn min-btn--primary"
                          onClick={() =>
                            onSubmitMultiOption(currentQ.dedupeKey, currentQ.answerKeys, 1)
                          }
                        >
                          提交多选答案
                        </button>
                      )}

                      <button
                        type="button"
                        className={currentRevealed ? 'min-btn' : 'min-btn min-btn--primary'}
                        onClick={() =>
                          setRevealedMap((prev) => ({
                            ...prev,
                            [currentQ.dedupeKey]: !currentRevealed,
                          }))
                        }
                      >
                        {currentRevealed ? (
                          <>
                            <EyeOff size={15} aria-hidden="true" />
                            <span>收起详解</span>
                          </>
                        ) : (
                          <>
                            <Eye size={15} aria-hidden="true" />
                            <span>查看详解</span>
                          </>
                        )}
                      </button>

                      {currentSubmitted && (
                        <button
                          type="button"
                          className="min-btn"
                          onClick={() => {
                            onResetQuestionRound(currentQ.dedupeKey);
                            setRevealedMap((prev) => ({ ...prev, [currentQ.dedupeKey]: false }));
                          }}
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          <span>重做此题</span>
                        </button>
                      )}
                    </div>

                    {/* RICH INTERACTIVE PHYSICS VISUALIZATION FOR EVERY SINGLE QUESTION */}
                    <div className="min-question__vis" data-capture-ignore="true">
                      <QuestionPhysicsVisualizer
                        question={currentQ}
                        defaultOpen
                        showDerivationFlow={currentRevealed}
                      />
                    </div>

                    {/* Detailed step-by-step solution */}
                    {currentRevealed && (
                      <section className="min-solution" data-capture-ignore="true" aria-label="题目详解">
                        <div className="min-solution__head">
                          <h2 className="min-solution__title">详解</h2>
                          {currentQ.answerKeys && currentQ.answerKeys.length > 0 && (
                            <span className="min-solution__key">
                              参考答案 {currentQ.answerKeys.join('')}
                            </span>
                          )}
                        </div>
                        <div className="min-solution__body">
                          <RichExamContent markdown={currentQ.answerMarkdown} />
                        </div>
                      </section>
                    )}

                    {/* Calm bottom pager */}
                    <footer className="min-pager" data-capture-ignore="true">
                      <button
                        type="button"
                        className="min-btn"
                        disabled={safeIndex <= 0}
                        onClick={() => setCurIndex((i) => Math.max(0, i - 1))}
                      >
                        <ChevronLeft size={16} aria-hidden="true" />
                        <span>上一题</span>
                      </button>
                      <span className="min-pager__pos num">
                        {safeIndex + 1} / {activeQuestions.length}
                      </span>
                      <button
                        type="button"
                        className="min-btn min-btn--primary"
                        disabled={safeIndex >= activeQuestions.length - 1}
                        onClick={() =>
                          setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1))
                        }
                      >
                        <span>下一题</span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </button>
                    </footer>
                  </article>
                )}
              </>
            )}
          </section>
        )}
      </main>

      {toast && <ToastNotice message={toast} />}
    </div>
  );
}
