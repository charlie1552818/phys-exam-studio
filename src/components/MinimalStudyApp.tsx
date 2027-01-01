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
  X,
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
import { composePhysStandardExam } from '../utils/physExamComposer';
import { groupPapersForUi } from '../utils/paperGrouping';
import {
  captureQuestionToClipboard,
  type CaptureAnswerTone,
} from '../utils/questionScreenshot';
import { AppearanceMenu } from './AppearanceMenu';
import { PwaInstallAction } from './PwaInstallAction';
import { DiagramRenderer } from './InteractiveDiagrams';
import {
  QuestionPhysicsVisualizer,
  resolveLabKindFromSpec,
  specToInitialParams,
} from './QuestionPhysicsVisualizer';
import { PhysLabStudio } from './physLab/PhysLabStudio';
import { RichExamContent, RichInline } from './RichExamContent';
import { ToastNotice } from './UiPrimitives';

const MINIMAL_PROGRESS_KEY = 'phys-exam-studio-minimal-progress-v1';

interface MinimalProgressCache {
  scope: string;
  curIndex: number;
  composeSeed: number;
  viewMode: 'study' | 'formulas';
  formulaCh: Exclude<CramChapterId, 'all'>;
  scopeIndexMap: Record<string, number>;
  revealedMap: Record<string, boolean>;
  updatedAt: number;
}

function loadMinimalProgressCache(): Partial<MinimalProgressCache> {
  try {
    const raw = window.localStorage.getItem(MINIMAL_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Partial<MinimalProgressCache>) : {};
  } catch {
    return {};
  }
}

function saveMinimalProgressCache(snapshot: MinimalProgressCache): void {
  try {
    window.localStorage.setItem(MINIMAL_PROGRESS_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage errors
  }
}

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

function shortPaperTitle(title: string): string {
  return title
    .replace(/^广工\s*/, '')
    .replace(/《大学物理\s*A\(2\)》\s*/g, '')
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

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
  onUpdateSelfNote,
  onMarkSubjectiveDone,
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
  onUpdateSelfNote: (dedupeKey: string, note: string) => void;
  onMarkSubjectiveDone: (dedupeKey: string) => void;
  themeState: EffectiveThemeResult;
  onSelectTheme: (theme: ThemeMode) => void;
  onResetThemeAuto: () => void;
  onOpenPdf?: (target: PdfOpenTarget) => void;
  initialTab?: 'formulas' | 'practice';
}) {
  const [cachedInit] = useState<Partial<MinimalProgressCache>>(() => loadMinimalProgressCache());
  const [viewMode, setViewMode] = useState<'study' | 'formulas'>(() =>
    cachedInit.viewMode === 'formulas' ? 'formulas' : 'study',
  );
  const [formulaCh, setFormulaCh] = useState<Exclude<CramChapterId, 'all'>>(() =>
    cachedInit.formulaCh && CHAPTER_LIST.some((c) => c.id === cachedInit.formulaCh)
      ? cachedInit.formulaCh
      : 'ch11',
  );

  // Restore last active paper/chapter/composed exam & question index from local cache
  const [scope, setScope] = useState<string>(() =>
    typeof cachedInit.scope === 'string' && cachedInit.scope.length > 0
      ? cachedInit.scope
      : 'paper:29',
  );
  const [composeSeed, setComposeSeed] = useState<number>(() =>
    typeof cachedInit.composeSeed === 'number' && Number.isFinite(cachedInit.composeSeed)
      ? cachedInit.composeSeed
      : Math.floor(Date.now() % 899999) + 100000,
  );
  const [curIndex, setCurIndex] = useState<number>(() =>
    typeof cachedInit.curIndex === 'number' && cachedInit.curIndex >= 0 ? cachedInit.curIndex : 0,
  );
  const [scopeIndexMap, setScopeIndexMap] = useState<Record<string, number>>(() =>
    cachedInit.scopeIndexMap && typeof cachedInit.scopeIndexMap === 'object'
      ? cachedInit.scopeIndexMap
      : {},
  );
  // Per-question manual solution reveal (unanswered questions stay hidden so the user can solve first)
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>(() =>
    cachedInit.revealedMap && typeof cachedInit.revealedMap === 'object'
      ? cachedInit.revealedMap
      : {},
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const resumeNotifiedRef = useRef(false);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  // Persist current deck, exact question index, composed exam seed & revealed states on every change
  useEffect(() => {
    const nextMap = { ...scopeIndexMap, [scope]: curIndex };
    saveMinimalProgressCache({
      scope,
      curIndex,
      composeSeed,
      viewMode,
      formulaCh,
      scopeIndexMap: nextMap,
      revealedMap,
      updatedAt: Date.now(),
    });
  }, [scope, curIndex, composeSeed, viewMode, formulaCh, scopeIndexMap, revealedMap]);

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

  const paperGroups = useMemo(
    () => groupPapersForUi(dataset?.papers ?? []),
    [dataset],
  );

  const composedSyllabusPaper = useMemo(() => {
    if (!dataset || scope !== 'compose:syllabus') return null;
    return composePhysStandardExam(dataset.questions, {
      preset: 'syllabus',
      seed: composeSeed,
      practiceState,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, scope, composeSeed]);

  const activeQuestions = useMemo<MockQuestion[]>(() => {
    if (!dataset) return [];
    if (scope === 'compose:syllabus' && composedSyllabusPaper) {
      return composedSyllabusPaper.questions;
    }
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
  }, [dataset, scope, composedSyllabusPaper]);

  const safeIndex = Math.min(Math.max(0, curIndex), Math.max(0, activeQuestions.length - 1));
  const currentQ = activeQuestions[safeIndex] ?? null;

  const currentSpec = useMemo(
    () => (currentQ ? analyzeQuestionVisual(currentQ) : null),
    [currentQ],
  );

  const scopeLabel = useMemo(() => {
    if (!dataset) return '加载题库';
    if (scope === 'compose:syllabus') return '2026 复习要点组卷 100分';
    if (scope.startsWith('paper:')) {
      const pid = Number(scope.slice(6));
      const p = dataset.papers.find((x) => x.id === pid);
      if (p) return shortPaperTitle(p.title);
    }
    if (scope.startsWith('chapter:')) {
      const cid = scope.slice(8);
      if (cid === 'all') return '全部题目';
      const ch = chapters.find((c) => c.id === cid);
      if (ch) return `第 ${ch.num} 章 ${ch.title}`;
    }
    return '全部题目';
  }, [dataset, scope, chapters]);

  const currentSel = currentQ ? practiceState.selectedOptions[currentQ.dedupeKey] ?? [] : [];
  const currentSubmitted = currentQ ? Boolean(practiceState.submittedKeys[currentQ.dedupeKey]) : false;
  const currentNote = currentQ ? practiceState.selfNotes[currentQ.dedupeKey] ?? '' : '';
  const isMulti = currentQ
    ? currentQ.type === '多选题' || (currentQ.answerKeys?.length ?? 0) > 1
    : false;
  const isSubjective = currentQ ? currentQ.options.length === 0 : false;

  // Solution stays hidden until the user submits an answer or explicitly clicks "查看解答"
  const showSolutionNow = currentQ
    ? Boolean(revealedMap[currentQ.dedupeKey] || (!isSubjective && currentSubmitted))
    : false;

  const isCurrentCorrect = Boolean(
    currentQ &&
      !isSubjective &&
      currentSubmitted &&
      currentQ.answerKeys?.length &&
      isExactMatch(currentSel, currentQ.answerKeys),
  );

  // Keyboard shortcuts in study mode: Left/Right to switch questions, A-E / 1-5 to pick options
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
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1));
        return;
      }
      if (!currentQ || currentQ.options.length === 0 || currentSubmitted) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const keyUpper = e.key.toUpperCase();
      let idx = -1;
      if (keyUpper >= 'A' && keyUpper <= 'E') idx = keyUpper.charCodeAt(0) - 65;
      else if (e.key >= '1' && e.key <= '5') idx = Number(e.key) - 1;
      if (idx >= 0 && idx < currentQ.options.length) {
        e.preventDefault();
        onRecordOptionSelect(
          currentQ.dedupeKey,
          currentQ.options[idx].key,
          isMulti,
          true,
          currentQ.answerKeys,
          1,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewMode, activeQuestions.length, currentQ, currentSubmitted, isMulti, onRecordOptionSelect]);

  useEffect(() => {
    if (resumeNotifiedRef.current || !dataset || activeQuestions.length === 0) return;
    if ((cachedInit.curIndex ?? 0) > 0 || (cachedInit.scope && cachedInit.scope !== 'paper:29')) {
      resumeNotifiedRef.current = true;
      showToast(`已从缓存续接上次进度：${scopeLabel} 第 ${safeIndex + 1} 题`);
    } else {
      resumeNotifiedRef.current = true;
    }
  }, [dataset, activeQuestions.length, cachedInit.curIndex, cachedInit.scope, scopeLabel, safeIndex]);

  const handleChangeScope = (nextScope: string) => {
    setScopeIndexMap((prev) => ({ ...prev, [scope]: curIndex }));
    setScope(nextScope);
    setCurIndex(scopeIndexMap[nextScope] ?? 0);
  };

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
      const draft = (practiceState.selfNotes[currentQ.dedupeKey] ?? '').trim();
      let answerSummary = '我的作答：未作答';
      let answerTone: CaptureAnswerTone = 'neutral';
      if (currentQ.options.length > 0) {
        if (sel.length > 0) {
          answerSummary = `我的作答：${sel.join('、')}`;
          answerTone = 'selected';
        }
      } else if (draft) {
        answerSummary = '我的作答：已填写作答内容';
        answerTone = 'selected';
      }
      const res = await captureQuestionToClipboard({
        sourceEl: cardRef.current,
        answerSummary,
        answerTone,
        footerRightText: `${scopeLabel}  第 ${currentQ.num} 题  不含解析`,
        filename: `${currentQ.id}.png`,
      });
      showToast(
        res.status === 'copied'
          ? '已复制题目、选项与我的作答截图到剪贴板'
          : '已下载题目与我的作答 PNG 截图',
      );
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

  const compactOptions = Boolean(
    currentQ &&
      currentQ.options.length >= 2 &&
      currentQ.options.length <= 4 &&
      currentQ.options.every((o) => plainOptionLen(o.text) <= 36),
  );

  return (
    <div className="min-shell">
      {/* Ultra-thin 44px single-line top bar */}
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
                        <optgroup label="按 2026 复习要点组卷">
                          <option value="compose:syllabus">
                            2026 复习要点 100 分标准组卷：静电场 25 分、稳恒磁场 19 分、电磁感应 19 分、近现代物理 37 分，共 25 题
                          </option>
                        </optgroup>
                        {paperGroups.map((group) => (
                          <optgroup key={group.id} label={group.label}>
                            {group.items.map((p) => (
                              <option key={p.id} value={`paper:${p.id}`}>
                                #{p.id} {p.title} {p.questionCount}题
                              </option>
                            ))}
                          </optgroup>
                        ))}
                        <optgroup label="按章节复习">
                          <option value="chapter:all">全库全部 {dataset.questions.length} 题</option>
                          {chapters.map((ch) => (
                            <option key={ch.id} value={`chapter:${ch.id}`}>
                              第 {ch.num} 章 {ch.title}
                            </option>
                          ))}
                        </optgroup>
                      </select>

                      {scope === 'compose:syllabus' && (
                        <button
                          type="button"
                          className="min-inline-toggle"
                          style={{ marginBottom: 8, width: '100%', justifyContent: 'center' }}
                          onClick={() => {
                            setComposeSeed(Math.floor(Date.now() % 899999) + 100000);
                            setCurIndex(0);
                          }}
                        >
                          <RotateCcw size={13} aria-hidden="true" />
                          <span>按复习要点重新组一套</span>
                        </button>
                      )}

                      <div className="min-picker__grid" role="navigation" aria-label="题号列表">
                        {activeQuestions.map((q, idx) => {
                          const sel = practiceState.selectedOptions[q.dedupeKey] ?? [];
                          const sub = Boolean(practiceState.submittedKeys[q.dedupeKey]);
                          const doneSubj = Boolean(
                            q.options.length === 0 &&
                              (practiceState.doneKeys[q.dedupeKey] ||
                                (practiceState.selfNotes[q.dedupeKey] ?? '').trim().length > 0),
                          );
                          let cls = 'min-picker__cell num';
                          if (idx === safeIndex) cls += ' min-picker__cell--cur';
                          else if (sub && q.answerKeys?.length) {
                            cls += isExactMatch(sel, q.answerKeys)
                              ? ' min-picker__cell--ok'
                              : ' min-picker__cell--bad';
                          } else if (doneSubj) {
                            cls += ' min-picker__cell--ok';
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
              {viewMode === 'study' ? '全部公式' : '返回做题'}
            </button>

            {viewMode === 'study' && (
              <button
                type="button"
                className="min-ghost-btn"
                disabled={!currentQ || capturing}
                aria-label="截图复制当前题目、选项与我的作答"
                title="把当前题目、选项与我的作答截图复制到剪贴板，不含解析"
                onClick={() => void handleCaptureCurrent()}
              >
                {capturing ? (
                  <Loader2 size={14} className="spin" aria-hidden="true" />
                ) : (
                  <Camera size={14} aria-hidden="true" />
                )}
                <span>截图</span>
              </button>
            )}

            <PwaInstallAction variant="minimal" />

            <AppearanceMenu
              themeState={themeState}
              onSelectTheme={onSelectTheme}
              onResetAuto={onResetThemeAuto}
              compact
            />
          </div>
        </div>
        {viewMode === 'study' && activeQuestions.length > 0 && (
          <div className="min-bar__progress" aria-hidden="true">
            <span
              className="min-bar__progress-fill"
              style={{ width: `${((safeIndex + 1) / activeQuestions.length) * 100}%` }}
            />
          </div>
        )}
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

                {(() => {
                  const extraText = `${currentQ.stemMarkdown} ${(currentQ.options ?? []).map((o) => o.text).join(' ')} ${currentQ.answerMarkdown ?? ''}`;
                  const resolvedKind = resolveLabKindFromSpec(currentSpec, extraText);
                  const initParams = specToInitialParams(currentSpec, resolvedKind, extraText);
                  return (
                    <PhysLabStudio
                      kind={resolvedKind}
                      initialParams={initParams}
                    />
                  );
                })()}

                <QuestionPhysicsVisualizer
                  question={currentQ}
                  variant="focus"
                  defaultOpen
                  showDerivationFlow
                />
              </section>

              {/* PART 2 (RIGHT): QUESTION CONTENT + INTERACTIVE ANSWERING + SOLUTION AFTER SUBMIT */}
              <section className="min-pane min-pane--question" aria-label="题目作答与详细解答">
                <div className="min-pane__head">
                  <div className="min-pane__head-left">
                    <span className="min-pane__label">题目与详解</span>
                    <span className="min-pane__name num">第 {currentQ.num} 题</span>
                    <span className="min-pane__type">{currentQ.type}</span>
                  </div>
                  <div className="min-pane__head-right">
                    {(currentSubmitted || (isSubjective && currentNote.trim().length > 0)) && (
                      <button
                        type="button"
                        className="min-inline-toggle"
                        onClick={() => {
                          if (isSubjective) {
                            onUpdateSelfNote(currentQ.dedupeKey, '');
                          } else {
                            onResetQuestionRound(currentQ.dedupeKey);
                          }
                          setRevealedMap((prev) => ({ ...prev, [currentQ.dedupeKey]: false }));
                        }}
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                        <span>重做</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="min-inline-toggle"
                      aria-expanded={showSolutionNow}
                      onClick={() =>
                        setRevealedMap((prev) => ({
                          ...prev,
                          [currentQ.dedupeKey]: !showSolutionNow,
                        }))
                      }
                    >
                      {showSolutionNow ? (
                        <>
                          <EyeOff size={13} aria-hidden="true" />
                          <span>收起解答</span>
                        </>
                      ) : (
                        <>
                          <Eye size={13} aria-hidden="true" />
                          <span>查看解答</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Capturable zone: Stem + Original Diagram + Options / Written Answer (NO solution, NO unpicked answer key leak) */}
                <div className="min-q-capture" ref={cardRef}>
                  <div className="min-stem">
                    <RichExamContent markdown={currentQ.stemMarkdown} />
                  </div>

                  {!currentSpec && <DiagramRenderer type={currentQ.diagramType} />}

                  {/* Objective MCQ options: clean before answering, highlight user pick & grading after submit */}
                  {currentQ.options.length > 0 && (
                    <div
                      className={compactOptions ? 'min-opts min-opts--grid' : 'min-opts'}
                      role="group"
                      aria-label="题目选项"
                    >
                      {currentQ.options.map((opt) => {
                        const picked = currentSel.includes(opt.key);
                        const isAns = Boolean(currentQ.answerKeys?.includes(opt.key));
                        let cls = 'min-opt';
                        if (currentSubmitted) {
                          if (picked && isAns) cls += ' min-opt--correct';
                          else if (picked && !isAns) cls += ' min-opt--wrong';
                          else if (!picked && isAns) cls += ' min-opt--reveal-key';
                        } else if (picked) {
                          cls += ' min-opt--picked';
                        }
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            className={cls}
                            data-user-picked={picked ? 'true' : undefined}
                            aria-pressed={picked}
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
                            {picked && (
                              <span className="min-opt__mine capture-only-inline">我的选择</span>
                            )}
                            {currentSubmitted && isAns && (
                              <Check
                                size={15}
                                className="min-opt__mark"
                                data-capture-ignore="true"
                                aria-hidden="true"
                              />
                            )}
                            {currentSubmitted && picked && !isAns && (
                              <X
                                size={15}
                                className="min-opt__mark-bad"
                                data-capture-ignore="true"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Subjective / Fill-in / Calculation answer input (automatically converted to full-height read-only block in screenshots) */}
                  {isSubjective && (
                    <div className="min-draft-wrap">
                      <label className="min-draft-label" data-capture-ignore="true" htmlFor={`min-draft-${currentQ.id}`}>
                        我的作答
                      </label>
                      <textarea
                        id={`min-draft-${currentQ.id}`}
                        className="min-draft"
                        rows={4}
                        placeholder="写下你的解题公式、推导步骤或最终结果，截图时会连同题目完整保存"
                        value={currentNote}
                        onChange={(e) => onUpdateSelfNote(currentQ.dedupeKey, e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {/* Action bar right beneath answering area */}
                <div className="min-answer-bar" data-capture-ignore="true">
                  {isMulti && !currentSubmitted && (
                    <button
                      type="button"
                      className="min-submit-btn"
                      disabled={currentSel.length === 0}
                      onClick={() =>
                        onSubmitMultiOption(currentQ.dedupeKey, currentQ.answerKeys, 1)
                      }
                    >
                      提交答案
                    </button>
                  )}

                  {isSubjective && !showSolutionNow && (
                    <div className="min-subj-actions">
                      <button
                        type="button"
                        className="min-submit-btn"
                        onClick={() => {
                          onMarkSubjectiveDone(currentQ.dedupeKey);
                          setRevealedMap((prev) => ({ ...prev, [currentQ.dedupeKey]: true }));
                        }}
                      >
                        {currentNote.trim().length > 0 ? '提交作答并核对解答' : '查看解答'}
                      </button>
                      {currentNote.trim().length > 0 && (
                        <span className="min-answer-hint">已保存草稿，点右上角截图可连同作答一并复制</span>
                      )}
                    </div>
                  )}

                  {!isSubjective && currentSubmitted && (
                    <span className={isCurrentCorrect ? 'min-grade min-grade--ok' : 'min-grade min-grade--bad'}>
                      {isCurrentCorrect
                        ? `回答正确，你选了 ${currentSel.join('')}`
                        : `你选了 ${currentSel.join('')}，参考答案为 ${currentQ.answerKeys?.join('') ?? ''}`}
                    </span>
                  )}

                  {!isSubjective && !currentSubmitted && !showSolutionNow && !isMulti && (
                    <span className="min-answer-hint">直接点击选项作答，作答后自动展开详解</span>
                  )}
                </div>

                {/* Detailed Solution: revealed after answering or clicking "查看解答" */}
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
                      <span>去做同类题</span>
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
                  {(() => {
                    const fSpec = getFormulaVisualSpec(f.id, f.chapterId);
                    const fText = `${f.name} ${f.condition}`;
                    const fKind = resolveLabKindFromSpec(fSpec, fText);
                    const fInit = specToInitialParams(fSpec, fKind, fText);
                    return (
                      <PhysLabStudio
                        kind={fKind}
                        initialParams={fInit}
                        compact
                        bypassPredictionGate
                        collapsible
                        defaultExpanded={false}
                      />
                    );
                  })()}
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
