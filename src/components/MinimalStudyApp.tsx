import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type {
  Chapter,
  ContextDrawerTarget,
  MockExamDataset,
  MockPracticeState,
  MockQuestion,
} from '../types';
import { CRAM_FORMULAS, type CramChapterId } from '../data/examCramDataCore';
import type { EffectiveThemeResult, ThemeMode } from '../utils/themeSchedule';
import {
  analyzeQuestionVisual,
  getFormulaVisualSpec,
} from '../utils/questionVisualMatcher';
import {
  captureQuestionToClipboard,
  type CaptureAnswerTone,
} from '../utils/questionScreenshot';
import { AppearanceMenu } from './AppearanceMenu';
import { DiagramRenderer } from './InteractiveDiagrams';
import { QuestionPhysicsVisualizer } from './QuestionPhysicsVisualizer';
import { RichExamContent, RichInline } from './RichExamContent';
import { ToastNotice } from './UiPrimitives';

type PdfOpenTarget = Extract<ContextDrawerTarget, { kind: 'pdf' }>;

const CHAPTER_LIST: Array<{ id: Exclude<CramChapterId, 'all'>; num: string; label: string }> = [
  { id: 'ch11', num: '11', label: '静电场' },
  { id: 'ch12', num: '12', label: '导体与介质' },
  { id: 'ch13', num: '13', label: '稳恒磁场' },
  { id: 'ch14', num: '14', label: '电磁感应' },
  { id: 'ch15', num: '15', label: '狭义相对论' },
  { id: 'ch16', num: '16', label: '量子物理' },
  { id: 'ch17', num: '17', label: '激光与能带' },
];

function cleanDisplayText(s: string): string {
  return s.replace(/→/g, '，');
}

function isExactMatch(selected: string[], answerKeys?: string[]): boolean {
  if (!answerKeys || answerKeys.length === 0 || selected.length === 0) return false;
  return [...selected].sort().join('') === [...answerKeys].sort().join('');
}

function plainOptionLen(text: string): number {
  return text
    .replace(/\\[a-zA-Z]+/g, 'x')
    .replace(/[{}$^_\\]/g, '')
    .trim().length;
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
  onOpenPdf?: (target: PdfOpenTarget) => void;
  initialTab?: 'formulas' | 'practice';
}) {
  // Primary mode: 'study' (Two-Column Focus Spread showing Formula + Visual + Question + Solution at first glance)
  // Secondary overlay view: 'formulas' (Clean per-chapter all-formulas + live visuals sheet)
  const [viewMode, setViewMode] = useState<'study' | 'formulas'>('study');
  const [formulaCh, setFormulaCh] = useState<Exclude<CramChapterId, 'all'>>('ch11');

  // Active deck scope ("paper:29" default = 2026 Official Mock A)
  const [scope, setScope] = useState<string>('paper:29');
  const [curIndex, setCurIndex] = useState(0);
  // Solution is VISIBLE BY DEFAULT so first glance immediately delivers Formula + Visual + Question + Solution
  const [hideSolution, setHideSolution] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2400);
  };

  // Close jump popover on outside click or Escape
  useEffect(() => {
    if (!pickerOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [pickerOpen]);

  // Grouped papers for compact jump selector
  const groupedPapers = useMemo(() => {
    const papers = dataset?.papers ?? [];
    const official = papers.filter((p) => p.id === 29 || p.id === 30 || p.id <= 4);
    const comprehensive = papers.filter((p) => p.id >= 25 && p.id <= 28);
    const rain = papers.filter((p) => p.id >= 5 && p.id <= 16);
    const rest = papers.filter((p) => p.id >= 17 && p.id <= 24);
    return { official, comprehensive, rain, rest };
  }, [dataset]);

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

  const currentSpec = useMemo(
    () => (currentQ ? analyzeQuestionVisual(currentQ) : null),
    [currentQ],
  );

  // Scope label for minimal top bar
  const scopeLabel = useMemo(() => {
    if (!dataset) return '加载题库';
    if (scope.startsWith('paper:')) {
      const pid = Number(scope.slice(6));
      const p = dataset.papers.find((x) => x.id === pid);
      if (p) return p.title.replace(/^2026秋\s*/, '2026 ');
    }
    if (scope.startsWith('chapter:')) {
      const cid = scope.slice(8);
      if (cid === 'all') return '全部题目';
      const ch = chapters.find((c) => c.id === cid);
      if (ch) return `第 ${ch.num} 章 ${ch.title}`;
    }
    return '全部题目';
  }, [dataset, scope, chapters]);

  // Keyboard arrow navigation in study mode
  useEffect(() => {
    if (viewMode !== 'study' || activeQuestions.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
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
  }, [viewMode, activeQuestions.length]);

  const handleChangeScope = (nextScope: string) => {
    setScope(nextScope);
    setCurIndex(0);
  };

  // Jump from a formula in "全部公式" directly to a matching question in the two-column spread
  const handleJumpFormula = (formulaId: string, chapterId: string) => {
    if (!dataset) {
      setViewMode('study');
      return;
    }
    const targetKind = getFormulaVisualSpec(formulaId, chapterId).kind;
    const chQuestions = dataset.questions.filter((q) => q.chapterId === chapterId);
    const matchIdx = chQuestions.findIndex((q) => analyzeQuestionVisual(q).kind === targetKind);
    setScope(`chapter:${chapterId}`);
    setCurIndex(matchIdx >= 0 ? matchIdx : 0);
    setViewMode('study');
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
        footerRightText: `${scopeLabel}  第 ${currentQ.num} 题`,
        filename: `${currentQ.id}.png`,
      });
      showToast(res.status === 'copied' ? '题目与作答截图已复制到剪贴板' : '已下载题目与作答 PNG');
    } catch {
      showToast('截图生成失败，请重试');
    } finally {
      setCapturing(false);
    }
  };

  const chapterFormulas = useMemo(
    () => CRAM_FORMULAS.filter((f) => f.chapterId === formulaCh),
    [formulaCh],
  );

  const currentSel = currentQ ? practiceState.selectedOptions[currentQ.dedupeKey] ?? [] : [];
  const currentSubmitted = currentQ ? Boolean(practiceState.submittedKeys[currentQ.dedupeKey]) : false;
  const isMulti = currentQ
    ? currentQ.type === '多选题' || (currentQ.answerKeys?.length ?? 0) > 1
    : false;
  const compactOptions = Boolean(
    currentQ &&
      currentQ.options.length >= 2 &&
      currentQ.options.length <= 4 &&
      currentQ.options.every((o) => plainOptionLen(o.text) <= 36),
  );
  const showSolutionNow = !hideSolution || currentSubmitted;

  return (
    <div className="min-shell">
      {/* Ultra-thin 44px single-line top bar: zero branding bloat, zero pill strips */}
      <header className="min-bar">
        <div className="min-bar__inner">
          <div className="min-bar__left">
            {viewMode === 'study' ? (
              <>
                <div className="min-picker" ref={pickerRef}>
                  <button
                    type="button"
                    className="min-picker__trigger"
                    aria-expanded={pickerOpen}
                    onClick={() => setPickerOpen((v) => !v)}
                  >
                    <span className="min-picker__title">{scopeLabel}</span>
                    {activeQuestions.length > 0 && (
                      <span className="min-picker__pos num">
                        {safeIndex + 1} / {activeQuestions.length}
                      </span>
                    )}
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>

                  {pickerOpen && dataset && (
                    <div className="min-picker__pop" role="dialog" aria-label="切换套卷或题号">
                      <select
                        className="min-picker__select"
                        aria-label="选择套卷或章节"
                        value={scope}
                        onChange={(e) => handleChangeScope(e.target.value)}
                      >
                        <optgroup label="2026 官方模拟与历年真题">
                          {groupedPapers.official.map((p) => (
                            <option key={p.id} value={`paper:${p.id}`}>
                              {p.title} {p.questionCount}题
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="按章节复习">
                          <option value="chapter:all">全库全部 {dataset.questions.length} 题</option>
                          {chapters.map((ch) => (
                            <option key={ch.id} value={`chapter:${ch.id}`}>
                              第 {ch.num} 章 {ch.title}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="死角补全与跨章综合卷">
                          {groupedPapers.comprehensive.map((p) => (
                            <option key={p.id} value={`paper:${p.id}`}>
                              {p.title} {p.questionCount}题
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="雨课堂作业与随堂测验">
                          {groupedPapers.rain.map((p) => (
                            <option key={p.id} value={`paper:${p.id}`}>
                              {p.title} {p.questionCount}题
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="课件例题与教材习题">
                          {groupedPapers.rest.map((p) => (
                            <option key={p.id} value={`paper:${p.id}`}>
                              {p.title} {p.questionCount}题
                            </option>
                          ))}
                        </optgroup>
                      </select>

                      <div className="min-picker__grid" role="navigation" aria-label="题号列表">
                        {activeQuestions.map((q, idx) => {
                          const sel = practiceState.selectedOptions[q.dedupeKey] ?? [];
                          const sub = Boolean(practiceState.submittedKeys[q.dedupeKey]);
                          let cls = 'min-picker__cell num';
                          if (idx === safeIndex) cls += ' min-picker__cell--cur';
                          else if (sub && q.answerKeys?.length) {
                            cls += isExactMatch(sel, q.answerKeys)
                              ? ' min-picker__cell--ok'
                              : ' min-picker__cell--bad';
                          }
                          return (
                            <button
                              key={q.id}
                              type="button"
                              className={cls}
                              onClick={() => {
                                setCurIndex(idx);
                                setPickerOpen(false);
                              }}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="min-step-nav" aria-label="上下题切换">
                  <button
                    type="button"
                    className="min-ghost-icon"
                    disabled={safeIndex <= 0}
                    aria-label="上一题"
                    title="上一题"
                    onClick={() => setCurIndex((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="min-ghost-icon"
                    disabled={safeIndex >= activeQuestions.length - 1}
                    aria-label="下一题"
                    title="下一题"
                    onClick={() => setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1))}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <div className="min-ch-bar" role="tablist" aria-label="按章节浏览公式">
                {CHAPTER_LIST.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={formulaCh === c.id}
                    className={formulaCh === c.id ? 'min-ch-link min-ch-link--on' : 'min-ch-link'}
                    onClick={() => setFormulaCh(c.id)}
                  >
                    {c.num} {c.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-bar__right">
            <button
              type="button"
              className="min-ghost-link"
              onClick={() => {
                setPickerOpen(false);
                setViewMode((v) => (v === 'study' ? 'formulas' : 'study'));
              }}
            >
              {viewMode === 'study' ? '全部公式' : '返回题目'}
            </button>

            {viewMode === 'study' && (
              <button
                type="button"
                className="min-ghost-icon"
                disabled={!currentQ || capturing}
                aria-label="截图复制当前题目与作答"
                title="截图复制当前题目与作答"
                onClick={() => void handleCaptureCurrent()}
              >
                {capturing ? (
                  <Loader2 size={15} className="spin" aria-hidden="true" />
                ) : (
                  <Camera size={15} aria-hidden="true" />
                )}
              </button>
            )}

            <AppearanceMenu
              themeState={themeState}
              onSelectTheme={onSelectTheme}
              onResetAuto={onResetThemeAuto}
              compact
            />
          </div>
        </div>
      </header>

      {/* ================= PRIMARY VIEW: TWO-COLUMN FOCUS SPREAD ================= */}
      {viewMode === 'study' && (
        <main className="min-spread-wrap">
          {loading && (
            <div className="min-empty">
              <p>正在载入题库与物理图解</p>
            </div>
          )}

          {error && !loading && (
            <div className="min-empty">
              <p>题库加载失败：{error}</p>
              <button type="button" className="min-ghost-link" onClick={onRetryLoad}>
                重新加载
              </button>
            </div>
          )}

          {!loading && !error && currentQ && currentSpec && (
            <div className="min-spread">
              {/* PART 1 (LEFT): CORE FORMULA + APPLICATION SCENARIO + LIVE VISUALIZATION */}
              <section className="min-pane min-pane--formula" aria-label="做题公式、应用场景与物理可视化">
                <div className="min-pane__head">
                  <span className="min-pane__label">公式与应用场景</span>
                  <span className="min-pane__name">{currentSpec.title}</span>
                </div>

                <div className="min-formula-hero">
                  <div className="min-formula-hero__eq">
                    <RichInline text={currentSpec.coreFormula} />
                  </div>
                  <p className="min-formula-hero__scene">{currentSpec.scenario}</p>
                </div>

                <QuestionPhysicsVisualizer
                  question={currentQ}
                  variant="focus"
                  defaultOpen
                  showDerivationFlow
                />
              </section>

              {/* PART 2 (RIGHT): QUESTION CONTENT + CLICKABLE OPTIONS + STEP-BY-STEP SOLUTION */}
              <section className="min-pane min-pane--question" aria-label="题目内容与详细解答">
                <div className="min-pane__head">
                  <div className="min-pane__head-left">
                    <span className="min-pane__label">题目与详解</span>
                    <span className="min-pane__name num">第 {currentQ.num} 题</span>
                    <span className="min-pane__type">{currentQ.type}</span>
                  </div>
                  <div className="min-pane__head-right">
                    {currentSubmitted && (
                      <button
                        type="button"
                        className="min-inline-toggle"
                        onClick={() => onResetQuestionRound(currentQ.dedupeKey)}
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                        <span>重做</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="min-inline-toggle"
                      aria-pressed={hideSolution}
                      onClick={() => setHideSolution((v) => !v)}
                    >
                      {hideSolution ? (
                        <>
                          <Eye size={13} aria-hidden="true" />
                          <span>显示解答</span>
                        </>
                      ) : (
                        <>
                          <EyeOff size={13} aria-hidden="true" />
                          <span>隐去解答</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Capturable area: stem + original diagram + options only */}
                <div className="min-q-capture" ref={cardRef}>
                  <div className="min-stem">
                    <RichExamContent markdown={currentQ.stemMarkdown} />
                  </div>

                  <DiagramRenderer type={currentQ.diagramType} />

                  {currentQ.options.length > 0 && (
                    <div
                      className={compactOptions ? 'min-opts min-opts--grid' : 'min-opts'}
                      role="group"
                      aria-label="题目选项"
                    >
                      {currentQ.options.map((opt) => {
                        const picked = currentSel.includes(opt.key);
                        const isAns = Boolean(currentQ.answerKeys?.includes(opt.key));
                        const revealAns = showSolutionNow && isAns;
                        let cls = 'min-opt';
                        if (currentSubmitted) {
                          if (isAns) cls += ' min-opt--correct';
                          else if (picked) cls += ' min-opt--wrong';
                        } else if (picked) {
                          cls += ' min-opt--picked';
                        } else if (revealAns) {
                          cls += ' min-opt--hint';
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
                            {(currentSubmitted || showSolutionNow) && isAns && (
                              <Check size={15} className="min-opt__mark" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {isMulti && !currentSubmitted && currentSel.length > 0 && (
                  <div className="min-multi-bar">
                    <button
                      type="button"
                      className="min-submit-btn"
                      onClick={() =>
                        onSubmitMultiOption(currentQ.dedupeKey, currentQ.answerKeys, 1)
                      }
                    >
                      确认多选答案
                    </button>
                  </div>
                )}

                {showSolutionNow && (
                  <div className="min-sol" aria-label="详细解答">
                    <div className="min-sol__head">
                      <span className="min-sol__title">解答</span>
                      {currentQ.answerKeys && currentQ.answerKeys.length > 0 && (
                        <span className="min-sol__ans">参考答案 {currentQ.answerKeys.join('')}</span>
                      )}
                    </div>
                    <div className="min-sol__body">
                      <RichExamContent markdown={currentQ.answerMarkdown} />
                    </div>
                  </div>
                )}

                <nav className="min-foot-nav" aria-label="切题导航">
                  <button
                    type="button"
                    className="min-foot-nav__btn"
                    disabled={safeIndex <= 0}
                    onClick={() => {
                      setCurIndex((i) => Math.max(0, i - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <ChevronLeft size={15} aria-hidden="true" />
                    <span>上一题</span>
                  </button>
                  <button
                    type="button"
                    className="min-foot-nav__btn min-foot-nav__btn--next"
                    disabled={safeIndex >= activeQuestions.length - 1}
                    onClick={() => {
                      setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <span>下一题</span>
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                </nav>
              </section>
            </div>
          )}
        </main>
      )}

      {/* ================= SECONDARY VIEW: ALL FORMULAS & LIVE VISUALS BY CHAPTER ================= */}
      {viewMode === 'formulas' && (
        <main className="min-formulas-wrap" aria-label="全章节公式与可视化总览">
          <div className="min-formulas-list">
            {chapterFormulas.map((f) => (
              <article key={f.id} className="min-f-row">
                <div className="min-f-row__info">
                  <div className="min-f-row__head">
                    <h2 className="min-f-row__title">{f.name}</h2>
                    <button
                      type="button"
                      className="min-inline-toggle"
                      onClick={() => handleJumpFormula(f.id, f.chapterId)}
                    >
                      <span>看对应题目</span>
                      <ChevronRight size={13} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="min-f-row__eq">
                    <RichInline text={f.formula} />
                  </div>
                  <p className="min-f-row__scene">
                    <RichInline text={cleanDisplayText(f.condition)} />
                  </p>
                </div>
                <div className="min-f-row__vis">
                  <QuestionPhysicsVisualizer
                    formulaId={f.id}
                    chapterId={f.chapterId}
                    variant="focus"
                    defaultOpen
                  />
                </div>
              </article>
            ))}
          </div>
        </main>
      )}

      {toast && <ToastNotice message={toast} />}
    </div>
  );
}
