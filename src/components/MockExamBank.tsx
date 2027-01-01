import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bookmark,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Eye,
  FileDown,
  FileText,
  Filter,
  Grid2x2,
  History,
  Layers,
  List,
  Loader2,
  Pause,
  Play,
  Presentation,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shuffle,
  Star,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Upload,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  Chapter,
  ContextDrawerTarget,
  CorpusRecord,
  KnowledgeCard,
  MockExamDataset,
  MockPaper,
  MockPaperSubmission,
  MockPracticeState,
  MockQuestion,
  MockQuestionType,
  Problem,
} from '../types';
import type { SrsStateMap } from '../utils/srsStore';
import { formatSrsStatus, isSrsDue } from '../utils/srsStore';
import type { ResumeState } from '../utils/resumeStore';
import { expandSearchQuery, scoreSmartText } from '../utils/smartSearch';
import { buildShuffledOptions, getSessionShuffleSalt } from '../utils/optionShuffle';
import {
  PHYS_MCQ_TOPICS,
  buildDeduplicatedPhysMcqPool,
  classifyPhysMcqTopic,
  countPhysMcqsByTopic,
  getPhysTopicMeta,
  type PhysMcqTopicId,
} from '../utils/physTopicClassifier';
import {
  PHYS_EXAM_PRESETS,
  composePhysStandardExam,
  evaluateSyllabusMatch,
  exportComposedExamMarkdown,
  getComposedScoreSteps,
  type ComposedQuestionSlot,
  type PhysExamPreset,
} from '../utils/physExamComposer';
import {
  appendReinforcementForMisses,
  buildWrongBookMarkdown,
  downloadTextFile,
  hydrateReinforceEntries,
  loadStoredReinforcementMap,
  saveStoredReinforcementMap,
  serializeReinforceEntries,
  type McqClassificationProfile,
  type ReinforceAttemptState,
  type ReinforceEntry,
} from '../utils/mcqReinforcementEngine';
import { buildAiTutorPrompt, extractSmartPhysicsKeyword } from '../utils/promptCopy';
import { groupPapersForUi, type PaperGroupId } from '../utils/paperGrouping';
import {
  captureQuestionToClipboard,
  type CaptureAnswerTone,
} from '../utils/questionScreenshot';
import {
  AnswerFolioCards,
  buildPhysCuratedMap,
  buildPhysQuestionFolioItems,
} from './AnswerFolioCards';
import { RichExamContent, RichInline } from './RichExamContent';
import { DiagramRenderer } from './InteractiveDiagrams';
import { QuestionPhysicsVisualizer } from './QuestionPhysicsVisualizer';
import {
  EmptyState,
  MobileSheet,
  PaperCombobox,
  ScrollStrip,
  SkeletonCards,
  ToastNotice,
  ToggleSwitch,
  UsageTipPopover,
} from './UiPrimitives';

type PdfOpenTarget = Extract<ContextDrawerTarget, { kind: 'pdf' }>;
type BankTab = 'paper' | 'compose' | 'topic' | 'custom' | 'srs' | 'wrong' | 'bookmark' | 'browse';
type QuizRuleMode = 'instant' | 'exam';
type SelfRating = 'mastered' | 'fuzzy' | 'missed';

interface DisplaySlot {
  uid: string;
  question: MockQuestion;
  isReinforce: boolean;
  reinforceEntry?: ReinforceEntry;
}

const SHUFFLE_OPTS_STORAGE_KEY = 'phys-exam-studio-shuffle-opts-v1';

function loadShuffleOptionsPref(): boolean {
  try {
    const raw = window.localStorage.getItem(SHUFFLE_OPTS_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

function questionHasDiagram(q: MockQuestion): boolean {
  return Boolean(q.hasDiagram || q.diagramType || /!\[[^\]]*\]\([^)]+\)/.test(q.stemMarkdown));
}

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const RATING_LABELS: Record<SelfRating, string> = {
  mastered: '已掌握',
  fuzzy: '有点模糊',
  missed: '不会（加入错题）',
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${mi}`;
}

function isExactMatch(selected: string[], answerKeys?: string[]): boolean {
  if (!answerKeys || answerKeys.length === 0 || selected.length === 0) return false;
  return [...selected].sort().join('') === [...answerKeys].sort().join('');
}

function getGradeResult(
  q: MockQuestion,
  practiceState: MockPracticeState,
): 'ungraded' | 'correct' | 'wrong' {
  if (!q.answerKeys || q.answerKeys.length === 0) return 'ungraded';
  const sel = practiceState.selectedOptions[q.dedupeKey] ?? [];
  const submitted = Boolean(practiceState.submittedKeys[q.dedupeKey]);
  if (sel.length === 0 || !submitted) return 'ungraded';
  return isExactMatch(sel, q.answerKeys) ? 'correct' : 'wrong';
}

function isCurrentlyWrong(q: MockQuestion, practiceState: MockPracticeState): boolean {
  if (getGradeResult(q, practiceState) === 'wrong') return true;
  if (practiceState.selfRatings[q.dedupeKey] === 'missed') return true;
  const hist = practiceState.attemptHistory[q.dedupeKey];
  if (!hist || hist.length === 0) return false;
  const latest = hist[0];
  return latest.isCorrect === false || latest.selfRating === 'missed';
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function AccuracyTrendChart({
  submissions,
  onStartFirstRound,
}: {
  submissions: MockPaperSubmission[];
  onStartFirstRound: () => void;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const ordered = [...submissions].reverse().slice(-15);

  if (ordered.length === 0) {
    return (
      <EmptyState
        icon={<TrendingUp size={22} />}
        title="还没有交卷记录"
        description="完成任意一轮刷题并点击「结算并记入历次正确率」，即可在这里追踪每次提升曲线。"
        action={
          <button type="button" className="btn btn--primary btn--sm" onClick={onStartFirstRound}>
            <Play size={14} aria-hidden="true" />
            <span>开始第一轮</span>
          </button>
        }
      />
    );
  }

  const W = 720;
  const H = 204;
  const padL = 44;
  const padR = 24;
  const padT = 26;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xOf = (idx: number) =>
    ordered.length === 1 ? padL + innerW / 2 : padL + (idx / (ordered.length - 1)) * innerW;
  const yOf = (pct: number) => padT + innerH * (1 - Math.max(0, Math.min(100, pct)) / 100);

  const pts = ordered.map((s, i) => ({ x: xOf(i), y: yOf(s.accuracyPct), sub: s, idx: i + 1 }));
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';
  const hovered = hoverIdx !== null ? pts[hoverIdx] : null;

  return (
    <div className="accuracy-chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="accuracy-chart-svg" role="img" aria-label="历次刷题正确率走势图">
        <defs>
          <linearGradient id="accAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 60, 85, 100].map((v) => {
          const y = yOf(v);
          const stroke =
            v === 85
              ? 'var(--color-success)'
              : v === 60
                ? 'var(--color-warning)'
                : 'var(--color-border)';
          return (
            <g key={v}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={stroke}
                strokeWidth={v === 60 || v === 85 ? 1.1 : 0.9}
                strokeDasharray={v === 60 || v === 85 ? '4 4' : undefined}
                opacity={v === 60 || v === 85 ? 0.65 : 0.9}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="var(--color-text-3)"
                fontFamily="var(--font-mono)"
              >
                {v}%
              </text>
            </g>
          );
        })}

        <text x={W - padR} y={yOf(85) - 5} textAnchor="end" fontSize="10" fill="var(--color-success)">
          优秀线 85%
        </text>
        <text x={W - padR} y={yOf(60) - 5} textAnchor="end" fontSize="10" fill="var(--color-warning)">
          及格线 60%
        </text>

        {areaPath && <path d={areaPath} fill="url(#accAreaGrad)" />}
        {pts.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {pts.map((p, i) => {
          const isHover = hoverIdx === i;
          return (
            <g
              key={p.sub.id}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={isHover ? 7 : 5}
                fill="var(--color-accent)"
                stroke="var(--color-surface)"
                strokeWidth="2.2"
              />
              <text
                x={p.x}
                y={Math.max(14, p.y - 11)}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fill="var(--color-text)"
                fontFamily="var(--font-mono)"
              >
                {p.sub.accuracyPct}%
              </text>
              <text x={p.x} y={H - 12} textAnchor="middle" fontSize="10" fill="var(--color-text-3)">
                第{p.idx}次
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="chart-tooltip num">
          <strong>{hovered.sub.paperTitle ?? `套卷 ${hovered.sub.paperId}`}</strong>
          <span>
            第 {hovered.sub.round} 轮 · {hovered.sub.objectiveCorrect}/{hovered.sub.objectiveTotal} 题正确（
            {hovered.sub.accuracyPct}%） · {formatTime(hovered.sub.ts)}
          </span>
        </div>
      )}
    </div>
  );
}

interface MockExamBankProps {
  dataset: MockExamDataset | null;
  loading: boolean;
  error: string | null;
  onRetryLoad: () => void;
  chapters: Chapter[];
  cards: KnowledgeCard[];
  problems: Problem[];
  corpus: CorpusRecord[] | null;
  checkedIds: Record<string, boolean>;
  customNotes: Record<string, string>;
  initialChapterFilter?: string;
  initialPaperId?: number;
  initialQuestionIdx?: number;
  initialTab?: BankTab;
  initialJumpNonce?: number;
  practiceState: MockPracticeState;
  srsState: SrsStateMap;
  resumeState: ResumeState;
  onTrackQuizProgress: (paperId: number, paperTitle: string, questionIdx: number) => void;
  onQuizFocusChange: (focused: boolean) => void;
  onToggleDone: (dedupeKey: string) => void;
  onMarkSubjectiveDone: (dedupeKey: string) => void;
  onToggleBookmark: (dedupeKey: string) => void;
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
  onRecordSubjective: (
    dedupeKey: string,
    rating: SelfRating,
    mode: 'exam' | 'instant',
    round: number,
  ) => void;
  onResetQuestionRound: (dedupeKey: string) => void;
  onSubmitExamRound: (
    paperId: number,
    paperTitle: string,
    round: number,
    questions: MockQuestion[],
  ) => MockPaperSubmission;
  onStartNewRound: (paperId: number, dedupeKeys: string[]) => void;
  onUpdateSelfNote: (dedupeKey: string, note: string) => void;
  onToggleChecked: (key: string) => void;
  onUpdateCustomNote: (key: string, note: string) => void;
  onExportUnifiedBackup: () => void;
  onImportUnifiedBackup: (rawText: string) => { ok: boolean; message: string };
  onOpenContext: (corpusId: string, highlight?: string) => void;
  onOpenPptRef: (docFile: string, slideNum: number, highlight?: string) => void;
  onOpenPdf: (target: PdfOpenTarget) => void;
  onJumpToDeepProblem: (problemId: string) => void;
  onJumpToReaderSearch: (query: string) => void;
}

const BANK_SESSION_KEY = 'phys-exam-studio-bank-session-v1';

interface BankSessionCache {
  bankTab?: BankTab;
  selectedPaperId?: number;
  curIndex?: number;
  composePreset?: PhysExamPreset;
  composeSeed?: number;
  selectedTopic?: PhysMcqTopicId;
  updatedAt?: number;
}

function loadBankSessionCache(): BankSessionCache {
  try {
    const raw = window.localStorage.getItem(BANK_SESSION_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as BankSessionCache) : {};
  } catch {
    return {};
  }
}

export function MockExamBank({
  dataset,
  loading,
  error,
  onRetryLoad,
  chapters,
  cards,
  problems,
  corpus,
  checkedIds,
  customNotes,
  initialChapterFilter,
  initialPaperId,
  initialQuestionIdx,
  initialTab,
  initialJumpNonce,
  practiceState,
  srsState,
  resumeState,
  onTrackQuizProgress,
  onQuizFocusChange,
  onMarkSubjectiveDone,
  onToggleBookmark,
  onRecordOptionSelect,
  onSubmitMultiOption,
  onRecordSubjective,
  onResetQuestionRound,
  onSubmitExamRound,
  onStartNewRound,
  onUpdateSelfNote,
  onToggleChecked,
  onUpdateCustomNote,
  onExportUnifiedBackup,
  onImportUnifiedBackup,
  onOpenContext,
  onOpenPptRef,
  onOpenPdf,
  onJumpToDeepProblem,
  onJumpToReaderSearch,
}: MockExamBankProps) {
  const [savedBankSession] = useState<BankSessionCache>(() => loadBankSessionCache());
  const [bankTab, setBankTab] = useState<BankTab>(
    initialTab ?? savedBankSession.bankTab ?? 'paper',
  );
  const [selectedPaperId, setSelectedPaperId] = useState<number>(
    initialPaperId ?? savedBankSession.selectedPaperId ?? resumeState.paperId ?? 29,
  );
  const [paperShelfOpen, setPaperShelfOpen] = useState<boolean>(true);
  const [paperShelfCat, setPaperShelfCat] = useState<'all' | PaperGroupId>('all');
  const [quizRuleMode, setQuizRuleMode] = useState<QuizRuleMode>('instant');
  const [onlyObjective, setOnlyObjective] = useState<boolean>(false);
  const [curIndex, setCurIndex] = useState<number>(
    initialQuestionIdx ?? savedBankSession.curIndex ?? (resumeState.paperId ? resumeState.questionIdx ?? 0 : 0),
  );
  const [showAnswerMap, setShowAnswerMap] = useState<Record<string, boolean>>({});
  const [showDashboard, setShowDashboard] = useState<boolean>(
    () => practiceState.paperSubmissions.length > 0,
  );
  const [lastSubmission, setLastSubmission] = useState<MockPaperSubmission | null>(null);
  const [lastSubmissionElapsedSec, setLastSubmissionElapsedSec] = useState<number | null>(null);
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [sessionSalt] = useState<number>(() => getSessionShuffleSalt());
  const [shuffleOptionsEnabled, setShuffleOptionsEnabled] = useState<boolean>(() =>
    loadShuffleOptionsPref(),
  );
  const [retryNonceMap, setRetryNonceMap] = useState<Record<string, number>>({});
  const [revealedHistoryKeys, setRevealedHistoryKeys] = useState<Record<string, boolean>>({});

  // Feature 2: GDUT 100-point standard final exam composer state (defaults to 2026 official review outline)
  const [composePreset, setComposePreset] = useState<PhysExamPreset>(
    savedBankSession.composePreset ?? 'syllabus',
  );
  const [composeSeed, setComposeSeed] = useState<number>(() =>
    typeof savedBankSession.composeSeed === 'number' && Number.isFinite(savedBankSession.composeSeed)
      ? savedBankSession.composeSeed
      : Math.floor(Date.now() % 899999) + 100000,
  );
  const [composedScores, setComposedScores] = useState<Record<string, number>>({});

  // Feature 4: Physics 12 micro-topics pure MCQ sprint state
  const [selectedTopic, setSelectedTopic] = useState<PhysMcqTopicId>(
    savedBankSession.selectedTopic ?? 'all',
  );
  const [topicIncludeMulti, setTopicIncludeMulti] = useState<boolean>(false);
  const [topicShuffleIds, setTopicShuffleIds] = useState<string[] | null>(null);

  // Dynamic wrong-question reinforcement queue (ds-exam-studio isolated slot architecture)
  const [reinforceQueue, setReinforceQueue] = useState<ReinforceEntry[]>([]);
  const reinforceQueueRef = useRef<ReinforceEntry[]>([]);
  const [reinforceRetryMap, setReinforceRetryMap] = useState<Record<string, ReinforceAttemptState>>({});
  const reinforceRetryMapRef = useRef<Record<string, ReinforceAttemptState>>({});
  const reinfSeqRef = useRef<number>(0);
  const hydratedReinfKeyRef = useRef<string | null>(null);
  const practiceStateRef = useRef(practiceState);
  practiceStateRef.current = practiceState;
  const reinfProfileCacheRef = useRef<Map<string, McqClassificationProfile>>(new Map());

  // Wrong-book & SRS fresh redo mode: unlocks previously wrong items without immediately removing them on answer
  const [tabRedoAnswered, setTabRedoAnswered] = useState<Record<string, boolean>>({});
  const [retainedReviewKeys, setRetainedReviewKeys] = useState<string[]>([]);
  const [reviewRedoRoundNonce, setReviewRedoRoundNonce] = useState<number>(0);

  // Exam mode countdown timer (default 120 min)
  const [timerDurationMin, setTimerDurationMin] = useState<number>(120);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number>(120 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const autoSubmitRef = useRef<() => void>(() => undefined);

  // Custom quiz generator state (covers all Ch11–Ch17 chapters dynamically)
  const [customChapters, setCustomChapters] = useState<string[]>(() =>
    chapters.length > 0
      ? chapters.map((c) => c.id)
      : ['ch11', 'ch12', 'ch13', 'ch14', 'ch15', 'ch16', 'ch17'],
  );
  const [customOnlyObj, setCustomOnlyObj] = useState<boolean>(true);
  const [customOnlySyllabus, setCustomOnlySyllabus] = useState<boolean>(true);
  const [customCount, setCustomCount] = useState<number>(20);
  const [customShuffle, setCustomShuffle] = useState<boolean>(true);
  const [customSessionIds, setCustomSessionIds] = useState<string[]>([]);
  const [customSessionId, setCustomSessionId] = useState<number>(1001);
  const [customSessionTitle, setCustomSessionTitle] = useState<string>('自由组卷冲刺 #1');

  // Browse search & filter state
  const [browseChapter, setBrowseChapter] = useState<string>('all');
  const [browseType, setBrowseType] = useState<'all' | MockQuestionType>('all');
  const [browseQuery, setBrowseQuery] = useState<string>('');
  const [browseExactOnly, setBrowseExactOnly] = useState<boolean>(false);
  const [browseOnlyDiagram, setBrowseOnlyDiagram] = useState<boolean>(false);
  const [browseOnlyRealExam, setBrowseOnlyRealExam] = useState<boolean>(false);
  const [browseOnlyWrong, setBrowseOnlyWrong] = useState<boolean>(false);
  const [browseOnlyBookmarked, setBrowseOnlyBookmarked] = useState<boolean>(false);
  const [browseDedupe, setBrowseDedupe] = useState<boolean>(false);
  const [browsePage, setBrowsePage] = useState<number>(1);

  const handleToggleShuffleOptions = (next: boolean) => {
    setShuffleOptionsEnabled(next);
    try {
      window.localStorage.setItem(SHUFFLE_OPTS_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    showToast(next ? '已开启选项自动乱序' : '已关闭选项乱序（恢复原卷 A/B/C/D 顺序）');
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const quizAreaRef = useRef<HTMLDivElement | null>(null);
  const questionCaptureRef = useRef<HTMLDivElement | null>(null);
  const [captureStatus, setCaptureStatus] = useState<'idle' | 'capturing' | 'copied'>('idle');
  const [browseCaptureStatus, setBrowseCaptureStatus] = useState<
    Record<string, 'capturing' | 'copied'>
  >({});

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2200);
  };

  // React to deep jumps from KnowledgeFramework / Topbar SRS badge / Resume
  useEffect(() => {
    if (!initialJumpNonce) return;
    if (initialTab === 'srs' || initialTab === 'compose' || initialTab === 'topic') {
      setBankTab(initialTab);
      setCurIndex(0);
      setLastSubmission(null);
      return;
    }
    if (initialPaperId !== undefined) {
      setSelectedPaperId(initialPaperId);
      setBankTab('paper');
      setCurIndex(initialQuestionIdx ?? 0);
      setLastSubmission(null);
    } else if (initialChapterFilter && initialChapterFilter !== 'all') {
      setCustomChapters([initialChapterFilter]);
      setCustomOnlyObj(true);
      setCustomCount(30);
      setBankTab('custom');
      if (dataset) {
        const pool = dataset.questions.filter(
          (q) => q.chapterId === initialChapterFilter && Boolean(q.answerKeys?.length),
        );
        const picked = shuffleArray(pool).slice(0, 30);
        const chObj = chapters.find((c) => c.id === initialChapterFilter);
        setCustomSessionIds(picked.map((q) => q.id));
        setCustomSessionId((n) => n + 1);
        setCustomSessionTitle(`${chObj?.title ?? initialChapterFilter} 客观题冲刺（${picked.length}题）`);
        setCurIndex(0);
        setLastSubmission(null);
      }
    }
  }, [initialJumpNonce, initialTab, initialPaperId, initialQuestionIdx, initialChapterFilter, dataset, chapters]);

  const qById = useMemo(() => {
    const m = new Map<string, MockQuestion>();
    dataset?.questions.forEach((q) => m.set(q.id, q));
    return m;
  }, [dataset]);

  const qByDedupeKey = useMemo(() => {
    const m = new Map<string, MockQuestion>();
    dataset?.questions.forEach((q) => {
      if (!m.has(q.dedupeKey)) m.set(q.dedupeKey, q);
    });
    return m;
  }, [dataset]);

  const curatedMap = useMemo(() => buildPhysCuratedMap(cards), [cards]);

  const problemById = useMemo(() => {
    const m = new Map<string, Problem>();
    problems.forEach((p) => m.set(p.id, p));
    return m;
  }, [problems]);

  const corpusMap = useMemo(() => {
    const m = new Map<string, CorpusRecord>();
    corpus?.forEach((rec) => m.set(rec.id, rec));
    return m;
  }, [corpus]);

  // Feature 2: Composed 100-point GDUT standard exam
  const composedPaper = useMemo(() => {
    if (!dataset) return null;
    return composePhysStandardExam(dataset.questions, {
      preset: composePreset,
      seed: composeSeed,
      practiceState,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, composePreset, composeSeed]);

  const composedSlotMap = useMemo(() => {
    const m = new Map<string, ComposedQuestionSlot>();
    composedPaper?.slots.forEach((s) => m.set(s.question.dedupeKey, s));
    return m;
  }, [composedPaper]);

  // Feature 4: Pure MCQ deduplicated pool & 12 physics micro-topics
  const topicMcqPool = useMemo(() => {
    if (!dataset) return [];
    return buildDeduplicatedPhysMcqPool(dataset.questions, { includeMulti: topicIncludeMulti });
  }, [dataset, topicIncludeMulti]);

  const topicCounts = useMemo(() => countPhysMcqsByTopic(topicMcqPool), [topicMcqPool]);

  const topicQuestions = useMemo(() => {
    const filtered =
      selectedTopic === 'all'
        ? topicMcqPool
        : topicMcqPool.filter((q) => classifyPhysMcqTopic(q) === selectedTopic);
    if (!topicShuffleIds) return filtered;
    const byId = new Map(filtered.map((q) => [q.id, q]));
    const ordered = topicShuffleIds
      .map((id) => byId.get(id))
      .filter((x): x is MockQuestion => Boolean(x));
    const seen = new Set(ordered.map((q) => q.id));
    for (const q of filtered) {
      if (!seen.has(q.id)) ordered.push(q);
    }
    return ordered;
  }, [topicMcqPool, selectedTopic, topicShuffleIds]);

  const wrongQuestions = useMemo(() => {
    if (!dataset) return [];
    return dataset.questions.filter((q) => isCurrentlyWrong(q, practiceState));
  }, [dataset, practiceState]);

  const srsDueQuestions = useMemo(() => {
    if (!dataset) return [];
    const now = Date.now();
    return dataset.questions.filter((q) => isSrsDue(srsState[q.dedupeKey], now));
  }, [dataset, srsState]);

  const srsScheduledCount = useMemo(() => {
    if (!dataset) return 0;
    return dataset.questions.filter((q) => {
      const it = srsState[q.dedupeKey];
      return it && it.stage !== 3;
    }).length;
  }, [dataset, srsState]);

  const bookmarkedQuestions = useMemo(() => {
    if (!dataset) return [];
    return dataset.questions.filter((q) => Boolean(practiceState.bookmarkedKeys[q.dedupeKey]));
  }, [dataset, practiceState]);

  const activeDeckInfo = useMemo<{
    deckId: number;
    title: string;
    questions: MockQuestion[];
  }>(() => {
    if (!dataset) return { deckId: 1, title: '', questions: [] };
    if (bankTab === 'paper') {
      const paper: MockPaper | undefined =
        dataset.papers.find((p) => p.id === selectedPaperId) ?? dataset.papers[0];
      if (!paper) return { deckId: 1, title: '', questions: [] };
      let qs = paper.questionIds
        .map((id) => qById.get(id))
        .filter((x): x is MockQuestion => Boolean(x));
      if (onlyObjective) {
        qs = qs.filter((q) => Boolean(q.answerKeys && q.answerKeys.length > 0));
      }
      return { deckId: paper.id, title: paper.title, questions: qs };
    }
    if (bankTab === 'compose' && composedPaper) {
      return {
        deckId: composedPaper.deckId,
        title: composedPaper.title,
        questions: composedPaper.questions,
      };
    }
    if (bankTab === 'topic') {
      const topicIdx =
        selectedTopic === 'all'
          ? 0
          : PHYS_MCQ_TOPICS.findIndex((t) => t.id === selectedTopic) + 1;
      const meta = selectedTopic === 'all' ? null : getPhysTopicMeta(selectedTopic);
      return {
        deckId: -3000 - topicIdx,
        title: meta
          ? `微专题 · ${meta.label}（${topicQuestions.length} 题）`
          : `全书物理纯选择题特训（${topicQuestions.length} 题）`,
        questions: topicQuestions,
      };
    }
    if (bankTab === 'custom') {
      const qs = customSessionIds
        .map((id) => qById.get(id))
        .filter((x): x is MockQuestion => Boolean(x));
      return { deckId: customSessionId, title: customSessionTitle, questions: qs };
    }
    if (bankTab === 'srs') {
      const dueKeys = new Set(srsDueQuestions.map((q) => q.dedupeKey));
      const retainedExtra = retainedReviewKeys
        .filter((dk) => !dueKeys.has(dk))
        .map((dk) => qByDedupeKey.get(dk))
        .filter((x): x is MockQuestion => Boolean(x));
      const merged = [...srsDueQuestions, ...retainedExtra];
      return {
        deckId: -902,
        title: `今日错题间隔复习（${srsDueQuestions.length} 题到期）`,
        questions: merged,
      };
    }
    if (bankTab === 'wrong') {
      const wrongKeySet = new Set(wrongQuestions.map((q) => q.dedupeKey));
      const retainedExtra = retainedReviewKeys
        .filter((dk) => !wrongKeySet.has(dk))
        .map((dk) => qByDedupeKey.get(dk))
        .filter((x): x is MockQuestion => Boolean(x));
      const merged = [...wrongQuestions, ...retainedExtra];
      return {
        deckId: -900,
        title: `错题本重做（${wrongQuestions.length} 题待消灭）`,
        questions: merged,
      };
    }
    if (bankTab === 'bookmark') {
      return {
        deckId: -901,
        title: `收藏夹复习（${bookmarkedQuestions.length} 题）`,
        questions: bookmarkedQuestions,
      };
    }
    return { deckId: 0, title: '', questions: [] };
  }, [
    dataset,
    bankTab,
    selectedPaperId,
    onlyObjective,
    qById,
    qByDedupeKey,
    composedPaper,
    selectedTopic,
    topicQuestions,
    customSessionIds,
    customSessionId,
    customSessionTitle,
    srsDueQuestions,
    wrongQuestions,
    bookmarkedQuestions,
    retainedReviewKeys,
  ]);

  const baseQuestions = activeDeckInfo.questions;
  const currentRound = practiceState.paperRounds[activeDeckInfo.deckId] ?? 1;
  const isReviewRedoTab = bankTab === 'wrong' || bankTab === 'srs';
  const deckReinfKey = `${bankTab}:${activeDeckInfo.deckId}:r${currentRound}:${onlyObjective ? 'obj' : 'all'}`;

  // Clear review-redo retention only when switching main sub-tabs
  useEffect(() => {
    setRetainedReviewKeys([]);
    setTabRedoAnswered({});
  }, [bankTab]);

  const persistReinforceState = (
    deckKey: string,
    entries: ReinforceEntry[],
    attempts: Record<string, ReinforceAttemptState>,
    cleared = false,
  ) => {
    const map = loadStoredReinforcementMap();
    map[deckKey] = {
      cleared,
      seq: reinfSeqRef.current,
      entries: serializeReinforceEntries(entries),
      attempts,
    };
    saveStoredReinforcementMap(map);
  };

  const clearStoredReinforceForDeck = (tab: BankTab, deckId: number) => {
    const map = loadStoredReinforcementMap();
    const prefix = `${tab}:${deckId}:`;
    let changed = false;
    for (const k of Object.keys(map)) {
      if (k.startsWith(prefix)) {
        delete map[k];
        changed = true;
      }
    }
    if (changed) saveStoredReinforcementMap(map);
    hydratedReinfKeyRef.current = null;
  };

  const updateReinforceAttempts = (
    updater: (
      prev: Record<string, ReinforceAttemptState>,
    ) => Record<string, ReinforceAttemptState>,
  ) => {
    const next = updater(reinforceRetryMapRef.current);
    reinforceRetryMapRef.current = next;
    setReinforceRetryMap(next);
    persistReinforceState(deckReinfKey, reinforceQueueRef.current, next, false);
  };

  const deckWrongQuestions = useMemo(() => {
    return baseQuestions.filter((q) => {
      if (getGradeResult(q, practiceState) === 'wrong') return true;
      if (practiceState.selfRatings[q.dedupeKey] === 'missed') return true;
      return false;
    });
  }, [baseQuestions, practiceState]);

  // Hydrate persisted reinforcement tail OR auto-backfill from already-wrong questions in the active round
  useEffect(() => {
    if (!dataset || bankTab === 'browse' || baseQuestions.length === 0) {
      reinforceQueueRef.current = [];
      reinforceRetryMapRef.current = {};
      setReinforceQueue([]);
      setReinforceRetryMap({});
      hydratedReinfKeyRef.current = null;
      return;
    }

    const allowAutoBackfill =
      !isReviewRedoTab &&
      (quizRuleMode === 'instant' ||
        Boolean(lastSubmission && lastSubmission.paperId === activeDeckInfo.deckId));
    const hydrationToken = `${deckReinfKey}|${allowAutoBackfill ? '1' : '0'}`;
    if (hydratedReinfKeyRef.current === hydrationToken) return;
    hydratedReinfKeyRef.current = hydrationToken;

    const storedMap = loadStoredReinforcementMap();
    const stored = storedMap[deckReinfKey];

    if (stored?.cleared) {
      reinforceQueueRef.current = [];
      reinforceRetryMapRef.current = {};
      setReinforceQueue([]);
      setReinforceRetryMap({});
      return;
    }

    let curQueue = stored?.entries
      ? hydrateReinforceEntries(stored.entries, qById, qByDedupeKey)
      : [];
    const curAttempts: Record<string, ReinforceAttemptState> = stored?.attempts
      ? { ...stored.attempts }
      : {};
    reinfSeqRef.current = Math.max(reinfSeqRef.current, stored?.seq ?? 0);

    if (allowAutoBackfill) {
      const curState = practiceStateRef.current;
      const missingWrong = baseQuestions.filter((q) => {
        const isWrongNow =
          getGradeResult(q, curState) === 'wrong' || curState.selfRatings[q.dedupeKey] === 'missed';
        if (!isWrongNow) return false;
        return !curQueue.some((e) => e.originDedupeKey === q.dedupeKey && e.role === 'retry');
      });

      if (missingWrong.length > 0) {
        const res = appendReinforcementForMisses({
          missedList: missingWrong,
          allQuestions: dataset.questions,
          baseDeckDedupeKeys: new Set(baseQuestions.map((q) => q.dedupeKey)),
          existingQueue: curQueue,
          attemptMap: curAttempts,
          seqStart: reinfSeqRef.current,
          allowRetrigger: false,
          profileCache: reinfProfileCacheRef.current,
        });
        curQueue = res.nextQueue;
        reinfSeqRef.current = res.nextSeq;
        if (res.addedRepeats + res.addedRelated > 0) {
          persistReinforceState(deckReinfKey, curQueue, curAttempts, false);
        }
      }
    }

    reinforceQueueRef.current = curQueue;
    reinforceRetryMapRef.current = curAttempts;
    setReinforceQueue(curQueue);
    setReinforceRetryMap(curAttempts);
  }, [
    dataset,
    bankTab,
    isReviewRedoTab,
    deckReinfKey,
    activeDeckInfo.deckId,
    baseQuestions,
    quizRuleMode,
    lastSubmission,
    qById,
    qByDedupeKey,
  ]);

  // Unified queue: main deck questions + dynamically appended reinforcement slots (isolated state)
  const displaySlots = useMemo<DisplaySlot[]>(() => {
    const base: DisplaySlot[] = baseQuestions.map((q, idx) => ({
      uid: `base-${idx}-${q.id}`,
      question: q,
      isReinforce: false,
    }));
    const extra: DisplaySlot[] = reinforceQueue.map((entry) => ({
      uid: entry.uid,
      question: entry.question,
      isReinforce: true,
      reinforceEntry: entry,
    }));
    return [...base, ...extra];
  }, [baseQuestions, reinforceQueue]);

  const safeIndex = Math.max(0, Math.min(displaySlots.length - 1, curIndex));
  const currentSlot = displaySlots[safeIndex] ?? null;
  const currentQ: MockQuestion | null = currentSlot?.question ?? null;
  const isReinforceSlot = Boolean(currentSlot?.isReinforce);
  const retryLocal: ReinforceAttemptState | null =
    isReinforceSlot && currentSlot
      ? reinforceRetryMap[currentSlot.uid] ?? { selected: [], submitted: false }
      : null;
  const isFreshRedoSlot = Boolean(
    isReviewRedoTab && !isReinforceSlot && currentQ && !tabRedoAnswered[currentQ.dedupeKey],
  );
  const currentComposedSlot =
    bankTab === 'compose' && currentQ && !isReinforceSlot
      ? composedSlotMap.get(currentQ.dedupeKey) ?? null
      : null;

  // Grouped paper directory + per-paper live progress for Full-UI paper selector shelf
  const paperGroupsAll = useMemo(
    () => groupPapersForUi(dataset?.papers ?? []),
    [dataset],
  );

  const paperProgressById = useMemo(() => {
    const map = new Map<number, { done: number; total: number }>();
    if (!dataset) return map;
    for (const p of dataset.papers) {
      let done = 0;
      for (const qid of p.questionIds) {
        const q = qById.get(qid);
        if (!q) continue;
        const dk = q.dedupeKey;
        if (
          practiceState.doneKeys[dk] ||
          practiceState.submittedKeys[dk] ||
          Boolean(practiceState.selfRatings[dk]) ||
          (practiceState.selfNotes[dk]?.trim().length ?? 0) > 0
        ) {
          done += 1;
        }
      }
      map.set(p.id, { done, total: p.questionIds.length });
    }
    return map;
  }, [dataset, qById, practiceState]);

  const orderedPapersForNav = useMemo(
    () => paperGroupsAll.flatMap((g) => g.items),
    [paperGroupsAll],
  );

  // Prev / next paper navigation helper for 「按套卷刷题」
  const paperNavInfo = useMemo(() => {
    if (!dataset || bankTab !== 'paper') {
      return { prevPaper: null as MockPaper | null, nextPaper: null as MockPaper | null };
    }
    const list = orderedPapersForNav.length > 0 ? orderedPapersForNav : dataset.papers;
    const idx = list.findIndex((p) => p.id === selectedPaperId);
    const safePaperIdx = idx >= 0 ? idx : 0;
    return {
      prevPaper: safePaperIdx > 0 ? list[safePaperIdx - 1] : null,
      nextPaper: safePaperIdx < list.length - 1 ? list[safePaperIdx + 1] : null,
    };
  }, [dataset, bankTab, selectedPaperId, orderedPapersForNav]);

  // Live 100-point score summary when in GDUT composed exam mode
  const composedScoreSummary = useMemo(() => {
    if (bankTab !== 'compose' || !composedPaper) return null;
    let mcqPts = 0;
    let blankPts = 0;
    let calcPts = 0;
    let shortPts = 0;
    let gradedSubjective = 0;

    for (const slot of composedPaper.slots) {
      const dk = slot.question.dedupeKey;
      if (slot.section === 'mcq') {
        if (getGradeResult(slot.question, practiceState) === 'correct') {
          mcqPts += slot.points;
        }
      } else {
        const key = `${composedPaper.seed}:${dk}`;
        const val = composedScores[key];
        if (typeof val === 'number') {
          gradedSubjective += 1;
          if (slot.section === 'blank') blankPts += val;
          else if (slot.section === 'calc') calcPts += val;
          else if (slot.section === 'short') shortPts += val;
        }
      }
    }
    return {
      mcqPts,
      mcqMax: composedPaper.mcqs.length * composedPaper.mcqPointsEach,
      blankPts,
      blankMax: composedPaper.blanks.length * composedPaper.blankPointsEach,
      calcPts,
      calcMax: composedPaper.calcs.length * composedPaper.calcPointsEach,
      shortPts,
      shortMax: composedPaper.shorts.length * composedPaper.shortPointsEach,
      totalPts: mcqPts + blankPts + calcPts + shortPts,
      totalMax: composedPaper.totalPoints,
      gradedSubjective,
      totalSubjective: composedPaper.blanks.length + composedPaper.calcs.length + composedPaper.shorts.length,
    };
  }, [bankTab, composedPaper, practiceState, composedScores]);

  // Deterministic per-round + per-retry option shuffle (respects independent shuffleOptionsEnabled switch)
  const currentShuffled = useMemo(() => {
    if (!currentQ || currentQ.options.length === 0) return null;
    if (!shuffleOptionsEnabled) {
      const origToDisplay: Record<string, string> = {};
      const displayToOrig: Record<string, string> = {};
      const entries = currentQ.options.map((opt) => {
        origToDisplay[opt.key] = opt.key;
        displayToOrig[opt.key] = opt.key;
        return { item: opt, originalKey: opt.key, displayKey: opt.key };
      });
      return { entries, isShuffled: false, origToDisplay, displayToOrig };
    }
    const baseNonce = retryNonceMap[currentQ.dedupeKey] ?? 0;
    const retryNonce = isReinforceSlot
      ? baseNonce + 101 + safeIndex * 7
      : isReviewRedoTab
        ? baseNonce + 53 + reviewRedoRoundNonce * 11
        : baseNonce;
    return buildShuffledOptions(
      currentQ.options,
      (o) => o.key,
      (o) => o.text,
      `${activeDeckInfo.deckId}:${currentQ.dedupeKey}`,
      currentRound,
      retryNonce,
      sessionSalt,
      currentQ.type,
    );
  }, [
    currentQ,
    activeDeckInfo.deckId,
    currentRound,
    retryNonceMap,
    sessionSalt,
    shuffleOptionsEnabled,
    isReinforceSlot,
    isReviewRedoTab,
    reviewRedoRoundNonce,
    safeIndex,
  ]);

  // Answer-embedded golden-orange textbook/PPT folio items for current question
  const currentFolioItems = useMemo(() => {
    if (!currentQ) return [];
    const relProb = currentQ.relatedProblemId ? problemById.get(currentQ.relatedProblemId) : null;
    return buildPhysQuestionFolioItems(currentQ, curatedMap, cards, corpusMap, relProb);
  }, [currentQ, curatedMap, cards, corpusMap, problemById]);

  // Report phone quiz focus mode so bottom tab bar hides while actively answering
  useEffect(() => {
    onQuizFocusChange(bankTab !== 'browse' && displaySlots.length > 0);
  }, [bankTab, displaySlots.length, onQuizFocusChange]);

  // Track resume progress on paper mode & persist active bank session across reloads
  useEffect(() => {
    try {
      const payload: BankSessionCache = {
        bankTab,
        selectedPaperId,
        curIndex: safeIndex,
        composePreset,
        composeSeed,
        selectedTopic,
        updatedAt: Date.now(),
      };
      window.localStorage.setItem(BANK_SESSION_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    if (bankTab === 'paper' && activeDeckInfo.deckId > 0 && activeDeckInfo.title) {
      onTrackQuizProgress(
        activeDeckInfo.deckId,
        activeDeckInfo.title,
        Math.min(safeIndex, Math.max(0, baseQuestions.length - 1)),
      );
    }
  }, [
    bankTab,
    selectedPaperId,
    composePreset,
    composeSeed,
    selectedTopic,
    activeDeckInfo.deckId,
    activeDeckInfo.title,
    safeIndex,
    baseQuestions.length,
    onTrackQuizProgress,
  ]);

  // Countdown tick for 整卷模考 mode
  useEffect(() => {
    if (quizRuleMode !== 'exam' || !timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerRunning(false);
          autoSubmitRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [quizRuleMode, timerRunning]);

  // Trigger persistent interleaved reinforcement queue on misses (3 repeats + ALL matching same-concept questions)
  const triggerReinforcementForMisses = (
    missedList: MockQuestion[],
    allowRetrigger = false,
    silent = false,
  ) => {
    if (!dataset || missedList.length === 0) return;
    const pinnedQueueIndex = safeIndex >= baseQuestions.length ? safeIndex - baseQuestions.length : undefined;
    const res = appendReinforcementForMisses({
      missedList,
      allQuestions: dataset.questions,
      baseDeckDedupeKeys: new Set(baseQuestions.map((q) => q.dedupeKey)),
      existingQueue: reinforceQueueRef.current,
      attemptMap: reinforceRetryMapRef.current,
      seqStart: reinfSeqRef.current,
      pinnedQueueIndex,
      allowRetrigger,
      profileCache: reinfProfileCacheRef.current,
    });
    if (res.addedRepeats + res.addedRelated === 0) return;

    reinfSeqRef.current = res.nextSeq;
    reinforceQueueRef.current = res.nextQueue;
    setReinforceQueue(res.nextQueue);
    persistReinforceState(deckReinfKey, res.nextQueue, reinforceRetryMapRef.current, false);

    if (!silent) {
      const catHint =
        res.triggerCategories.length > 0 ? `【${res.triggerCategories.slice(0, 2).join(' / ')}】` : '';
      showToast(
        `全量强化已追加${catHint}：+${res.addedRepeats} 遍原题重刷${res.addedRelated > 0 ? ` + 全库 ${res.addedRelated} 道同考点题` : ''}（已防连续交错排布）`,
      );
    }
  };

  const retainCurrentInReviewTab = (dedupeKey: string) => {
    if (!isReviewRedoTab) return;
    setRetainedReviewKeys((prev) => (prev.includes(dedupeKey) ? prev : [...prev, dedupeKey]));
  };

  const handleClearReinforcement = () => {
    reinforceQueueRef.current = [];
    reinforceRetryMapRef.current = {};
    setReinforceQueue([]);
    setReinforceRetryMap({});
    persistReinforceState(deckReinfKey, [], {}, true);
    if (safeIndex >= baseQuestions.length) {
      setCurIndex(Math.max(0, baseQuestions.length - 1));
    }
    showToast('已清空本轮错题强化追加队列');
  };

  const handlePickOption = (origKey: string) => {
    if (!currentQ || !currentSlot) return;
    const isMulti = currentQ.type === '多选题' || (currentQ.answerKeys?.length ?? 0) > 1;
    if (isReinforceSlot) {
      const cur = reinforceRetryMapRef.current[currentSlot.uid] ?? {
        selected: [],
        submitted: false,
      };
      if (cur.submitted) return;
      if (isMulti) {
        const exists = cur.selected.includes(origKey);
        const nextSel = exists
          ? cur.selected.filter((k) => k !== origKey)
          : [...cur.selected, origKey].sort();
        updateReinforceAttempts((prev) => ({
          ...prev,
          [currentSlot.uid]: { ...cur, selected: nextSel },
        }));
        return;
      }
      const nextState: ReinforceAttemptState = {
        ...cur,
        selected: [origKey],
        submitted: true,
      };
      updateReinforceAttempts((prev) => ({
        ...prev,
        [currentSlot.uid]: nextState,
      }));
      if (currentQ.answerKeys?.length && !isExactMatch([origKey], currentQ.answerKeys)) {
        triggerReinforcementForMisses([currentQ], true);
      }
      return;
    }

    const alreadySubmitted = isFreshRedoSlot
      ? false
      : Boolean(practiceState.submittedKeys[currentQ.dedupeKey]);
    if (alreadySubmitted) return;

    const isInstantNow = quizRuleMode === 'instant' || isReviewRedoTab;
    const willBeWrong =
      !isMulti &&
      isInstantNow &&
      Boolean(currentQ.answerKeys?.length) &&
      !isExactMatch([origKey], currentQ.answerKeys);

    if (isReviewRedoTab) {
      retainCurrentInReviewTab(currentQ.dedupeKey);
      if (!isMulti) {
        setTabRedoAnswered((prev) => ({ ...prev, [currentQ.dedupeKey]: true }));
      }
    }

    onRecordOptionSelect(
      currentQ.dedupeKey,
      origKey,
      isMulti,
      isInstantNow,
      currentQ.answerKeys,
      currentRound,
      isFreshRedoSlot,
    );

    if (willBeWrong) {
      triggerReinforcementForMisses([currentQ], isReviewRedoTab);
    } else if (isReviewRedoTab && !isMulti && currentQ.answerKeys?.length) {
      showToast('错题重做答对！本题已标记消灭（离开本页后移出待消灭列表）');
    }
  };

  const handleSubmitMulti = () => {
    if (!currentQ || !currentSlot) return;
    if (isReinforceSlot) {
      const cur = reinforceRetryMapRef.current[currentSlot.uid] ?? {
        selected: [],
        submitted: false,
      };
      if (cur.selected.length === 0 || cur.submitted) return;
      updateReinforceAttempts((prev) => ({
        ...prev,
        [currentSlot.uid]: { ...cur, submitted: true },
      }));
      if (currentQ.answerKeys?.length && !isExactMatch(cur.selected, currentQ.answerKeys)) {
        triggerReinforcementForMisses([currentQ], true);
      }
      return;
    }
    const sel = practiceState.selectedOptions[currentQ.dedupeKey] ?? [];
    const alreadySubmitted = isFreshRedoSlot
      ? false
      : Boolean(practiceState.submittedKeys[currentQ.dedupeKey]);
    if (alreadySubmitted || sel.length === 0) return;

    const willBeWrong =
      Boolean(currentQ.answerKeys?.length) && !isExactMatch(sel, currentQ.answerKeys);

    if (isReviewRedoTab) {
      retainCurrentInReviewTab(currentQ.dedupeKey);
      setTabRedoAnswered((prev) => ({ ...prev, [currentQ.dedupeKey]: true }));
    }

    onSubmitMultiOption(currentQ.dedupeKey, currentQ.answerKeys, currentRound, isFreshRedoSlot);
    if (willBeWrong) {
      triggerReinforcementForMisses([currentQ], isReviewRedoTab);
    } else if (isReviewRedoTab && currentQ.answerKeys?.length) {
      showToast('错题重做答对！本题已标记消灭');
    }
  };

  const handleRateSubjective = (rating: SelfRating) => {
    if (!currentQ || !currentSlot) return;
    if (isReinforceSlot) {
      const cur = reinforceRetryMapRef.current[currentSlot.uid] ?? {
        selected: [],
        submitted: false,
      };
      updateReinforceAttempts((prev) => ({
        ...prev,
        [currentSlot.uid]: { ...cur, rating, submitted: true },
      }));
      if (rating === 'missed') {
        triggerReinforcementForMisses([currentQ], true);
      }
      return;
    }
    if (isReviewRedoTab) {
      retainCurrentInReviewTab(currentQ.dedupeKey);
      setTabRedoAnswered((prev) => ({ ...prev, [currentQ.dedupeKey]: true }));
    }
    onRecordSubjective(currentQ.dedupeKey, rating, quizRuleMode, currentRound);
    if (rating === 'missed') {
      triggerReinforcementForMisses([currentQ], isReviewRedoTab);
    } else if (isReviewRedoTab && rating === 'mastered') {
      showToast('主观错题已标记掌握！');
    }
  };

  const handleResetCurrentQuestion = () => {
    if (!currentQ || !currentSlot) return;
    if (isReinforceSlot) {
      updateReinforceAttempts((prev) => {
        const next = { ...prev };
        delete next[currentSlot.uid];
        return next;
      });
      setRetryNonceMap((prev) => ({
        ...prev,
        [currentQ.dedupeKey]: (prev[currentQ.dedupeKey] ?? 0) + 1,
      }));
      showToast('已重置本道强化题并重新乱序选项，请重新作答');
      return;
    }
    onResetQuestionRound(currentQ.dedupeKey);
    if (isReviewRedoTab) {
      setTabRedoAnswered((prev) => {
        const next = { ...prev };
        delete next[currentQ.dedupeKey];
        return next;
      });
    }
    setRetryNonceMap((prev) => ({
      ...prev,
      [currentQ.dedupeKey]: (prev[currentQ.dedupeKey] ?? 0) + 1,
    }));
    setShowAnswerMap((m) => ({ ...m, [currentQ.dedupeKey]: false }));
    showToast('已重置本题并重新乱序选项，请重新作答');
  };

  const handleComposedScorePick = (
    q: MockQuestion,
    slot: ComposedQuestionSlot,
    pts: number,
  ) => {
    if (!composedPaper) return;
    const key = `${composedPaper.seed}:${q.dedupeKey}`;
    setComposedScores((prev) => ({ ...prev, [key]: pts }));
    const ratio = slot.points > 0 ? pts / slot.points : 0;
    const rating: SelfRating = ratio >= 0.8 ? 'mastered' : ratio >= 0.5 ? 'fuzzy' : 'missed';
    onRecordSubjective(q.dedupeKey, rating, quizRuleMode, currentRound);
    if (ratio < 0.5) {
      triggerReinforcementForMisses([q], false);
    } else {
      showToast(`已记录本题自评 ${pts} / ${slot.points} 分`);
    }
  };

  const handleStartNewRoundNow = () => {
    onStartNewRound(
      activeDeckInfo.deckId,
      baseQuestions.map((q) => q.dedupeKey),
    );
    reinforceQueueRef.current = [];
    reinforceRetryMapRef.current = {};
    setReinforceQueue([]);
    setReinforceRetryMap({});
    clearStoredReinforceForDeck(bankTab, activeDeckInfo.deckId);
    setLastSubmission(null);
    setShowAnswerMap({});
    setRevealedHistoryKeys({});
    setCurIndex(0);
    if (bankTab === 'compose' && composedPaper) {
      setComposedScores((prev) => {
        const next = { ...prev };
        for (const k of Object.keys(next)) {
          if (k.startsWith(`${composedPaper.seed}:`)) delete next[k];
        }
        return next;
      });
    }
  };

  const handleExportWrongBook = () => {
    if (wrongQuestions.length === 0) {
      showToast('错题本目前为空，暂无可导出的错题');
      return;
    }
    const md = buildWrongBookMarkdown(wrongQuestions, practiceState, chapters);
    const today = new Date().toISOString().slice(0, 10);
    downloadTextFile(`gdut-phys-wrong-book-${today}.md`, md);
    showToast(`已导出错题本 Markdown（共 ${wrongQuestions.length} 题）`);
  };

  const handleExportComposedMd = () => {
    if (!composedPaper) return;
    const md = exportComposedExamMarkdown(composedPaper);
    downloadTextFile(`广工大物A2百分制模考_${composedPaper.preset}_${composedPaper.seed}.md`, md);
    showToast('已导出 100 分广工标准模考卷（含全题干与标准解析 .md）');
  };

  const handleCopyAiPrompt = async (q: MockQuestion) => {
    const prompt = buildAiTutorPrompt(q);
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = prompt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showToast('已复制 AI 精讲提问词（含题干、选项与参考解析）');
  };

  useEffect(() => {
    setCaptureStatus('idle');
  }, [currentSlot?.uid]);

  const handleCaptureCurrentQuestion = async () => {
    if (!currentQ || !currentSlot || !questionCaptureRef.current) return;
    if (captureStatus === 'capturing') return;

    let answerSummary = '我的作答：未作答';
    let answerTone: CaptureAnswerTone = 'neutral';

    if (currentQ.options.length > 0 && currentShuffled) {
      const sel = isReinforceSlot
        ? retryLocal?.selected ?? []
        : isFreshRedoSlot && Boolean(practiceState.submittedKeys[currentQ.dedupeKey])
          ? []
          : practiceState.selectedOptions[currentQ.dedupeKey] ?? [];
      const submitted = isReinforceSlot
        ? Boolean(retryLocal?.submitted)
        : isFreshRedoSlot
          ? false
          : Boolean(practiceState.submittedKeys[currentQ.dedupeKey]);
      const gradeNow: 'ungraded' | 'correct' | 'wrong' = isReinforceSlot
        ? !submitted || sel.length === 0 || !currentQ.answerKeys?.length
          ? 'ungraded'
          : isExactMatch(sel, currentQ.answerKeys)
            ? 'correct'
            : 'wrong'
        : isFreshRedoSlot
          ? 'ungraded'
          : getGradeResult(currentQ, practiceState);
      const selDisplayLabels = sel
        .map((k) => currentShuffled.origToDisplay[k] ?? k)
        .sort();

      if (selDisplayLabels.length > 0) {
        const pickedText = selDisplayLabels.join('');
        if (!submitted) {
          answerSummary = `我的作答：${pickedText}`;
          answerTone = 'selected';
        } else if (gradeNow === 'correct') {
          answerSummary = `我的作答：${pickedText} · 已答对`;
          answerTone = 'correct';
        } else if (gradeNow === 'wrong') {
          answerSummary = `我的作答：${pickedText} · 判错`;
          answerTone = 'wrong';
        } else {
          answerSummary = `我的作答：${pickedText} · 已提交`;
          answerTone = 'selected';
        }
      }
    } else {
      const subjRating = isReinforceSlot
        ? retryLocal?.rating
        : isFreshRedoSlot
          ? undefined
          : practiceState.selfRatings[currentQ.dedupeKey];
      const subjNoteValue = (
        isReinforceSlot
          ? retryLocal?.note ?? ''
          : practiceState.selfNotes[currentQ.dedupeKey] ?? ''
      ).trim();
      const awardedPts =
        bankTab === 'compose' && currentComposedSlot && composedPaper
          ? composedScores[`${composedPaper.seed}:${currentQ.dedupeKey}`]
          : undefined;
      const ptsPart = typeof awardedPts === 'number' ? ` · 自评 ${awardedPts} 分` : '';
      const ratingLabel =
        subjRating === 'mastered'
          ? '已掌握'
          : subjRating === 'fuzzy'
            ? '有点模糊'
            : subjRating === 'missed'
              ? '不会'
              : '';

      if (subjRating) {
        answerSummary = `我的作答：${subjNoteValue ? '已填写 · ' : ''}自评「${ratingLabel}」${ptsPart}`;
        answerTone =
          subjRating === 'mastered' ? 'correct' : subjRating === 'missed' ? 'wrong' : 'selected';
      } else if (subjNoteValue) {
        answerSummary = `我的作答：已填写作答内容${ptsPart}`;
        answerTone = 'selected';
      } else if (typeof awardedPts === 'number') {
        answerSummary = `我的作答：自评 ${awardedPts} 分`;
        answerTone = 'selected';
      }
    }

    setCaptureStatus('capturing');
    try {
      const res = await captureQuestionToClipboard({
        sourceEl: questionCaptureRef.current,
        answerSummary,
        answerTone,
        footerRightText: `${currentQ.id} · 不含解析`,
        filename: `${currentQ.id}-无解析截图.png`,
      });
      setCaptureStatus('copied');
      showToast(
        res.status === 'copied'
          ? '已复制题目与我的作答截图到剪贴板，直接 Ctrl+V 即可粘贴'
          : '剪贴板权限受限，已自动下载题目与作答截图 PNG',
      );
      window.setTimeout(() => {
        setCaptureStatus((cur) => (cur === 'copied' ? 'idle' : cur));
      }, 2200);
    } catch {
      setCaptureStatus('idle');
      showToast('截图生成失败，请重试');
    }
  };

  const handleCaptureBrowseQuestion = async (
    q: MockQuestion,
    triggerBtn: HTMLButtonElement,
  ) => {
    const zone = triggerBtn.closest('.result-card')?.querySelector<HTMLElement>('.browse-capture-zone');
    if (!zone) return;
    if (browseCaptureStatus[q.id] === 'capturing') return;

    let answerSummary = '我的作答：未作答';
    let answerTone: CaptureAnswerTone = 'neutral';
    if (q.options.length > 0) {
      const sel = practiceState.selectedOptions[q.dedupeKey] ?? [];
      const grade = getGradeResult(q, practiceState);
      if (sel.length > 0) {
        const pickedText = [...sel].sort().join('');
        if (grade === 'correct') {
          answerSummary = `我的作答：${pickedText} · 已答对`;
          answerTone = 'correct';
        } else if (grade === 'wrong') {
          answerSummary = `我的作答：${pickedText} · 判错`;
          answerTone = 'wrong';
        } else {
          answerSummary = `我的作答：${pickedText}`;
          answerTone = 'selected';
        }
      }
    } else {
      const note = (practiceState.selfNotes[q.dedupeKey] ?? '').trim();
      const rating = practiceState.selfRatings[q.dedupeKey];
      if (rating) {
        const rText = rating === 'mastered' ? '已掌握' : rating === 'fuzzy' ? '有点模糊' : '不会';
        answerSummary = `我的作答：${note ? '已填写 · ' : ''}自评「${rText}」`;
        answerTone = rating === 'mastered' ? 'correct' : rating === 'missed' ? 'wrong' : 'selected';
      } else if (note) {
        answerSummary = '我的作答：已填写作答内容';
        answerTone = 'selected';
      }
    }

    setBrowseCaptureStatus((prev) => ({ ...prev, [q.id]: 'capturing' }));
    try {
      const res = await captureQuestionToClipboard({
        sourceEl: zone,
        answerSummary,
        answerTone,
        footerRightText: `${q.id} · 不含解析`,
        filename: `${q.id}-无解析截图.png`,
      });
      setBrowseCaptureStatus((prev) => ({ ...prev, [q.id]: 'copied' }));
      showToast(
        res.status === 'copied'
          ? `已复制 ${q.id} 题目与作答截图到剪贴板，可直接粘贴`
          : `剪贴板权限受限，已自动下载 ${q.id} 题目截图 PNG`,
      );
      window.setTimeout(() => {
        setBrowseCaptureStatus((prev) => {
          if (prev[q.id] !== 'copied') return prev;
          const next = { ...prev };
          delete next[q.id];
          return next;
        });
      }, 2200);
    } catch {
      setBrowseCaptureStatus((prev) => {
        const next = { ...prev };
        delete next[q.id];
        return next;
      });
      showToast('截图生成失败，请重试');
    }
  };

  // Keyboard shortcuts: A-E / 1-5 to pick option, Enter to submit/advance, Left/Right to navigate
  useEffect(() => {
    if (bankTab === 'browse' || !currentQ || !currentSlot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurIndex((i) => Math.min(displaySlots.length - 1, i + 1));
        return;
      }

      if (e.key === 'Enter') {
        const isMulti = currentQ.type === '多选题' || (currentQ.answerKeys?.length ?? 0) > 1;
        const submitted = isReinforceSlot
          ? Boolean(retryLocal?.submitted)
          : isFreshRedoSlot
            ? false
            : Boolean(practiceState.submittedKeys[currentQ.dedupeKey]);
        const sel = isReinforceSlot
          ? retryLocal?.selected ?? []
          : isFreshRedoSlot && Boolean(practiceState.submittedKeys[currentQ.dedupeKey])
            ? []
            : practiceState.selectedOptions[currentQ.dedupeKey] ?? [];
        if (
          isMulti &&
          !submitted &&
          sel.length > 0 &&
          (quizRuleMode === 'instant' || isReinforceSlot || isReviewRedoTab)
        ) {
          e.preventDefault();
          handleSubmitMulti();
          return;
        }
        const revealed = isReinforceSlot
          ? submitted || Boolean(retryLocal?.showAns) || Boolean(retryLocal?.rating)
          : submitted ||
            Boolean(showAnswerMap[currentQ.dedupeKey]) ||
            (!isFreshRedoSlot && Boolean(practiceState.selfRatings[currentQ.dedupeKey]));
        if (revealed) {
          e.preventDefault();
          if (safeIndex < displaySlots.length - 1) {
            setCurIndex((i) => Math.min(displaySlots.length - 1, i + 1));
          } else if (!lastSubmission) {
            handleSubmitRoundNow();
          }
          return;
        }
      }

      if (currentQ.options.length > 0 && currentShuffled) {
        const lockedNow = isReinforceSlot
          ? Boolean(retryLocal?.submitted)
          : isFreshRedoSlot
            ? false
            : Boolean(practiceState.submittedKeys[currentQ.dedupeKey]);
        if (lockedNow) return;
        const upper = e.key.toUpperCase();
        const numMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3, '5': 4 };
        let origKey: string | null = null;
        if (upper in { A: 1, B: 1, C: 1, D: 1, E: 1 }) {
          if (currentShuffled.displayToOrig[upper]) {
            origKey = currentShuffled.displayToOrig[upper];
          }
        } else if (e.key in numMap) {
          const entry = currentShuffled.entries[numMap[e.key]];
          if (entry) origKey = entry.originalKey;
        }
        if (origKey) {
          e.preventDefault();
          handlePickOption(origKey);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const dashboardStats = useMemo(() => {
    const subs = practiceState.paperSubmissions;
    const totalRounds = subs.length;
    const avgAcc =
      totalRounds > 0
        ? Math.round(subs.reduce((sum, s) => sum + s.accuracyPct, 0) / totalRounds)
        : null;
    const bestAcc = totalRounds > 0 ? Math.max(...subs.map((s) => s.accuracyPct)) : null;
    const latestAcc = totalRounds > 0 ? subs[0].accuracyPct : null;

    let totalAttemptedUnique = 0;
    if (dataset) {
      for (const q of dataset.questions) {
        const touched =
          Boolean(practiceState.doneKeys[q.dedupeKey]) ||
          Boolean(practiceState.submittedKeys[q.dedupeKey]) ||
          Boolean(practiceState.selfRatings[q.dedupeKey]) ||
          (practiceState.attemptHistory[q.dedupeKey]?.length ?? 0) > 0;
        if (touched) totalAttemptedUnique += 1;
      }
    }

    let deckObjTotal = 0;
    let deckObjDone = 0;
    let deckObjCorrect = 0;
    let deckObjWrong = 0;
    let deckObjPending = 0;
    let deckSubjTotal = 0;
    let deckSubjDone = 0;
    let deckSubjMastered = 0;
    let deckSubjFuzzy = 0;
    let deckSubjMissed = 0;
    let deckSubjUnrated = 0;
    for (const q of baseQuestions) {
      const isFreshRedo = isReviewRedoTab && !tabRedoAnswered[q.dedupeKey];
      if (q.answerKeys && q.answerKeys.length > 0) {
        deckObjTotal += 1;
        if (!isFreshRedo) {
          const g = getGradeResult(q, practiceState);
          const picked = (practiceState.selectedOptions[q.dedupeKey]?.length ?? 0) > 0;
          if (g === 'correct') {
            deckObjDone += 1;
            deckObjCorrect += 1;
          } else if (g === 'wrong') {
            deckObjDone += 1;
            deckObjWrong += 1;
          } else if (picked) {
            deckObjPending += 1;
          }
        }
      } else {
        deckSubjTotal += 1;
        if (!isFreshRedo) {
          const r = practiceState.selfRatings[q.dedupeKey];
          const hasNote = (practiceState.selfNotes[q.dedupeKey]?.trim().length ?? 0) > 0;
          const markedDone =
            Boolean(r) ||
            Boolean(practiceState.doneKeys[q.dedupeKey]) ||
            Boolean(practiceState.submittedKeys[q.dedupeKey]) ||
            hasNote ||
            Boolean(showAnswerMap[q.dedupeKey]);
          if (markedDone) deckSubjDone += 1;
          if (r === 'mastered') deckSubjMastered += 1;
          else if (r === 'fuzzy') deckSubjFuzzy += 1;
          else if (r === 'missed') deckSubjMissed += 1;
          else if (markedDone) deckSubjUnrated += 1;
        }
      }
    }
    const deckGradedCorrect = deckObjCorrect + deckSubjMastered;
    const deckGradedWrong = deckObjWrong + deckSubjMissed;
    const deckGradedFuzzy = deckSubjFuzzy;
    const deckGradedTotal = deckGradedCorrect + deckGradedWrong + deckGradedFuzzy;
    const deckLiveAccPct =
      deckGradedTotal > 0 ? Math.round((deckGradedCorrect / deckGradedTotal) * 100) : null;
    const deckTotalDone = deckObjDone + deckObjPending + deckSubjDone;
    return {
      totalRounds,
      avgAcc,
      bestAcc,
      latestAcc,
      totalAttemptedUnique,
      deckObjTotal,
      deckObjDone,
      deckObjCorrect,
      deckObjWrong,
      deckObjPending,
      deckGradedCorrect,
      deckGradedWrong,
      deckGradedFuzzy,
      deckGradedTotal,
      deckLiveAccPct,
      deckSubjTotal,
      deckSubjDone,
      deckSubjMastered,
      deckSubjFuzzy,
      deckSubjMissed,
      deckSubjUnrated,
      deckTotalDone,
    };
  }, [dataset, practiceState, baseQuestions, showAnswerMap, isReviewRedoTab, tabRedoAnswered]);

  // Weak-spot analysis by question type & chapter (with 「专练这一类」)
  const weakSpotStats = useMemo(() => {
    if (!dataset) return { byType: [], byChapter: [] };
    type Bucket = {
      key: string;
      label: string;
      total: number;
      attempted: number;
      correct: number;
      wrong: number;
      accPct: number | null;
      questionIds: string[];
      wrongIds: string[];
    };

    const typeMap = new Map<string, Bucket>();
    const chMap = new Map<string, Bucket>();

    const getBucket = (map: Map<string, Bucket>, key: string, label: string): Bucket => {
      let b = map.get(key);
      if (!b) {
        b = { key, label, total: 0, attempted: 0, correct: 0, wrong: 0, accPct: null, questionIds: [], wrongIds: [] };
        map.set(key, b);
      }
      return b;
    };

    for (const q of dataset.questions) {
      const chObj = chapters.find((c) => c.id === q.chapterId);
      const chLabel = chObj ? `第${chObj.num}章 ${chObj.title}` : q.chapterId;

      const tb = getBucket(typeMap, q.type, q.type);
      const cb = getBucket(chMap, q.chapterId, chLabel);

      const grade = getGradeResult(q, practiceState);
      const rating = practiceState.selfRatings[q.dedupeKey];
      const isOk = grade === 'correct' || rating === 'mastered';
      const isErr = grade === 'wrong' || rating === 'missed' || rating === 'fuzzy';

      for (const b of [tb, cb]) {
        b.total += 1;
        b.questionIds.push(q.id);
        if (isOk) {
          b.attempted += 1;
          b.correct += 1;
        } else if (isErr) {
          b.attempted += 1;
          b.wrong += 1;
          b.wrongIds.push(q.id);
        }
      }
    }

    const finalize = (map: Map<string, Bucket>) =>
      Array.from(map.values())
        .map((b) => ({
          ...b,
          accPct: b.attempted > 0 ? Math.round((b.correct / b.attempted) * 100) : null,
        }))
        .sort((a, b) => {
          if (a.accPct !== null && b.accPct !== null) return a.accPct - b.accPct;
          if (a.accPct !== null) return -1;
          if (b.accPct !== null) return 1;
          return b.total - a.total;
        });

    return {
      byType: finalize(typeMap),
      byChapter: finalize(chMap),
    };
  }, [dataset, chapters, practiceState]);

  const handleDrillCategory = (label: string, wrongIds: string[], allIds: string[]) => {
    const rest = shuffleArray(allIds.filter((id) => !wrongIds.includes(id)));
    const pickedIds = [...wrongIds, ...rest].slice(0, 20);
    handleDrillWrongIds(pickedIds, `专练 · ${label}（${pickedIds.length}题）`);
  };

  const browseExpanded = useMemo(
    () => expandSearchQuery(browseQuery, { exactOnly: browseExactOnly }),
    [browseQuery, browseExactOnly],
  );

  const browseList = useMemo(() => {
    if (!dataset) return [];
    const t3: MockQuestion[] = [];
    const t2: MockQuestion[] = [];
    const t1: MockQuestion[] = [];
    const seenStem = new Set<string>();

    for (const item of dataset.questions) {
      if (browseChapter !== 'all' && item.chapterId !== browseChapter) continue;
      if (browseType !== 'all' && item.type !== browseType) continue;
      if (browseOnlyDiagram && !questionHasDiagram(item)) continue;
      if (browseOnlyRealExam && !item.isRealExam) continue;
      if (browseOnlyWrong && !isCurrentlyWrong(item, practiceState)) continue;
      if (browseOnlyBookmarked && !practiceState.bookmarkedKeys[item.dedupeKey]) continue;

      if (browseDedupe) {
        const stemSig = item.stemMarkdown
          .replace(/【[^】]*】/g, '')
          .replace(/\s+/g, '')
          .slice(0, 36);
        if (stemSig.length >= 14 && seenStem.has(stemSig)) continue;
        if (stemSig.length >= 14) seenStem.add(stemSig);
      }

      const sc = scoreSmartText(
        `${item.stemMarkdown} ${item.answerMarkdown} ${item.options.map((o) => o.text).join(' ')}`,
        browseExpanded,
      );
      if (sc === 3) t3.push(item);
      else if (sc === 2) t2.push(item);
      else if (sc === 1) t1.push(item);
    }
    return [...t3, ...t2, ...t1];
  }, [
    dataset,
    browseChapter,
    browseType,
    browseOnlyDiagram,
    browseOnlyRealExam,
    browseOnlyWrong,
    browseOnlyBookmarked,
    browseDedupe,
    browseExpanded,
    practiceState,
  ]);

  const handleGenerateCustomQuiz = () => {
    if (!dataset) return;
    const chSet = new Set(customChapters);
    let pool = dataset.questions.filter((q) => chSet.has(q.chapterId));
    if (customOnlyObj) {
      pool = pool.filter((q) => Boolean(q.answerKeys && q.answerKeys.length > 0));
    }
    if (customOnlySyllabus) {
      const aligned = pool.filter((q) => evaluateSyllabusMatch(q).inOutline);
      if (aligned.length > 0) pool = aligned;
    }
    if (customShuffle) {
      pool = shuffleArray(pool);
    }
    const picked = customCount > 0 ? pool.slice(0, customCount) : pool;
    const nextSid = customSessionId + 1;
    const chTag =
      customChapters.length === chapters.length
        ? '全书随机'
        : customChapters.map((c) => c.toUpperCase()).join('+');
    const title = `${customOnlySyllabus ? '复习要点组卷' : '自由组卷'}（${chTag} · ${picked.length}题）`;

    onStartNewRound(nextSid, picked.map((q) => q.dedupeKey));
    setCustomSessionId(nextSid);
    setCustomSessionIds(picked.map((q) => q.id));
    setCustomSessionTitle(title);
    reinforceQueueRef.current = [];
    reinforceRetryMapRef.current = {};
    setReinforceQueue([]);
    setReinforceRetryMap({});
    setCurIndex(0);
    setLastSubmission(null);
    setShowAnswerMap({});
  };

  const handleDrillWrongIds = (ids: string[], label: string) => {
    const picked = ids.map((id) => qById.get(id)).filter((x): x is MockQuestion => Boolean(x));
    if (picked.length === 0) return;
    const nextSid = customSessionId + 1;
    onStartNewRound(nextSid, picked.map((q) => q.dedupeKey));
    setCustomSessionId(nextSid);
    setCustomSessionIds(picked.map((q) => q.id));
    setCustomSessionTitle(label);
    reinforceQueueRef.current = [];
    reinforceRetryMapRef.current = {};
    setReinforceQueue([]);
    setReinforceRetryMap({});
    setBankTab('custom');
    setCurIndex(0);
    setLastSubmission(null);
    setShowAnswerMap({});
  };

  const handleSubmitRoundNow = () => {
    if (baseQuestions.length === 0) return;
    const elapsed =
      quizRuleMode === 'exam' ? Math.max(1, timerDurationMin * 60 - timerRemainingSec) : null;
    setTimerRunning(false);
    const sub = onSubmitExamRound(
      activeDeckInfo.deckId,
      activeDeckInfo.title,
      currentRound,
      baseQuestions,
    );
    setLastSubmission(sub);
    setLastSubmissionElapsedSec(elapsed);
    setShowDashboard(true);
    const rev: Record<string, boolean> = {};
    const missedInRound: MockQuestion[] = [];
    baseQuestions.forEach((q) => {
      rev[q.dedupeKey] = true;
      const sel = practiceState.selectedOptions[q.dedupeKey] ?? [];
      if (q.answerKeys?.length) {
        if (sel.length > 0 && !isExactMatch(sel, q.answerKeys)) {
          missedInRound.push(q);
        }
      } else if (practiceState.selfRatings[q.dedupeKey] === 'missed') {
        missedInRound.push(q);
      }
    });
    setShowAnswerMap((prev) => ({ ...prev, ...rev }));
    if (missedInRound.length > 0 && !isReviewRedoTab) {
      triggerReinforcementForMisses(missedInRound, false, true);
      showToast(
        `已结算第 ${sub.round} 轮（正确率 ${sub.accuracyPct}%），已为 ${missedInRound.length} 道错题追加强化巩固队列`,
      );
    } else {
      showToast(`已结算第 ${sub.round} 轮 · 正确率 ${sub.accuracyPct}%`);
    }
  };
  autoSubmitRef.current = handleSubmitRoundNow;

  const handleExportBackup = () => {
    onExportUnifiedBackup();
    showToast('已导出全站学习进度与笔记备份（JSON v2）');
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportUnifiedBackup(String(reader.result ?? ''));
      showToast(res.message);
    };
    reader.onerror = () => {
      showToast('读取备份文件失败，请重试');
    };
    reader.readAsText(file);
  };

  const renderBaseSheetCell = (
    q: MockQuestion,
    idx: number,
    onSelectCell?: () => void,
    slot?: ComposedQuestionSlot,
  ) => {
    const isObj = q.options.length > 0;
    const isFreshRedoCell = isReviewRedoTab && !tabRedoAnswered[q.dedupeKey];
    const grade = isFreshRedoCell ? 'ungraded' : getGradeResult(q, practiceState);
    const picked = isFreshRedoCell
      ? false
      : (practiceState.selectedOptions[q.dedupeKey]?.length ?? 0) > 0;
    const rating = isFreshRedoCell ? undefined : practiceState.selfRatings[q.dedupeKey];
    const hasNote = (practiceState.selfNotes[q.dedupeKey]?.trim().length ?? 0) > 0;
    const isViewed = Boolean(showAnswerMap[q.dedupeKey]);
    const isSubjDoneRaw =
      !isObj &&
      !isFreshRedoCell &&
      (Boolean(practiceState.doneKeys[q.dedupeKey]) ||
        Boolean(practiceState.submittedKeys[q.dedupeKey]) ||
        hasNote ||
        isViewed);
    const awardedPts =
      slot && composedPaper && slot.section !== 'mcq'
        ? composedScores[`${composedPaper.seed}:${q.dedupeKey}`]
        : undefined;

    const isOk = grade === 'correct' || rating === 'mastered';
    const isWrong = grade === 'wrong' || rating === 'missed';
    const isFuzzy = !isOk && !isWrong && rating === 'fuzzy';
    const isSubjDone = !isOk && !isWrong && !isFuzzy && isSubjDoneRaw;
    const isPending = !isOk && !isWrong && !isFuzzy && !isSubjDone && picked;
    const isCurrent = idx === safeIndex;

    let cls = 'sheet-cell num';
    if (slot && slot.section !== 'mcq') cls += ' sheet-cell--calc';
    if (isCurrent) cls += ' sheet-cell--active';
    if (isOk) cls += ' sheet-cell--ok';
    else if (isWrong) cls += ' sheet-cell--wrong';
    else if (isFuzzy) cls += ' sheet-cell--fuzzy';
    else if (isSubjDone) cls += ' sheet-cell--done';
    else if (isPending) cls += ' sheet-cell--picked';

    const statusLabel = isOk
      ? isObj
        ? '正确'
        : '主观已掌握'
      : isWrong
        ? isObj
          ? '错误'
          : '主观不会'
        : isFuzzy
          ? '主观模糊'
          : isSubjDone
            ? hasNote
              ? '主观已作答（已写草稿）'
              : '主观已看解析（待自评）'
            : isPending
              ? '已选待交'
              : '未作答';

    return (
      <button
        key={`${q.id}-${idx}`}
        type="button"
        className={cls}
        onClick={() => {
          setCurIndex(idx);
          onSelectCell?.();
        }}
        aria-label={`第 ${idx + 1} 题（${q.type}，${statusLabel}）`}
        title={`第 ${idx + 1} 题（${q.type}）· ${slot ? `${slot.slotLabel}（${slot.points}分） · ` : ''}${statusLabel}`}
      >
        <span className="sheet-cell__num">{idx + 1}</span>
        {typeof awardedPts === 'number' && (
          <span className="sheet-cell__pts">{awardedPts}分</span>
        )}
        {typeof awardedPts !== 'number' && isOk && (
          <Check size={10} className="sheet-cell__mark" aria-hidden="true" />
        )}
        {typeof awardedPts !== 'number' && isWrong && (
          <X size={10} className="sheet-cell__mark" aria-hidden="true" />
        )}
        {typeof awardedPts !== 'number' && isFuzzy && (
          <span className="sheet-cell__glyph" aria-hidden="true">
            ~
          </span>
        )}
        {typeof awardedPts !== 'number' && isSubjDone && (
          <span className="sheet-cell__glyph sheet-cell__glyph--done" aria-hidden="true">
            ✎
          </span>
        )}
        {typeof awardedPts !== 'number' && isPending && (
          <span className="sheet-cell__dot" aria-hidden="true" />
        )}
      </button>
    );
  };

  const renderAnswerSheet = (onSelectCell?: () => void) => {
    const totalPct =
      baseQuestions.length > 0
        ? Math.round((dashboardStats.deckTotalDone / baseQuestions.length) * 100)
        : 0;
    return (
      <div className="sheet-card">
        <div className="sheet-card__head">
          <div>
            <strong>答题卡</strong>
            <span className="sheet-card__sub num">
              {baseQuestions.length} 题
              {reinforceQueue.length > 0 ? ` + ${reinforceQueue.length} 强化` : ''} · 第{' '}
              {currentRound} 轮
            </span>
          </div>
          {baseQuestions.length > 0 && (
            <span className="badge badge--accent num">
              已做 {dashboardStats.deckTotalDone}/{baseQuestions.length}
            </span>
          )}
        </div>

        {/* Live 100-point Score Box in GDUT Composed Mode */}
        {composedScoreSummary && (
          <div className="compose-score-box num" aria-label="百分制卷面实时计分">
            <div className="compose-score-box__row">
              <span>一、单选（自动判分）</span>
              <strong>
                {composedScoreSummary.mcqPts} / {composedScoreSummary.mcqMax} 分
              </strong>
            </div>
            <div className="compose-score-box__row">
              <span>二、填空（自评）</span>
              <strong>
                {composedScoreSummary.blankPts} / {composedScoreSummary.blankMax} 分
              </strong>
            </div>
            <div className="compose-score-box__row">
              <span>三、计算大题（自评）</span>
              <strong>
                {composedScoreSummary.calcPts} / {composedScoreSummary.calcMax} 分
              </strong>
            </div>
            <div className="compose-score-box__row">
              <span>四、简答题（自评）</span>
              <strong>
                {composedScoreSummary.shortPts} / {composedScoreSummary.shortMax} 分
              </strong>
            </div>
            <div className="compose-score-box__total">
              <span>当前卷面总分</span>
              <span>
                {composedScoreSummary.totalPts} / {composedScoreSummary.totalMax} 分
              </span>
            </div>
          </div>
        )}

        {/* Prominent Live Accuracy Strip (syncs BOTH objective grades AND subjective self-ratings) */}
        {baseQuestions.length > 0 && (
          <div className="sheet-live-acc num" aria-label="本卷实时正确率">
            <span className="sheet-live-acc__ok">对 {dashboardStats.deckGradedCorrect} 题</span>
            <span className="sheet-live-acc__sep">·</span>
            <span className="sheet-live-acc__err">错 {dashboardStats.deckGradedWrong} 题</span>
            {dashboardStats.deckGradedFuzzy > 0 && (
              <>
                <span className="sheet-live-acc__sep">·</span>
                <span className="sheet-live-acc__fuzzy">模糊 {dashboardStats.deckGradedFuzzy}</span>
              </>
            )}
            <strong
              className={
                dashboardStats.deckLiveAccPct === null
                  ? 'sheet-live-acc__pct'
                  : dashboardStats.deckLiveAccPct >= 80
                    ? 'sheet-live-acc__pct sheet-live-acc__pct--good'
                    : dashboardStats.deckLiveAccPct >= 60
                      ? 'sheet-live-acc__pct sheet-live-acc__pct--mid'
                      : 'sheet-live-acc__pct sheet-live-acc__pct--bad'
              }
            >
              实时 {dashboardStats.deckLiveAccPct !== null ? `${dashboardStats.deckLiveAccPct}%` : '—'}
            </strong>
          </div>
        )}

        {baseQuestions.length > 0 && !composedScoreSummary && (
          <div className="sheet-progress">
            <div className="mini-progress mini-progress--md">
              <span className="mini-progress__fill" style={{ width: `${totalPct}%` }} />
            </div>
            {(dashboardStats.deckSubjTotal > 0 || dashboardStats.deckObjPending > 0) && (
              <div className="sheet-progress__meta num">
                {dashboardStats.deckObjTotal > 0 && (
                  <span>
                    客观 {dashboardStats.deckObjDone + dashboardStats.deckObjPending}/{dashboardStats.deckObjTotal}
                    {dashboardStats.deckObjDone > 0 || dashboardStats.deckObjPending > 0
                      ? `（对${dashboardStats.deckObjCorrect} 错${dashboardStats.deckObjWrong}${dashboardStats.deckObjPending > 0 ? ` 待交${dashboardStats.deckObjPending}` : ''}）`
                      : ''}
                  </span>
                )}
                {dashboardStats.deckSubjTotal > 0 && (
                  <span>
                    主观 {dashboardStats.deckSubjDone}/{dashboardStats.deckSubjTotal}
                    {dashboardStats.deckSubjDone > 0
                      ? `（掌握${dashboardStats.deckSubjMastered} 模糊${dashboardStats.deckSubjFuzzy} 不会${dashboardStats.deckSubjMissed}${dashboardStats.deckSubjUnrated > 0 ? ` 待评${dashboardStats.deckSubjUnrated}` : ''}）`
                      : ''}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {bankTab === 'compose' && composedPaper ? (
          <>
            <div className="sheet-section-title">
              <span>一、单选（1–10）</span>
              <span className="num">10×3分</span>
            </div>
            <div className="sheet-grid sheet-grid--part">
              {composedPaper.slots
                .slice(0, composedPaper.mcqs.length)
                .map((slot, i) => renderBaseSheetCell(slot.question, i, onSelectCell, slot))}
            </div>

            <div className="sheet-section-title">
              <span>二、填空（11–20）</span>
              <span className="num">10×3分</span>
            </div>
            <div className="sheet-grid sheet-grid--part">
              {composedPaper.slots
                .slice(composedPaper.mcqs.length, composedPaper.mcqs.length + composedPaper.blanks.length)
                .map((slot, i) =>
                  renderBaseSheetCell(slot.question, composedPaper.mcqs.length + i, onSelectCell, slot),
                )}
            </div>

            <div className="sheet-section-title">
              <span>三、计算大题（21–23）</span>
              <span className="num">3×10分</span>
            </div>
            <div className="sheet-grid sheet-grid--part sheet-grid--calc">
              {composedPaper.slots
                .slice(
                  composedPaper.mcqs.length + composedPaper.blanks.length,
                  composedPaper.mcqs.length + composedPaper.blanks.length + composedPaper.calcs.length,
                )
                .map((slot, i) =>
                  renderBaseSheetCell(
                    slot.question,
                    composedPaper.mcqs.length + composedPaper.blanks.length + i,
                    onSelectCell,
                    slot,
                  ),
                )}
            </div>

            <div className="sheet-section-title">
              <span>四、简答题（24–25）</span>
              <span className="num">2×5分</span>
            </div>
            <div className="sheet-grid sheet-grid--part sheet-grid--calc">
              {composedPaper.slots
                .slice(composedPaper.mcqs.length + composedPaper.blanks.length + composedPaper.calcs.length)
                .map((slot, i) =>
                  renderBaseSheetCell(
                    slot.question,
                    composedPaper.mcqs.length +
                      composedPaper.blanks.length +
                      composedPaper.calcs.length +
                      i,
                    onSelectCell,
                    slot,
                  ),
                )}
            </div>
          </>
        ) : (
          <div className="sheet-grid">
            {baseQuestions.map((q, idx) => renderBaseSheetCell(q, idx, onSelectCell))}
          </div>
        )}

        {/* Dynamic Wrong-Question Reinforcement Queue Section (ds-exam-studio architecture) */}
        {reinforceQueue.length > 0 && (() => {
          const retryTotal = reinforceQueue.filter((e) => e.role === 'retry').length;
          const relTotal = reinforceQueue.length - retryTotal;
          let reinfDone = 0;
          let reinfOk = 0;
          let reinfWrong = 0;
          let reinfFuzzy = 0;
          for (const entry of reinforceQueue) {
            const st = reinforceRetryMap[entry.uid];
            if (!st) continue;
            if (st.submitted) {
              reinfDone += 1;
              if (entry.question.answerKeys?.length) {
                if (isExactMatch(st.selected, entry.question.answerKeys)) reinfOk += 1;
                else reinfWrong += 1;
              } else if (st.rating === 'mastered') {
                reinfOk += 1;
              } else if (st.rating === 'missed') {
                reinfWrong += 1;
              } else if (st.rating === 'fuzzy') {
                reinfFuzzy += 1;
              }
            } else if (st.note && st.note.trim().length > 0) {
              reinfDone += 1;
            }
          }
          let relCounter = 0;
          return (
            <div className="sheet-reinforce-block" aria-label="错题强化追加题号">
              <div className="sheet-reinforce-block__head">
                <span className="sheet-reinforce-block__title num">
                  <Zap size={12} aria-hidden="true" />
                  错题强化追加（重 {retryTotal} · 关 {relTotal}）
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--xs"
                  onClick={handleClearReinforcement}
                  title="清空本轮动态强化队列"
                >
                  清空
                </button>
              </div>
              <div className="sheet-reinforce-block__meta num">
                <span>强化已做 {reinfDone}/{reinforceQueue.length}</span>
                {reinfOk + reinfWrong + reinfFuzzy > 0 && (
                  <span>
                    对 {reinfOk} · 错 {reinfWrong}
                    {reinfFuzzy > 0 ? ` · 模糊 ${reinfFuzzy}` : ''}
                  </span>
                )}
              </div>
              <div
                className={
                  reinforceQueue.length > 15
                    ? 'sheet-grid-tray sheet-grid-tray--reinf'
                    : 'sheet-grid-tray'
                }
              >
                <div className="sheet-grid sheet-grid--unbounded">
                  {reinforceQueue.map((entry, rIdx) => {
                    const slotIndex = baseQuestions.length + rIdx;
                    const q = entry.question;
                    const isCurrent = slotIndex === safeIndex;
                    let isOk = false;
                    let isWrong = false;
                    let isFuzzy = false;
                    let isDone = false;

                    const st = reinforceRetryMap[entry.uid];
                    if (st?.submitted) {
                      if (q.answerKeys?.length) {
                        isOk = isExactMatch(st.selected, q.answerKeys);
                        isWrong = !isOk;
                      } else if (st.rating === 'mastered') {
                        isOk = true;
                      } else if (st.rating === 'missed') {
                        isWrong = true;
                      } else if (st.rating === 'fuzzy') {
                        isFuzzy = true;
                      } else {
                        isDone = true;
                      }
                    } else if (st?.note && st.note.trim().length > 0) {
                      isDone = true;
                    }

                    const isRetryEntry = entry.role === 'retry';
                    if (!isRetryEntry) relCounter += 1;
                    const badgeLabel = isRetryEntry
                      ? entry.repeatIndex
                        ? `重${entry.repeatIndex}`
                        : '重'
                      : `关${relCounter}`;

                    let cls = `sheet-cell sheet-cell--reinforce ${
                      isRetryEntry ? 'sheet-cell--reinf-retry' : 'sheet-cell--reinf-rel'
                    } num`;
                    if (isCurrent) cls += ' sheet-cell--active';
                    if (isOk) cls += ' sheet-cell--ok';
                    else if (isWrong) cls += ' sheet-cell--wrong';
                    else if (isFuzzy) cls += ' sheet-cell--fuzzy';
                    else if (isDone) cls += ' sheet-cell--done';

                    const reasonSummary = entry.reasons.length > 0 ? entry.reasons.join(' · ') : entry.tag;
                    return (
                      <button
                        key={entry.uid}
                        type="button"
                        className={cls}
                        onClick={() => {
                          setCurIndex(slotIndex);
                          onSelectCell?.();
                        }}
                        aria-label={`强化第 ${rIdx + 1} 题（${badgeLabel} · ${reasonSummary}）`}
                        title={`强化 +${rIdx + 1}（${badgeLabel}）· ${reasonSummary}（${q.id}）`}
                      >
                        <span className="sheet-cell__num">{badgeLabel}</span>
                        {isOk && <Check size={10} className="sheet-cell__mark" aria-hidden="true" />}
                        {isWrong && <X size={10} className="sheet-cell__mark" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>
              {reinforceQueue.length > 15 && (
                <div className="sheet-reinf-tray-foot num">
                  <span>共追加 {reinforceQueue.length} 题（重刷 {retryTotal} + 同考点 {relTotal}）</span>
                  <span>↕ 框内滚动查看</span>
                </div>
              )}
            </div>
          );
        })()}

        <div className="sheet-legend" aria-label="答题卡状态图例">
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--ok">✓</span>正确/掌握
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--wrong">✕</span>错误/不会
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--fuzzy">~</span>模糊
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--done">✎</span>已作答
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--picked">•</span>待交
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--reinf-retry">重</span>原题重刷
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--reinf-rel">关</span>同考点题
          </span>
          <span className="sheet-legend__item">
            <span className="sheet-legend__dot sheet-legend__dot--cur" />当前
          </span>
        </div>

        <div className="sheet-actions">
          <button
            type="button"
            className="btn btn--primary btn--full"
            onClick={() => {
              handleSubmitRoundNow();
              onSelectCell?.();
            }}
          >
            <Send size={15} aria-hidden="true" />
            <span>{quizRuleMode === 'exam' ? '整卷交卷并计分' : '结算并记入历次正确率'}</span>
          </button>
          {!isReviewRedoTab && deckWrongQuestions.length > 0 && (
            <button
              type="button"
              className="btn btn--accent-outline btn--full"
              onClick={() => {
                handleDrillWrongIds(
                  deckWrongQuestions.map((q) => q.id),
                  `错题重做 · ${activeDeckInfo.title}（${deckWrongQuestions.length} 题）`,
                );
                onSelectCell?.();
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>重做本卷错题（{deckWrongQuestions.length} 题）</span>
            </button>
          )}
          {!isReviewRedoTab && deckWrongQuestions.length > 0 && reinforceQueue.length === 0 && (
            <button
              type="button"
              className="btn btn--secondary btn--full"
              onClick={() => {
                triggerReinforcementForMisses(deckWrongQuestions, false);
                onSelectCell?.();
              }}
            >
              <Zap size={14} aria-hidden="true" />
              <span>恢复本卷错题强化追加</span>
            </button>
          )}
          {isReviewRedoTab ? (
            <button
              type="button"
              className="btn btn--secondary btn--full"
              onClick={() => {
                setTabRedoAnswered({});
                setRetainedReviewKeys([]);
                setShowAnswerMap({});
                setReviewRedoRoundNonce((n) => n + 1);
                reinforceQueueRef.current = [];
                reinforceRetryMapRef.current = {};
                setReinforceQueue([]);
                setReinforceRetryMap({});
                clearStoredReinforceForDeck(bankTab, activeDeckInfo.deckId);
                setCurIndex(0);
                onSelectCell?.();
                showToast('已重置本页错题重做队列并重新乱序全部选项');
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>重刷本页全部错题（重新乱序）</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--secondary btn--full"
              onClick={() => {
                handleStartNewRoundNow();
                onSelectCell?.();
              }}
            >
              <Play size={14} aria-hidden="true" />
              <span>开第 {currentRound + 1} 轮重刷</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="mock-page">
        <header className="page-header">
          <div className="page-header__main">
            <h1>在线刷题</h1>
            <p className="page-header__sub">正在载入大学物理 A(2) 全量试卷与循环刷题题库（真题 + 雨课堂作业/随堂 + 课件例题 + 教材习题）…</p>
          </div>
        </header>
        <SkeletonCards count={4} label="正在加载大学物理 A(2) 完整刷题题库" />
      </div>
    );
  }

  if (error || !dataset) {
    return (
      <EmptyState
        icon={<AlertTriangle size={24} />}
        title="题库加载失败"
        description={error ?? '数据为空，请重试。'}
        action={
          <button type="button" className="btn btn--primary btn--sm" onClick={onRetryLoad}>
            重新加载题库
          </button>
        }
      />
    );
  }

  return (
    <div className="mock-page">
      <ToastNotice message={toastMsg} />

      {/* Page Header */}
      <header className="page-header">
        <div className="page-header__main">
          <h1>在线刷题</h1>
          <p className="page-header__sub">
            {dataset.papers.length} 套完整试卷共 {dataset.summary.totalQuestions} 题（
            {dataset.summary.gradableCount} 道自动判分 · {dataset.summary.errataCount} 处原卷勘误），支持多轮重刷与错题消灭。
          </p>
        </div>
        <div className="page-header__meta">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => setShowDashboard((v) => !v)}
          >
            <TrendingUp size={14} aria-hidden="true" />
            <span>{showDashboard ? '收起曲线' : `正确率曲线（${dashboardStats.totalRounds}）`}</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleExportWrongBook}
            title="将当前错题本按章节整理为 Markdown 文档下载"
          >
            <FileDown size={14} aria-hidden="true" />
            <span>导出错题 (.md)</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleExportBackup}
            title="导出本地刷题进度与错题记录"
          >
            <Download size={14} aria-hidden="true" />
            <span>导出进度</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => fileInputRef.current?.click()}
            title="导入之前导出的 JSON 进度备份"
          >
            <Upload size={14} aria-hidden="true" />
            <span>导入备份</span>
          </button>
          <UsageTipPopover
            summary="支持「广工百分制模考」「微专题纯选」「错题动态变式补强」及「即时判分 / 整卷模考」双模式；键盘 A–E 或 1–5 可快速作答，Enter 确认/下一题，← / → 切题；可随时开关「选项乱序」。"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="visually-hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </header>

      {/* First-visit Slim Bar OR Full 5-KPI + Chart Dashboard */}
      {dashboardStats.totalRounds === 0 && !showDashboard ? (
        <div className="slim-stats-bar" aria-label="刷题进度摘要">
          <div className="slim-stats-bar__info num">
            <TrendingUp size={15} aria-hidden="true" />
            <span>
              已刷覆盖 <strong>{dashboardStats.totalAttemptedUnique}</strong> /{' '}
              <strong>{dataset.summary.totalQuestions}</strong> 题 · 错题本{' '}
              <strong>{wrongQuestions.length}</strong> 题
              {srsDueQuestions.length > 0 ? ` · 今日待复习 ${srsDueQuestions.length} 题` : ''}
            </span>
          </div>
          <div className="btn-group">
            {resumeState.paperId &&
              (resumeState.paperId !== selectedPaperId || bankTab !== 'paper') && (
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  onClick={() => {
                    setBankTab('paper');
                    setSelectedPaperId(resumeState.paperId!);
                    setCurIndex(resumeState.questionIdx ?? 0);
                  }}
                >
                  继续上次（套卷 {resumeState.paperId}）
                </button>
              )}
            <button
              type="button"
              className="btn btn--ghost btn--xs"
              onClick={() => setShowDashboard(true)}
            >
              展开统计与走势图
            </button>
          </div>
        </div>
      ) : (
        <section className="dashboard-panel" aria-label="刷题统计与正确率走势">
        <div className="kpi-grid kpi-grid--5">
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--info" aria-hidden="true">
              <ClipboardCheck size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">
                {dashboardStats.totalAttemptedUnique} / {dataset.summary.totalQuestions}
              </span>
              <span className="kpi-tile__label">已刷总覆盖</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--accent" aria-hidden="true">
              <Layers size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">{dashboardStats.totalRounds}</span>
              <span className="kpi-tile__label">已交卷刷题轮次</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--success" aria-hidden="true">
              <CheckCircle2 size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">
                {dashboardStats.latestAcc !== null ? `${dashboardStats.latestAcc}%` : '—'}
              </span>
              <span className="kpi-tile__label">最近一次正确率</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--info" aria-hidden="true">
              <TrendingUp size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">
                {dashboardStats.avgAcc !== null
                  ? `${dashboardStats.avgAcc}% / ${dashboardStats.bestAcc}%`
                  : '—'}
              </span>
              <span className="kpi-tile__label">历史平均 / 最高正确率</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--warn" aria-hidden="true">
              <AlertTriangle size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">{wrongQuestions.length}</span>
              <span className="kpi-tile__label">当前错题本待消灭</span>
            </div>
          </div>
        </div>

        {showDashboard && (
          <div className="dashboard-panel__chart">
            <AccuracyTrendChart
              submissions={practiceState.paperSubmissions}
              onStartFirstRound={() => {
                setBankTab('paper');
                quizAreaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />

            {/* Weak-Spot Analysis by Question Type & Chapter */}
            <div className="weak-analysis-grid" aria-label="题型与章节弱项分析">
              <div className="weak-panel">
                <div className="weak-panel__head">
                  <strong>按题型正确率分析</strong>
                  <span className="weak-panel__hint">优先专练薄弱题型</span>
                </div>
                <div className="weak-panel__list">
                  {weakSpotStats.byType.map((row) => (
                    <div key={row.key} className="weak-row">
                      <div className="weak-row__main">
                        <span className="weak-row__label">{row.label}</span>
                        <span className="weak-row__meta num">
                          {row.attempted > 0
                            ? `对 ${row.correct}/${row.attempted}（${row.accPct}%）· 共 ${row.total} 题`
                            : `未作答 · 共 ${row.total} 题`}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => handleDrillCategory(row.label, row.wrongIds, row.questionIds)}
                      >
                        专练这一类
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="weak-panel">
                <div className="weak-panel__head">
                  <strong>按章节正确率分析</strong>
                  <span className="weak-panel__hint">按正确率从低到高排序</span>
                </div>
                <div className="weak-panel__list">
                  {weakSpotStats.byChapter.map((row) => (
                    <div key={row.key} className="weak-row">
                      <div className="weak-row__main">
                        <span className="weak-row__label">{row.label}</span>
                        <span className="weak-row__meta num">
                          {row.attempted > 0
                            ? `对 ${row.correct}/${row.attempted}（${row.accPct}%）· 共 ${row.total} 题`
                            : `未作答 · 共 ${row.total} 题`}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => handleDrillCategory(row.label, row.wrongIds, row.questionIds)}
                      >
                        专练这一类
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {practiceState.paperSubmissions.length > 0 && (
              <div className="table-scroll" style={{ marginTop: 'var(--space-4)' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>时间</th>
                      <th>套卷 / 自由组卷</th>
                      <th>轮次</th>
                      <th>答对 / 总题</th>
                      <th>正确率</th>
                      <th>错题</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {practiceState.paperSubmissions.slice(0, 12).map((sub) => {
                      const pctCls =
                        sub.accuracyPct >= 85
                          ? 'badge badge--success'
                          : sub.accuracyPct >= 60
                            ? 'badge badge--accent'
                            : 'badge badge--error';
                      const isExpanded = expandedSubId === sub.id;
                      return (
                        <tr key={sub.id}>
                          <td className="num">{formatTime(sub.ts)}</td>
                          <td>
                            <strong>{sub.paperTitle ?? `套卷 ${sub.paperId}`}</strong>
                          </td>
                          <td className="num">第 {sub.round} 轮</td>
                          <td className="num">
                            {sub.objectiveCorrect} / {sub.objectiveTotal}
                          </td>
                          <td>
                            <span className={`${pctCls} num`}>{sub.accuracyPct}%</span>
                          </td>
                          <td className="num">{sub.wrongQuestionIds.length} 题</td>
                          <td>
                            <div className="btn-group">
                              {sub.wrongQuestionIds.length > 0 && (
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--xs"
                                  onClick={() =>
                                    handleDrillWrongIds(
                                      sub.wrongQuestionIds,
                                      `重刷错题（${sub.paperTitle ?? '历史轮次'} 第${sub.round}轮）`,
                                    )
                                  }
                                >
                                  重刷 {sub.wrongQuestionIds.length} 错题
                                </button>
                              )}
                              {sub.wrongQuestionIds.length > 0 && (
                                <button
                                  type="button"
                                  className="btn btn--ghost btn--xs"
                                  onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                                >
                                  {isExpanded ? '收起' : '预览'}
                                </button>
                              )}
                            </div>
                            {isExpanded && (
                              <div className="sub-wrong-preview">
                                {sub.wrongQuestionIds.slice(0, 8).map((wid) => {
                                  const wq = qById.get(wid);
                                  if (!wq) return null;
                                  return (
                                    <div key={wid} className="sub-wrong-item">
                                      <span>
                                        [{wq.id}] {wq.stemMarkdown.slice(0, 48)}…
                                      </span>
                                      <span className="badge badge--success">
                                        标答 {wq.answerKeys?.join('') ?? '见解析'}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        </section>
      )}

      {/* Underline Sub-tabs + Mode Segmented Control + Shuffle Toggle */}
      <div className="subtabs-bar" ref={quizAreaRef}>
        <ScrollStrip role="tablist" ariaLabel="刷题入口模式" className="underline-tabs-strip">
          {(
            [
              ['paper', '按套卷刷题', dataset.papers.length],
              ['compose', '广工百分制模考', 25],
              ['topic', '微专题纯选', topicMcqPool.length],
              ['custom', '自由组卷', null],
              ['srs', '今日复习', srsDueQuestions.length],
              ['wrong', '错题本', wrongQuestions.length],
              ['bookmark', '收藏夹', bookmarkedQuestions.length],
              ['browse', '全库检索', dataset.summary.totalQuestions],
            ] as Array<[BankTab, string, number | null]>
          ).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              role="tab"
              className="underline-tab"
              aria-selected={bankTab === id}
              onClick={() => {
                setBankTab(id);
                if (id !== 'browse') {
                  setCurIndex(0);
                  setLastSubmission(null);
                }
              }}
            >
              <span>{label}</span>
              {count !== null && <span className="underline-tab__count num">{count}</span>}
            </button>
          ))}
        </ScrollStrip>

        {bankTab !== 'browse' && (
          <div className="subtabs-bar__controls">
            <ToggleSwitch
              id="shuffle-options-switch"
              checked={shuffleOptionsEnabled}
              onChange={handleToggleShuffleOptions}
              label="选项乱序"
            />
            <div className="segmented" role="group" aria-label="判分方式">
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={quizRuleMode === 'instant'}
                onClick={() => setQuizRuleMode('instant')}
              >
                即时判分
              </button>
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={quizRuleMode === 'exam'}
                onClick={() => setQuizRuleMode('exam')}
              >
                整卷模考
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mode A: Searchable Grouped Paper Combobox + Prev/Next Buttons */}
      {bankTab === 'paper' && (
        <div className="paper-picker-bar">
          <div className="paper-picker-nav">
            <button
              type="button"
              className="btn btn--secondary btn--sm paper-picker-nav__step"
              disabled={!paperNavInfo.prevPaper}
              title={paperNavInfo.prevPaper ? `切到上一套：${paperNavInfo.prevPaper.title}` : '已是第一套'}
              onClick={() => {
                if (!paperNavInfo.prevPaper) return;
                setSelectedPaperId(paperNavInfo.prevPaper.id);
                setCurIndex(0);
                setLastSubmission(null);
              }}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>上一套</span>
            </button>
            <div className="paper-picker-bar__combo">
              <PaperCombobox
                papers={dataset.papers}
                selectedPaperId={selectedPaperId}
                paperRounds={practiceState.paperRounds}
                onSelectPaper={(id) => {
                  setSelectedPaperId(id);
                  setCurIndex(0);
                  setLastSubmission(null);
                }}
              />
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm paper-picker-nav__step"
              disabled={!paperNavInfo.nextPaper}
              title={paperNavInfo.nextPaper ? `切到下一套：${paperNavInfo.nextPaper.title}` : '已是最后一套'}
              onClick={() => {
                if (!paperNavInfo.nextPaper) return;
                setSelectedPaperId(paperNavInfo.nextPaper.id);
                setCurIndex(0);
                setLastSubmission(null);
              }}
            >
              <span>下一套</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              aria-expanded={paperShelfOpen}
              onClick={() => setPaperShelfOpen((v) => !v)}
            >
              <List size={14} aria-hidden="true" />
              <span>{paperShelfOpen ? `收起全部 ${dataset.papers.length} 套试卷` : `展开全部 ${dataset.papers.length} 套试卷`}</span>
            </button>
            <ToggleSwitch
              id="only-objective-switch"
              checked={onlyObjective}
              onChange={(next) => {
                setOnlyObjective(next);
                setCurIndex(0);
              }}
              label="仅看可自动判分客观题"
            />
          </div>
        </div>
      )}

      {/* Mode A+: Visible Per-Paper Directory Shelf in Classic Full Workbench */}
      {bankTab === 'paper' && paperShelfOpen && (
        <section className="paper-shelf" aria-label="全部套卷分类直选目录">
          <div className="paper-shelf__head">
            <div className="paper-shelf__cats" role="tablist" aria-label="按来源筛选试卷">
              <button
                type="button"
                role="tab"
                aria-selected={paperShelfCat === 'all'}
                className={paperShelfCat === 'all' ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                onClick={() => setPaperShelfCat('all')}
              >
                <span>全部套卷</span>
                <span className="chip__count num">{dataset.papers.length}</span>
              </button>
              {paperGroupsAll.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={paperShelfCat === g.id}
                  className={paperShelfCat === g.id ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                  onClick={() => setPaperShelfCat(g.id)}
                >
                  <span>{g.shortLabel}</span>
                  <span className="chip__count num">{g.items.length}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="paper-shelf__grid" role="list" aria-label="套卷直选卡片">
            {(paperShelfCat === 'all'
              ? orderedPapersForNav
              : paperGroupsAll.find((g) => g.id === paperShelfCat)?.items ?? []
            ).map((p) => {
              const active = p.id === selectedPaperId;
              const prog = paperProgressById.get(p.id) ?? { done: 0, total: p.questionCount };
              const round = practiceState.paperRounds[p.id] ?? 1;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="listitem"
                  aria-current={active ? 'true' : undefined}
                  className={active ? 'paper-shelf__card paper-shelf__card--active' : 'paper-shelf__card'}
                  onClick={() => {
                    setSelectedPaperId(p.id);
                    setCurIndex(0);
                    setLastSubmission(null);
                  }}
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
        </section>
      )}

      {/* Mode Compose: GDUT 100-Point Standard Final Exam Composer */}
      {bankTab === 'compose' && composedPaper && (
        <section className="compose-banner" aria-label="广工大物A2百分制标准组卷">
          <div className="compose-banner__top">
            <div className="compose-banner__meta">
              <span className="badge badge--ink">2026 秋复习要点蓝图</span>
              <span className="compose-banner__rule num">
                10 单选×3分（30分）＋ 10 填空×3分（30分）＋ 3 计算×10分（30分）＋ 2 简答×5分（10分）＝ 100 分
              </span>
            </div>
            <div className="compose-banner__actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  const nextSeed = Math.floor(Date.now() % 899999) + 100000;
                  setComposeSeed(nextSeed);
                  setCurIndex(0);
                  setLastSubmission(null);
                  setShowAnswerMap({});
                  showToast(`已按「${composedPaper.presetLabel}」重新生成一套 100 分标准卷`);
                }}
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>重新组一套</span>
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleExportComposedMd}
              >
                <FileDown size={14} aria-hidden="true" />
                <span>导出 Markdown 试卷</span>
              </button>
            </div>
          </div>

          <div className="compose-syllabus-bar num" aria-label="四大模块分值对照">
            {composedPaper.moduleBreakdown.map((m) => (
              <span
                key={m.id}
                className={
                  m.points === m.targetPoints
                    ? 'compose-syllabus-pill compose-syllabus-pill--ok'
                    : 'compose-syllabus-pill'
                }
                title={`2026 复习要点要求：${m.label} ${m.formulaLabel}`}
              >
                <strong>{m.label}</strong>
                <span>
                  {m.points}/{m.targetPoints} 分（3分×{m.smallCount}＋大题×{m.bigCount}）
                </span>
              </span>
            ))}
            <span className="compose-syllabus-pill compose-syllabus-pill--accent">
              复习要点命中 {composedPaper.syllabusAlignedCount}/{composedPaper.slots.length} 题
            </span>
          </div>

          <div className="compose-banner__presets">
            <span className="section-hint">抽题策略：</span>
            {PHYS_EXAM_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={composePreset === p.id ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                aria-pressed={composePreset === p.id}
                title={p.desc}
                onClick={() => {
                  setComposePreset(p.id);
                  setComposeSeed((s) => s + 17);
                  setCurIndex(0);
                  setLastSubmission(null);
                  setShowAnswerMap({});
                }}
              >
                <span>{p.label}</span>
                <span className="chip__count">{p.badge}</span>
              </button>
            ))}
            <span className="compose-banner__ch-summary num">
              覆盖：
              {Object.entries(composedPaper.chapterBreakdown)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([ch, n]) => `${ch.toUpperCase()}(${n})`)
                .join(' · ')}
            </span>
          </div>
        </section>
      )}

      {/* Mode Topic: 12 Physics Micro-Topics Pure MCQ Sprint */}
      {bankTab === 'topic' && (
        <section className="surface-card topic-sprint-card" aria-label="物理高频微专题纯选择题特训">
          <div className="topic-sprint-card__head">
            <div className="topic-sprint-card__title">
              <Target size={16} aria-hidden="true" />
              <strong>大学物理 A(2) 12 大高频微专题 · 纯选择题特训</strong>
              <span className="badge badge--accent num">去重池 {topicMcqPool.length} 题</span>
            </div>
            <div className="btn-group">
              <ToggleSwitch
                id="topic-include-multi"
                checked={topicIncludeMulti}
                onChange={(next) => {
                  setTopicIncludeMulti(next);
                  setTopicShuffleIds(null);
                  setCurIndex(0);
                }}
                label="包含多选题 (+4)"
              />
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  setTopicShuffleIds(shuffleArray(topicQuestions.map((q) => q.id)));
                  setCurIndex(0);
                  showToast(`已随机打乱当前微专题 ${topicQuestions.length} 道选择题`);
                }}
              >
                <Shuffle size={13} aria-hidden="true" />
                <span>打乱题序</span>
              </button>
            </div>
          </div>

          <div className="topic-chip-grid" role="group" aria-label="选择物理高频微专题">
            <button
              type="button"
              className={selectedTopic === 'all' ? 'topic-chip topic-chip--active' : 'topic-chip'}
              aria-pressed={selectedTopic === 'all'}
              onClick={() => {
                setSelectedTopic('all');
                setTopicShuffleIds(null);
                setCurIndex(0);
                setLastSubmission(null);
              }}
            >
              <span className="topic-chip__ch">全书</span>
              <span className="topic-chip__label">全部高频选择题</span>
              <span className="topic-chip__count num">{topicCounts.all}</span>
            </button>
            {PHYS_MCQ_TOPICS.map((t) => {
              const active = selectedTopic === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={active ? 'topic-chip topic-chip--active' : 'topic-chip'}
                  aria-pressed={active}
                  title={t.hint}
                  onClick={() => {
                    setSelectedTopic(t.id);
                    setTopicShuffleIds(null);
                    setCurIndex(0);
                    setLastSubmission(null);
                  }}
                >
                  <span className="topic-chip__ch">{t.chapterTag}</span>
                  <span className="topic-chip__label">{t.label}</span>
                  <span className="topic-chip__count num">{topicCounts[t.id]}</span>
                </button>
              );
            })}
          </div>

          {selectedTopic !== 'all' && getPhysTopicMeta(selectedTopic) && (
            <p className="topic-sprint-card__hint">
              <strong>本专题考纲聚焦：</strong>
              {getPhysTopicMeta(selectedTopic)!.hint}
            </p>
          )}
        </section>
      )}

      {/* Mode B: Custom Quiz Generator */}
      {bankTab === 'custom' && (
        <section className="surface-card custom-gen-card" aria-label="自由组卷设置">
          <div className="content-section__head">
            <h3>自定义章节与题量冲刺卷</h3>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  setComposePreset('syllabus');
                  setComposeSeed((s) => s + 23);
                  setBankTab('compose');
                  setCurIndex(0);
                  setLastSubmission(null);
                  setShowAnswerMap({});
                }}
              >
                <Target size={14} aria-hidden="true" />
                <span>按 2026 复习要点组 100 分卷</span>
              </button>
              <button type="button" className="btn btn--primary btn--sm" onClick={handleGenerateCustomQuiz}>
                <Shuffle size={14} aria-hidden="true" />
                <span>生成新一轮冲刺卷</span>
              </button>
            </div>
          </div>

          <ScrollStrip role="group" ariaLabel="选择抽题章节" className="custom-gen-card__chips">
            <button
              type="button"
              className={customChapters.length === chapters.length ? 'chip chip--active' : 'chip'}
              aria-pressed={customChapters.length === chapters.length}
              onClick={() => setCustomChapters(chapters.map((c) => c.id))}
            >
              全选 {chapters.length} 章
            </button>
            {chapters.map((ch) => {
              const on = customChapters.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={on ? 'chip chip--active' : 'chip'}
                  aria-pressed={on}
                  onClick={() =>
                    setCustomChapters((prev) =>
                      on
                        ? prev.length > 1
                          ? prev.filter((x) => x !== ch.id)
                          : prev
                        : [...prev, ch.id],
                    )
                  }
                >
                  第{ch.num}章 {ch.title}
                </button>
              );
            })}
          </ScrollStrip>

          <div className="custom-quiz-controls">
            <ToggleSwitch
              checked={customOnlySyllabus}
              onChange={setCustomOnlySyllabus}
              label="仅抽 2026 复习要点必考考点"
            />
            <ToggleSwitch
              checked={customOnlyObj}
              onChange={setCustomOnlyObj}
              label="仅抽自动判分客观题"
            />
            <ToggleSwitch
              checked={customShuffle}
              onChange={setCustomShuffle}
              label="随机打乱题序"
            />
            <div className="btn-group">
              <span className="section-hint">题量：</span>
              {[10, 20, 30, 50, 0].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  className={customCount === cnt ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                  onClick={() => setCustomCount(cnt)}
                >
                  {cnt === 0 ? '全部' : `${cnt} 题`}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Exam Mode Countdown Timer Bar */}
      {bankTab !== 'browse' && quizRuleMode === 'exam' && (
        <div className="exam-timer-bar" role="region" aria-label="整卷模考计时器">
          <div className="exam-timer-bar__left">
            <Timer size={16} aria-hidden="true" />
            <strong>整卷模考倒计时</strong>
            <span
              className={
                timerRemainingSec <= 300
                  ? 'exam-timer-readout exam-timer-readout--warn num'
                  : 'exam-timer-readout num'
              }
            >
              {formatCountdown(timerRemainingSec)}
            </span>
          </div>
          <div className="btn-group">
            <select
              className="select-input"
              aria-label="选择模考时长"
              value={timerDurationMin}
              disabled={timerRunning}
              onChange={(e) => {
                const mins = Number(e.target.value);
                setTimerDurationMin(mins);
                setTimerRemainingSec(mins * 60);
              }}
            >
              {[30, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} 分钟
                </option>
              ))}
            </select>
            <button
              type="button"
              className={timerRunning ? 'btn btn--secondary btn--sm' : 'btn btn--primary btn--sm'}
              onClick={() => setTimerRunning((r) => !r)}
            >
              {timerRunning ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              <span>{timerRunning ? '暂停' : '开始计时'}</span>
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setTimerRunning(false);
                setTimerRemainingSec(timerDurationMin * 60);
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>重置</span>
            </button>
          </div>
        </div>
      )}

      {/* Submission Result Banner */}
      {lastSubmission && bankTab !== 'browse' && (
        <section className="role-card role-card--answer submission-banner" aria-label="本轮交卷成绩单">
          <div className="submission-banner__top">
            <div className="submission-banner__title">
              <Award size={18} aria-hidden="true" />
              <strong>
                {lastSubmission.paperTitle} · 第 {lastSubmission.round} 轮成绩单
              </strong>
            </div>
            <div className="badge-row">
              <span
                className={
                  lastSubmission.accuracyPct >= 85
                    ? 'badge badge--success num'
                    : lastSubmission.accuracyPct >= 60
                      ? 'badge badge--accent num'
                      : 'badge badge--error num'
                }
              >
                正确率 {lastSubmission.accuracyPct}%（{lastSubmission.objectiveCorrect} /{' '}
                {lastSubmission.objectiveTotal} 客观题）
              </span>
              {lastSubmissionElapsedSec !== null && (
                <span className="badge num">
                  <Clock size={12} aria-hidden="true" />
                  用时 {formatCountdown(lastSubmissionElapsedSec)}（均题{' '}
                  {Math.max(1, Math.round(lastSubmissionElapsedSec / Math.max(1, lastSubmission.totalQuestions)))}s）
                </span>
              )}
            </div>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={handleStartNewRoundNow}
            >
              <Play size={14} aria-hidden="true" />
              <span>开第 {currentRound + 1} 轮再刷一遍</span>
            </button>
            {lastSubmission.wrongQuestionIds.length > 0 && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() =>
                  handleDrillWrongIds(
                    lastSubmission.wrongQuestionIds,
                    `消灭本轮错题（${lastSubmission.wrongQuestionIds.length} 题）`,
                  )
                }
              >
                重刷本轮 {lastSubmission.wrongQuestionIds.length} 道错题
              </button>
            )}
          </div>
        </section>
      )}

      {/* Wrong-Book / SRS Unlocked Redo Control Bar */}
      {isReviewRedoTab && baseQuestions.length > 0 && (
        <div className="reinforce-banner wrong-redo-banner" role="region" aria-label="错题重做控制栏">
          <div className="reinforce-banner__main">
            <RotateCcw size={16} aria-hidden="true" />
            <span>
              <strong>错题重做模式已自动解锁：</strong>
              所有选项已自动解锁并重新乱序，直接点击选项即可重做；本次已重做{' '}
              <strong className="num">
                {Object.keys(tabRedoAnswered).length}/{baseQuestions.length}
              </strong>{' '}
              题（答对后离开本页自动移出待消灭列表，答错将继续触发强化追加）。
            </span>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className="btn btn--primary btn--xs"
              onClick={() => {
                setTabRedoAnswered({});
                setRetainedReviewKeys([]);
                setShowAnswerMap({});
                setReviewRedoRoundNonce((n) => n + 1);
                reinforceQueueRef.current = [];
                reinforceRetryMapRef.current = {};
                setReinforceQueue([]);
                setReinforceRetryMap({});
                clearStoredReinforceForDeck(bankTab, activeDeckInfo.deckId);
                setCurIndex(0);
                showToast('已重置本页错题重做队列并重新乱序全部选项');
              }}
            >
              重新乱序再刷一轮
            </button>
          </div>
        </div>
      )}

      {/* Interactive Quiz Workbench */}
      {bankTab !== 'browse' && (
        <>
          {displaySlots.length === 0 ? (
            <EmptyState
              icon={bankTab === 'wrong' ? <CheckCircle2 size={24} /> : <Layers size={24} />}
              title={
                bankTab === 'custom'
                  ? '还未生成本轮冲刺卷'
                  : bankTab === 'srs'
                    ? '今日待复习错题已全部清空'
                    : bankTab === 'wrong'
                      ? '太棒了，错题本目前为空'
                      : bankTab === 'bookmark'
                        ? '收藏夹暂无题目'
                        : '当前筛选下暂无题目'
              }
              description={
                bankTab === 'custom'
                  ? '选择章节与题量后，一键抽取一套可自动计分的随机冲刺卷。'
                  : bankTab === 'srs'
                    ? srsScheduledCount > 0
                      ? `当前有 ${srsScheduledCount} 道错题已按 1 / 3 / 7 天遗忘曲线排期，到期后会自动提醒。`
                      : '刷题答错的题目会自动进入 1 / 3 / 7 天间隔复习队列。'
                    : bankTab === 'wrong'
                      ? '去套卷或自由组卷中挑战一轮，答错的题目会自动归集到这里。'
                      : '可关闭「仅看可自动判分客观题」或切换其他套卷。'
              }
              action={
                bankTab === 'custom' ? (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={handleGenerateCustomQuiz}
                  >
                    <Shuffle size={14} aria-hidden="true" />
                    <span>快速生成 20 题全书随机客观卷</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => {
                      setBankTab('paper');
                      setOnlyObjective(false);
                    }}
                  >
                    返回套卷刷题
                  </button>
                )
              }
            />
          ) : (
            <div className="quiz-layout">
              {currentQ && currentSlot && (
                <section className="quiz-main" aria-label="当前刷题作答区">
                  {/* Dynamic Wrong-Question Reinforcement Status Banner */}
                  {reinforceQueue.length > 0 && (
                    <div className="reinforce-banner" role="status">
                      <div className="reinforce-banner__main">
                        <Zap size={16} aria-hidden="true" />
                        <span>
                          <strong>已追加错题强化巩固队列（+{reinforceQueue.length} 题）：</strong>
                          包含原题重刷（重）与全库同考点关联题（关），已按防连续三重复交错排布至答题卡末尾，且与原卷记录完全隔离。
                        </span>
                      </div>
                      <div className="btn-group">
                        {safeIndex < baseQuestions.length && (
                          <button
                            type="button"
                            className="btn btn--primary btn--xs"
                            onClick={() => setCurIndex(baseQuestions.length)}
                          >
                            跳到强化第 1 题
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn--ghost btn--xs"
                          onClick={handleClearReinforcement}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          <span>清空强化</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Capturable Question + Options + User Answer Zone (excludes explanations & controls) */}
                  <div ref={questionCaptureRef} className="question-capture-zone">
                  {/* Question Meta Header */}
                  <header className="quiz-card-head">
                    <div className="badge-row">
                      {currentSlot.isReinforce && currentSlot.reinforceEntry && (
                        <span
                          className={
                            currentSlot.reinforceEntry.role === 'retry'
                              ? 'badge badge--reinf-retry'
                              : 'badge badge--reinf-rel'
                          }
                          title={currentSlot.reinforceEntry.reasons.join(' · ')}
                        >
                          <Zap size={11} aria-hidden="true" />
                          {currentSlot.reinforceEntry.role === 'retry' ? '原题重刷' : '同考点关联'} ·{' '}
                          {currentSlot.reinforceEntry.tag}
                        </span>
                      )}
                      <span className="badge badge--accent">{activeDeckInfo.title}</span>
                      <span className="badge num">第 {currentRound} 轮</span>
                      <span className="badge">{currentQ.type}</span>
                      <span className="badge num">
                        {currentComposedSlot
                          ? `${currentComposedSlot.slotLabel} · ${currentComposedSlot.points}分`
                          : currentQ.score}
                      </span>
                      {currentComposedSlot && (
                        <span className="badge badge--accent">
                          复习要点 · {currentComposedSlot.syllabusPoint}
                        </span>
                      )}
                      {currentQ.sourceLabel && <span className="badge">{currentQ.sourceLabel}</span>}
                      {formatSrsStatus(srsState[currentQ.dedupeKey]) && (
                        <span className="badge badge--warning num" data-capture-ignore="true">
                          <Clock size={11} aria-hidden="true" />
                          {formatSrsStatus(srsState[currentQ.dedupeKey])}
                        </span>
                      )}
                    </div>
                    <div className="btn-group" data-capture-ignore="true">
                      <button
                        type="button"
                        className={
                          captureStatus === 'copied'
                            ? 'btn btn--success btn--xs question-capture-btn'
                            : 'btn btn--secondary btn--xs question-capture-btn'
                        }
                        disabled={captureStatus === 'capturing'}
                        title="把当前题目、选项与我的作答截图复制到剪贴板（不含解析），可直接粘贴"
                        onClick={() => void handleCaptureCurrentQuestion()}
                      >
                        {captureStatus === 'capturing' ? (
                          <Loader2 size={14} className="spin-icon" aria-hidden="true" />
                        ) : captureStatus === 'copied' ? (
                          <Check size={14} aria-hidden="true" />
                        ) : (
                          <Camera size={14} aria-hidden="true" />
                        )}
                        <span>
                          {captureStatus === 'capturing'
                            ? '截图中…'
                            : captureStatus === 'copied'
                              ? '已复制图片'
                              : '截图复制'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={
                          practiceState.bookmarkedKeys[currentQ.dedupeKey]
                            ? 'icon-btn icon-btn--active'
                            : 'icon-btn'
                        }
                        aria-pressed={Boolean(practiceState.bookmarkedKeys[currentQ.dedupeKey])}
                        aria-label={
                          practiceState.bookmarkedKeys[currentQ.dedupeKey] ? '取消收藏本题' : '收藏本题'
                        }
                        title={
                          practiceState.bookmarkedKeys[currentQ.dedupeKey] ? '已收藏（点击取消）' : '收藏本题'
                        }
                        onClick={() => onToggleBookmark(currentQ.dedupeKey)}
                      >
                        <Star
                          size={17}
                          fill={
                            practiceState.bookmarkedKeys[currentQ.dedupeKey] ? 'currentColor' : 'none'
                          }
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="重做本题并重新乱序选项"
                        title="重做本题（重新乱序选项）"
                        onClick={handleResetCurrentQuestion}
                      >
                        <RotateCcw size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </header>

                  {/* Original Stem Card */}
                  <div className="role-card role-card--question">
                    <div className="role-card__meta">
                      <div className="badge-row">
                        <span className="badge badge--ink">
                          {currentSlot.isReinforce
                            ? `强化 +${safeIndex - baseQuestions.length + 1} / ${reinforceQueue.length}`
                            : `原题 · 第 ${safeIndex + 1} / ${baseQuestions.length} 题`}
                        </span>
                        {currentShuffled && (
                          <span className="badge" data-capture-ignore="true">
                            <Shuffle size={12} aria-hidden="true" />
                            {currentShuffled.isShuffled ? '选项已自动乱序' : '原卷选项顺序'}
                          </span>
                        )}
                      </div>
                      <span className="kbd-tip" data-capture-ignore="true">
                        快捷键：A–E / 1–5 作答 · Enter 确认/下一题 · ← / → 切题
                      </span>
                    </div>
                    <RichExamContent markdown={currentQ.stemMarkdown} />
                  </div>

                  {/* Errata Callout */}
                  {currentQ.errata && (
                    <div className="callout callout--warning">
                      <AlertTriangle size={16} className="callout__icon" aria-hidden="true" />
                      <div className="callout__body">
                        <strong>{currentQ.errata.tag}：</strong>
                        <RichInline text={currentQ.errata.note} />
                      </div>
                    </div>
                  )}

                  {!currentQ.chapterId && <DiagramRenderer type={currentQ.diagramType} />}

                  <QuestionPhysicsVisualizer
                    question={currentQ}
                    defaultOpen
                    showDerivationFlow={Boolean(
                      isReinforceSlot
                        ? retryLocal?.submitted || retryLocal?.showAns
                        : isFreshRedoSlot
                          ? false
                          : practiceState.submittedKeys[currentQ.dedupeKey] ||
                            showAnswerMap[currentQ.dedupeKey],
                    )}
                  />

                  {/* Selectable Option Cards (auto-shuffled per round/retry & isolated on reinforcement/redo) */}
                  {currentQ.options.length > 0 && currentShuffled && (() => {
                    const isMulti = currentQ.type === '多选题' || (currentQ.answerKeys?.length ?? 0) > 1;
                    const sel = isReinforceSlot
                      ? retryLocal?.selected ?? []
                      : isFreshRedoSlot && Boolean(practiceState.submittedKeys[currentQ.dedupeKey])
                        ? []
                        : practiceState.selectedOptions[currentQ.dedupeKey] ?? [];
                    const submitted = isReinforceSlot
                      ? Boolean(retryLocal?.submitted)
                      : isFreshRedoSlot
                        ? false
                        : Boolean(practiceState.submittedKeys[currentQ.dedupeKey]);
                    const gradeNow: 'ungraded' | 'correct' | 'wrong' = isReinforceSlot
                      ? !submitted || sel.length === 0 || !currentQ.answerKeys?.length
                        ? 'ungraded'
                        : isExactMatch(sel, currentQ.answerKeys)
                          ? 'correct'
                          : 'wrong'
                      : isFreshRedoSlot
                        ? 'ungraded'
                        : getGradeResult(currentQ, practiceState);
                    const showGraded =
                      submitted ||
                      (isReinforceSlot
                        ? Boolean(retryLocal?.showAns)
                        : Boolean(showAnswerMap[currentQ.dedupeKey]));
                    const selDisplayLabels = sel
                      .map((k) => currentShuffled.origToDisplay[k] ?? k)
                      .sort();
                    const answerDisplayLabels = (currentQ.answerKeys ?? [])
                      .map((k) => currentShuffled.origToDisplay[k] ?? k)
                      .sort();

                    return (
                      <div className="option-list" role="group" aria-label="题目选项">
                        {currentShuffled.entries.map(({ item: opt, originalKey, displayKey }) => {
                          const picked = sel.includes(originalKey);
                          const isKey = currentQ.answerKeys?.includes(originalKey) ?? false;
                          let cls = 'option-card';
                          if (submitted) cls += ' option-card--locked';
                          if (showGraded && isKey) cls += ' option-card--correct';
                          else if (showGraded && picked && !isKey) cls += ' option-card--wrong';
                          else if (picked) cls += ' option-card--selected';

                          return (
                            <button
                              key={`${originalKey}-${displayKey}`}
                              type="button"
                              className={cls}
                              disabled={submitted}
                              aria-pressed={picked}
                              onClick={() => handlePickOption(originalKey)}
                            >
                              <span className="option-card__bubble">{displayKey}</span>
                              <span className="option-card__text">
                                <RichInline text={opt.text} />
                              </span>
                              {showGraded && isKey && (
                                <span className="option-card__status option-card__status--ok">
                                  <CheckCircle2 size={18} aria-hidden="true" />
                                  <span className="visually-hidden">正确答案</span>
                                </span>
                              )}
                              {showGraded && picked && !isKey && (
                                <span className="option-card__status option-card__status--err">
                                  <XCircle size={18} aria-hidden="true" />
                                  <span className="visually-hidden">错误选项</span>
                                </span>
                              )}
                            </button>
                          );
                        })}

                        {submitted && (
                          <div className="option-lock-bar" role="status" data-capture-ignore="true">
                            <span
                              className={
                                gradeNow === 'correct'
                                  ? 'badge badge--success'
                                  : gradeNow === 'wrong'
                                    ? 'badge badge--error'
                                    : 'badge'
                              }
                            >
                              {isReinforceSlot
                                ? gradeNow === 'correct'
                                  ? `强化巩固答对！（你选了 ${selDisplayLabels.join('')} · 独立计分不改写原卷）`
                                  : gradeNow === 'wrong'
                                    ? `强化巩固仍错（你选 ${selDisplayLabels.join('')} · 正确 ${answerDisplayLabels.join('')} · 文末已再追加重刷）`
                                    : '强化题已提交'
                                : gradeNow === 'correct'
                                  ? isReviewRedoTab
                                    ? `错题重做答对！（你选了 ${selDisplayLabels.join('')} · 本题已消灭）`
                                    : `本轮已判对锁定（你选了 ${selDisplayLabels.join('')}）`
                                  : gradeNow === 'wrong'
                                    ? `本轮已判错锁定（你选 ${selDisplayLabels.join('')} · 正确 ${answerDisplayLabels.join('')}，已入错题本并触发强化追加）`
                                    : '本题本轮已提交锁定'}
                            </span>
                            <button
                              type="button"
                              className="btn btn--ghost btn--xs"
                              onClick={handleResetCurrentQuestion}
                            >
                              <RotateCcw size={13} aria-hidden="true" />
                              <span>重做本题（重新乱序）</span>
                            </button>
                          </div>
                        )}

                        {isMulti && !submitted && (quizRuleMode === 'instant' || isReinforceSlot || isReviewRedoTab) && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            style={{ alignSelf: 'flex-start' }}
                            data-capture-ignore="true"
                            disabled={sel.length === 0}
                            onClick={handleSubmitMulti}
                          >
                            提交多选答案（已选：{selDisplayLabels.join('') || '无'}）
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {/* Subjective / Fill-in-the-blank Input */}
                  {currentQ.options.length === 0 && (() => {
                    const subjRating = isReinforceSlot
                      ? retryLocal?.rating
                      : isFreshRedoSlot
                        ? undefined
                        : practiceState.selfRatings[currentQ.dedupeKey];
                    const subjNoteValue = isReinforceSlot
                      ? retryLocal?.note ?? ''
                      : practiceState.selfNotes[currentQ.dedupeKey] ?? '';
                    const subjShowAns = isReinforceSlot
                      ? Boolean(retryLocal?.showAns)
                      : Boolean(showAnswerMap[currentQ.dedupeKey]);
                    const subjHasNote = subjNoteValue.trim().length > 0;
                    const subjDone = isReinforceSlot
                      ? Boolean(subjRating) || Boolean(retryLocal?.submitted) || subjHasNote || subjShowAns
                      : !isFreshRedoSlot &&
                        (Boolean(subjRating) ||
                          Boolean(practiceState.doneKeys[currentQ.dedupeKey]) ||
                          Boolean(practiceState.submittedKeys[currentQ.dedupeKey]) ||
                          subjHasNote ||
                          subjShowAns);
                    return (
                      <div className="practice-draft-wrap">
                        <div className="practice-draft-head" data-capture-ignore="true">
                          <span className="section-hint">
                            {isReinforceSlot
                              ? '强化巩固草稿区（自评不会覆盖原卷历史记录）'
                              : isFreshRedoSlot
                                ? '错题重做草稿区（重新回忆作答后点下方自评掌握度）'
                                : '主观题作答区（输入即自动在右侧答题卡标注「✎ 已作答」）'}
                          </span>
                          {subjRating === 'mastered' ? (
                            <span className="badge badge--success">✓ 已掌握（答题卡已标绿）</span>
                          ) : subjRating === 'fuzzy' ? (
                            <span className="badge badge--warning">~ 有点模糊（答题卡已标黄）</span>
                          ) : subjRating === 'missed' ? (
                            <span className="badge badge--error">✕ 不会（已标红并入错题本）</span>
                          ) : subjDone ? (
                            <span className="badge badge--accent">✎ 已作答（答题卡已标灰 · 可点下方自评）</span>
                          ) : null}
                        </div>
                        <textarea
                          className="textarea"
                          rows={3}
                          placeholder="可写下你的填空答案或解题步骤，再点「查看标准答案与解析」自评掌握度…"
                          value={subjNoteValue}
                          onChange={(e) => {
                            if (isReinforceSlot) {
                              const val = e.target.value;
                              updateReinforceAttempts((prev) => ({
                                ...prev,
                                [currentSlot.uid]: {
                                  ...(prev[currentSlot.uid] ?? { selected: [], submitted: false }),
                                  note: val,
                                },
                              }));
                            } else {
                              onUpdateSelfNote(currentQ.dedupeKey, e.target.value);
                            }
                          }}
                        />
                        <div className="practice-draft-actions" data-capture-ignore="true">
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => {
                              const willOpen = !subjShowAns;
                              if (isReinforceSlot) {
                                updateReinforceAttempts((prev) => ({
                                  ...prev,
                                  [currentSlot.uid]: {
                                    ...(prev[currentSlot.uid] ?? { selected: [], submitted: false }),
                                    showAns: willOpen,
                                    submitted: willOpen ? true : Boolean(prev[currentSlot.uid]?.submitted),
                                  },
                                }));
                              } else {
                                setShowAnswerMap((m) => ({
                                  ...m,
                                  [currentQ.dedupeKey]: willOpen,
                                }));
                                if (willOpen) {
                                  onMarkSubjectiveDone(currentQ.dedupeKey);
                                }
                              }
                            }}
                          >
                            <Eye size={14} aria-hidden="true" />
                            <span>{subjShowAns ? '隐藏标准答案' : '查看标准答案与解析'}</span>
                          </button>
                          <div className="btn-group">
                            {(['mastered', 'fuzzy', 'missed'] as SelfRating[]).map((r) => (
                              <button
                                key={r}
                                type="button"
                                className={subjRating === r ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                                onClick={() => handleRateSubjective(r)}
                              >
                                {RATING_LABELS[r]}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Composed 100-Point Subjective Score Picker (填空 / 计算 / 简答) */}
                        {bankTab === 'compose' && currentComposedSlot && composedPaper && (
                          <div className="calc-score-picker" role="group" aria-label="本题百分制自评分" data-capture-ignore="true">
                            <span className="calc-score-picker__label num">
                              {currentComposedSlot.slotLabel}自评（满分 {currentComposedSlot.points} 分）：
                            </span>
                            {getComposedScoreSteps(currentComposedSlot.section).map((pts) => {
                              const scoreKey = `${composedPaper.seed}:${currentQ.dedupeKey}`;
                              const active = composedScores[scoreKey] === pts;
                              return (
                                <button
                                  key={pts}
                                  type="button"
                                  className={active ? 'chip chip--active chip--sm num' : 'chip chip--sm num'}
                                  aria-pressed={active}
                                  onClick={() => handleComposedScorePick(currentQ, currentComposedSlot, pts)}
                                >
                                  {pts} 分
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  </div>

                  {/* Peek Answer Ghost Button */}
                  {currentQ.options.length > 0 &&
                    !(isReinforceSlot
                      ? retryLocal?.submitted
                      : !isFreshRedoSlot && practiceState.submittedKeys[currentQ.dedupeKey]) &&
                    !(isReinforceSlot ? retryLocal?.showAns : showAnswerMap[currentQ.dedupeKey]) && (
                      <div>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => {
                            if (isReinforceSlot) {
                              updateReinforceAttempts((prev) => ({
                                ...prev,
                                [currentSlot.uid]: {
                                  ...(prev[currentSlot.uid] ?? { selected: [], submitted: false }),
                                  showAns: true,
                                },
                              }));
                            } else {
                              setShowAnswerMap((m) => ({ ...m, [currentQ.dedupeKey]: true }));
                            }
                          }}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>提前偷看解析</span>
                        </button>
                      </div>
                    )}

                  {/* Revealed Answer & Explanation + Embedded Textbook/PPT Folio Cards */}
                  {(isReinforceSlot
                    ? Boolean(retryLocal?.showAns) ||
                      (currentQ.options.length > 0 && Boolean(retryLocal?.submitted))
                    : Boolean(showAnswerMap[currentQ.dedupeKey]) ||
                      (!isFreshRedoSlot &&
                        currentQ.options.length > 0 &&
                        Boolean(practiceState.submittedKeys[currentQ.dedupeKey]))) && (() => {
                    const isOfficial = Boolean(currentQ.isRealExam);
                    const smartKw = extractSmartPhysicsKeyword(currentQ);
                    return (
                      <div
                        className={
                          isOfficial ? 'role-card role-card--answer' : 'role-card role-card--guide'
                        }
                      >
                        <div className="role-card__meta answer-meta-row">
                          <div className="badge-row">
                            <span className={isOfficial ? 'badge badge--success' : 'badge badge--accent'}>
                              {isOfficial ? '真题参考答案与详解' : '标准答案与辅导解析'}
                            </span>
                            {currentShuffled?.isShuffled && currentQ.answerKeys && currentQ.answerKeys.length > 0 && (
                              <span className="badge badge--success num">
                                本轮对应正确选项：
                                {currentQ.answerKeys
                                  .map((k) => currentShuffled.origToDisplay[k] ?? k)
                                  .sort()
                                  .join('')}
                                （原卷 {currentQ.answerKeys.join('')}）
                              </span>
                            )}
                          </div>
                          <div className="btn-group">
                            <button
                              type="button"
                              className="btn btn--ghost btn--xs"
                              title={`在全文检索中搜索「${smartKw}」`}
                              onClick={() => onJumpToReaderSearch(smartKw)}
                            >
                              <Search size={12} aria-hidden="true" />
                              <span>搜「{smartKw}」</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn--secondary btn--xs"
                              title="复制包含题干、选项与参考解析的结构化 AI 精讲提问词"
                              onClick={() => void handleCopyAiPrompt(currentQ)}
                            >
                              <Copy size={12} aria-hidden="true" />
                              <span>复制精讲提问词</span>
                            </button>
                          </div>
                        </div>
                        <RichExamContent markdown={currentQ.answerMarkdown} />

                        {/* Feature 3: Embedded Golden-Orange Textbook/PPT Highlight Folio Cards */}
                        <AnswerFolioCards
                          items={currentFolioItems}
                          scopeId={`${activeDeckInfo.deckId}-${currentSlot.uid}`}
                          checkedIds={checkedIds}
                          customNotes={customNotes}
                          onToggleChecked={onToggleChecked}
                          onUpdateCustomNote={onUpdateCustomNote}
                          onOpenContext={onOpenContext}
                          onOpenPptRef={onOpenPptRef}
                          onCopied={showToast}
                          onNextQuestion={
                            safeIndex < displaySlots.length - 1
                              ? () => setCurIndex((i) => Math.min(displaySlots.length - 1, i + 1))
                              : undefined
                          }
                        />
                      </div>
                    );
                  })()}

                  {/* Source Chips & Deep Walkthrough Link */}
                  {(currentQ.sourcePdf ||
                    (currentQ.pptAnchors?.length ?? 0) > 0 ||
                    currentQ.anchors.length > 0 ||
                    currentQ.relatedProblemId) && (
                    <div className="source-chip-row">
                      <span className="source-chip-row__label">溯源：</span>
                      {currentQ.sourcePdf && (
                        <button
                          type="button"
                          className="source-chip source-chip--muted"
                          onClick={() =>
                            onOpenPdf({
                              kind: 'pdf',
                              pdfUrl: currentQ.sourcePdf!.pdfUrl,
                              title: currentQ.sourceLabel ?? currentQ.sourcePdf!.docFile,
                              subtitle: currentQ.sourcePdf!.docFile,
                              pageNum: currentQ.sourcePdf!.pageNum,
                              totalPages: currentQ.sourcePdf!.totalPages,
                            })
                          }
                        >
                          <FileText size={13} aria-hidden="true" />
                          <span>原卷 PDF P{currentQ.sourcePdf.pageNum}</span>
                        </button>
                      )}
                      {currentQ.pptAnchors?.slice(0, 1).map((pa) => (
                        <button
                          key={pa.pptId}
                          type="button"
                          className="source-chip"
                          onClick={() => onOpenPptRef(pa.docFile, pa.slideNum)}
                        >
                          <Presentation size={13} aria-hidden="true" />
                          <span>
                            PPT {pa.title.slice(0, 14)}（P{pa.slideNum}）
                          </span>
                        </button>
                      ))}
                      {currentQ.anchors
                        .filter(
                          (a) =>
                            !(currentQ.pptAnchors ?? []).some(
                              (pa) => pa.pptId === a.corpusId,
                            ),
                        )
                        .slice(0, 1)
                        .map((a) => {
                          const isPpt = a.corpusId.startsWith('ppt-');
                          return (
                            <button
                              key={a.corpusId}
                              type="button"
                              className="source-chip source-chip--muted"
                              onClick={() => onOpenContext(a.corpusId)}
                            >
                              {isPpt ? (
                                <Presentation size={13} aria-hidden="true" />
                              ) : (
                                <BookOpen size={13} aria-hidden="true" />
                              )}
                              <span>
                                {isPpt ? '延伸 PPT' : '教材'} {a.section.slice(0, 14)} {a.page}
                              </span>
                            </button>
                          );
                        })}
                      {currentQ.relatedProblemId && (
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={() => onJumpToDeepProblem(currentQ.relatedProblemId!)}
                        >
                          <ClipboardCheck size={13} aria-hidden="true" />
                          <span>打开本题深度精讲</span>
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Per-question Attempt History (Anti-Spoiler: hidden before grading unless explicitly expanded) */}
                  {(practiceState.attemptHistory[currentQ.dedupeKey]?.length ?? 0) > 0 && (() => {
                    const isRevealedNow = isReinforceSlot
                      ? Boolean(retryLocal?.showAns) ||
                        (currentQ.options.length > 0 && Boolean(retryLocal?.submitted)) ||
                        Boolean(retryLocal?.rating) ||
                        Boolean(revealedHistoryKeys[currentSlot.uid])
                      : Boolean(showAnswerMap[currentQ.dedupeKey]) ||
                        (!isFreshRedoSlot &&
                          ((currentQ.options.length > 0 &&
                            Boolean(practiceState.submittedKeys[currentQ.dedupeKey])) ||
                            Boolean(practiceState.selfRatings[currentQ.dedupeKey]))) ||
                        Boolean(revealedHistoryKeys[currentSlot.uid]);
                    const histList = practiceState.attemptHistory[currentQ.dedupeKey];

                    if (!isRevealedNow) {
                      return (
                        <div className="history-box history-box--spoiler-guard">
                          <span className="badge">
                            <History size={12} aria-hidden="true" />
                            历史曾作答 {histList.length} 次（作答后显示详情，防剧透）
                          </span>
                          <button
                            type="button"
                            className="btn btn--ghost btn--xs"
                            onClick={() =>
                              setRevealedHistoryKeys((prev) => ({
                                ...prev,
                                [currentSlot.uid]: true,
                              }))
                            }
                          >
                            <Eye size={12} aria-hidden="true" />
                            <span>展开历史记录</span>
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div className="history-box">
                        <span className="badge">
                          <History size={12} aria-hidden="true" />
                          历史作答 {histList.length} 次
                        </span>
                        <ul className="attempt-list">
                          {histList.slice(0, 5).map((h, i) => (
                            <li key={i} className="attempt-list__row">
                              <span className="attempt-list__time num">{formatTime(h.ts)}</span>
                              <span className="badge badge--xs num">第 {h.round} 轮</span>
                              {h.selected && (
                                <span
                                  className={
                                    h.isCorrect ? 'badge badge--xs badge--success' : 'badge badge--xs badge--error'
                                  }
                                >
                                  选 {h.selected.join('')} · {h.isCorrect ? '✓' : '✕'}
                                </span>
                              )}
                              {h.selfRating && (
                                <span className="badge badge--xs">{RATING_LABELS[h.selfRating]}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}

                  {/* Desktop Prev / Smart Next Footer */}
                  <footer className="quiz-nav-footer">
                    <button
                      type="button"
                      className="btn btn--secondary"
                      disabled={safeIndex <= 0}
                      onClick={() => setCurIndex((i) => Math.max(0, i - 1))}
                    >
                      <ArrowLeft size={15} aria-hidden="true" />
                      <span>上一题</span>
                    </button>
                    <span className="pager-count num">
                      {safeIndex + 1} / {displaySlots.length}
                    </span>
                    {safeIndex < displaySlots.length - 1 ? (
                      <button
                        type="button"
                        className="btn btn--primary"
                        onClick={() => setCurIndex((i) => Math.min(displaySlots.length - 1, i + 1))}
                      >
                        <span>下一题</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    ) : !lastSubmission ? (
                      <button
                        type="button"
                        className="btn btn--primary"
                        onClick={handleSubmitRoundNow}
                      >
                        <Send size={15} aria-hidden="true" />
                        <span>交卷核对全卷</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--primary"
                        onClick={handleStartNewRoundNow}
                      >
                        <Play size={15} aria-hidden="true" />
                        <span>开启第 {currentRound + 1} 轮</span>
                      </button>
                    )}
                  </footer>
                </section>
              )}

              {/* Desktop Sticky Right Rail */}
              <aside className="quiz-rail desktop-only-rail" aria-label="本轮题号答题卡">
                {renderAnswerSheet()}
              </aside>

              {/* Mobile Sticky Bottom Bar + Sheet */}
              <div className="mobile-quiz-bar">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  disabled={safeIndex <= 0}
                  onClick={() => setCurIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>上一题</span>
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setMobileSheetOpen(true)}
                >
                  <Grid2x2 size={15} aria-hidden="true" />
                  <span className="num">
                    {safeIndex + 1} / {displaySlots.length} · 答题卡
                  </span>
                </button>
                {safeIndex < displaySlots.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => setCurIndex((i) => Math.min(displaySlots.length - 1, i + 1))}
                  >
                    <span>下一题</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                ) : !lastSubmission ? (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={handleSubmitRoundNow}
                  >
                    <Send size={14} aria-hidden="true" />
                    <span>交卷核对</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={handleStartNewRoundNow}
                  >
                    <Play size={14} aria-hidden="true" />
                    <span>新一轮</span>
                  </button>
                )}
              </div>

              <MobileSheet
                open={mobileSheetOpen}
                title={`答题卡（${displaySlots.length} 题）`}
                variant="sheet"
                onClose={() => setMobileSheetOpen(false)}
              >
                {renderAnswerSheet(() => setMobileSheetOpen(false))}
              </MobileSheet>
            </div>
          )}
        </>
      )}

      {/* Mode E: Full Bank Search & Browse */}
      {bankTab === 'browse' && (
        <div className="browse-section">
          <div className="toolbar-row">
            <ScrollStrip role="group" ariaLabel="按章节筛选题库" className="toolbar-row__strip">
              <button
                type="button"
                className={browseChapter === 'all' ? 'chip chip--active' : 'chip'}
                aria-pressed={browseChapter === 'all'}
                onClick={() => {
                  setBrowseChapter('all');
                  setBrowsePage(1);
                }}
              >
                全部章节
              </button>
              {chapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  className={browseChapter === ch.id ? 'chip chip--active' : 'chip'}
                  aria-pressed={browseChapter === ch.id}
                  onClick={() => {
                    setBrowseChapter(ch.id);
                    setBrowsePage(1);
                  }}
                >
                  第{ch.num}章
                </button>
              ))}
            </ScrollStrip>

            <div className="toolbar-row__right">
              <select
                className="select-input"
                aria-label="按题型筛选"
                value={browseType}
                onChange={(e) => {
                  setBrowseType(e.target.value as 'all' | MockQuestionType);
                  setBrowsePage(1);
                }}
              >
                <option value="all">全部题型</option>
                <option value="单选题">单选题</option>
                <option value="多选题">多选题</option>
                <option value="判断题">判断题</option>
                <option value="填空题">填空题</option>
                <option value="问答题">问答题</option>
              </select>

              <div className="search-field" style={{ width: '230px' }}>
                <Search size={14} className="search-field__icon" aria-hidden="true" />
                <input
                  type="search"
                  className="search-field__input"
                  placeholder="搜题干或答案关键词…"
                  value={browseQuery}
                  onChange={(e) => {
                    setBrowseQuery(e.target.value);
                    setBrowsePage(1);
                  }}
                />
                {browseQuery && (
                  <button
                    type="button"
                    className="icon-btn icon-btn--xs"
                    aria-label="清空搜索"
                    onClick={() => {
                      setBrowseQuery('');
                      setBrowsePage(1);
                    }}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Extra Browse Filter Chips */}
          <div className="browse-extra-filters" role="group" aria-label="快捷过滤条件">
            <span className="browse-extra-filters__label">
              <Filter size={13} aria-hidden="true" />
              <span>快捷筛选：</span>
            </span>
            <button
              type="button"
              className={browseOnlyDiagram ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              aria-pressed={browseOnlyDiagram}
              onClick={() => {
                setBrowseOnlyDiagram((v) => !v);
                setBrowsePage(1);
              }}
            >
              仅看带图题
            </button>
            <button
              type="button"
              className={browseOnlyRealExam ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              aria-pressed={browseOnlyRealExam}
              onClick={() => {
                setBrowseOnlyRealExam((v) => !v);
                setBrowsePage(1);
              }}
            >
              仅看广工真题
            </button>
            <button
              type="button"
              className={browseOnlyWrong ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              aria-pressed={browseOnlyWrong}
              onClick={() => {
                setBrowseOnlyWrong((v) => !v);
                setBrowsePage(1);
              }}
            >
              仅看错题（{wrongQuestions.length}）
            </button>
            <button
              type="button"
              className={browseOnlyBookmarked ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              aria-pressed={browseOnlyBookmarked}
              onClick={() => {
                setBrowseOnlyBookmarked((v) => !v);
                setBrowsePage(1);
              }}
            >
              仅看收藏（{bookmarkedQuestions.length}）
            </button>
            <button
              type="button"
              className={browseDedupe ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              aria-pressed={browseDedupe}
              onClick={() => {
                setBrowseDedupe((v) => !v);
                setBrowsePage(1);
              }}
            >
              去重视图
            </button>
          </div>

          {browseExpanded.availableAliases.length > 0 && (
            <div className="smart-alias-hint" style={{ marginBottom: 'var(--space-3)' }}>
              {browseExactOnly ? (
                <span>已开启「仅搜原词」（未展开同义词）</span>
              ) : (
                <>
                  <span>已启用同义词扩展（优先匹配全称）：</span>
                  {browseExpanded.expandedAliases.slice(0, 4).map((al) => (
                    <span key={al} className="badge badge--accent badge--xs">
                      {al}
                    </span>
                  ))}
                </>
              )}
              <button
                type="button"
                className={browseExactOnly ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                aria-pressed={browseExactOnly}
                onClick={() => {
                  setBrowseExactOnly((v) => !v);
                  setBrowsePage(1);
                }}
              >
                {browseExactOnly ? '恢复同义词扩展' : '仅搜原词'}
              </button>
            </div>
          )}

          <div className="results-summary-bar">
            <span className="badge num">
              <List size={13} aria-hidden="true" />
              匹配 {browseList.length} 题 · 第 {browsePage} /{' '}
              {Math.max(1, Math.ceil(browseList.length / 20))} 页
            </span>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={browsePage <= 1}
                onClick={() => setBrowsePage((p) => p - 1)}
              >
                上一页
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={browsePage >= Math.ceil(browseList.length / 20)}
                onClick={() => setBrowsePage((p) => p + 1)}
              >
                下一页
              </button>
            </div>
          </div>

          {browseList.length === 0 ? (
            <EmptyState
              icon={<Bookmark size={22} />}
              title="没有找到匹配的题目"
              description="试试清空关键词或放宽章节与题型条件。"
              action={
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => {
                    setBrowseChapter('all');
                    setBrowseType('all');
                    setBrowseQuery('');
                    setBrowseOnlyDiagram(false);
                    setBrowseOnlyRealExam(false);
                    setBrowseOnlyWrong(false);
                    setBrowseOnlyBookmarked(false);
                    setBrowseDedupe(false);
                    setBrowsePage(1);
                  }}
                >
                  重置筛选
                </button>
              }
            />
          ) : (
            <div className="result-stack">
              {browseList.slice((browsePage - 1) * 20, browsePage * 20).map((q) => {
                const bStatus = browseCaptureStatus[q.id];
                const bSelected = practiceState.selectedOptions[q.dedupeKey] ?? [];
                const bNote = (practiceState.selfNotes[q.dedupeKey] ?? '').trim();
                return (
                  <article key={q.id} className="result-card">
                    <div className="browse-capture-zone">
                      <div className="result-card__head">
                        <div className="badge-row">
                          <span className="badge badge--accent num">{q.id}</span>
                          <span className="badge">{q.type}</span>
                          <span className="badge">{q.sourceLabel}</span>
                          {q.answerKeys && (
                            <span className="badge badge--success" data-capture-ignore="true">
                              标答 {q.answerKeys.join('')}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          className={
                            bStatus === 'copied'
                              ? 'btn btn--success btn--xs question-capture-btn'
                              : 'btn btn--secondary btn--xs question-capture-btn'
                          }
                          data-capture-ignore="true"
                          disabled={bStatus === 'capturing'}
                          title="截图复制本题题干、选项与我的作答（不含解析）"
                          onClick={(e) => void handleCaptureBrowseQuestion(q, e.currentTarget)}
                        >
                          {bStatus === 'capturing' ? (
                            <Loader2 size={13} className="spin-icon" aria-hidden="true" />
                          ) : bStatus === 'copied' ? (
                            <Check size={13} aria-hidden="true" />
                          ) : (
                            <Camera size={13} aria-hidden="true" />
                          )}
                          <span>
                            {bStatus === 'capturing'
                              ? '截图中…'
                              : bStatus === 'copied'
                                ? '已复制图片'
                                : '截图复制'}
                          </span>
                        </button>
                      </div>
                      <RichExamContent markdown={q.stemMarkdown} />
                      <DiagramRenderer type={q.diagramType} />
                      <QuestionPhysicsVisualizer
                        question={q}
                        defaultOpen={false}
                        showDerivationFlow
                      />
                      {q.options.length > 0 && (
                        <div className="browse-opts">
                          {q.options.map((o) => (
                            <span
                              key={o.key}
                              className={
                                bSelected.includes(o.key)
                                  ? 'browse-opt-pill browse-opt-pill--selected'
                                  : 'browse-opt-pill'
                              }
                            >
                              <strong>{o.key}.</strong> <RichInline text={o.text} />
                            </span>
                          ))}
                        </div>
                      )}
                      {q.options.length === 0 && bNote && (
                        <div className="capture-only-block">
                          <div className="capture-draft-readonly">
                            <div className="capture-draft-readonly__label">我的作答</div>
                            <div className="capture-draft-readonly__text">{bNote}</div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="role-card role-card--guide" style={{ marginTop: 'var(--space-2)' }}>
                      <RichExamContent markdown={q.answerMarkdown} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
