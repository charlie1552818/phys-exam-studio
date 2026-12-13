import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardList,
  Compass,
  Download,
  Eye,
  EyeOff,
  Flame,
  Layers,
  MessageSquareQuote,
  Printer,
  RotateCcw,
  Scale,
  Search,
  Sparkles,
  Table2,
  X,
  Zap,
} from 'lucide-react';
import type { Chapter } from '../types';
import {
  ALL_CRAM_ITEM_IDS,
  CRAM_COMPARE_TABLES,
  CRAM_CONCLUSIONS,
  CRAM_CONSTANTS,
  CRAM_ESSAYS,
  CRAM_FORMULAS,
  CRAM_SECTIONS,
  CRAM_TEMPLATES,
  CRAM_TRAPS,
  CRAM_TRIGGERS,
  exportCramSheetMarkdown,
  type CramChapterId,
  type CramSectionKey,
} from '../data/examCramData';
import { expandSearchQuery, scoreSmartText } from '../utils/smartSearch';
import { RichInline } from './RichExamContent';
import { EmptyState, ScrollStrip, ToastNotice, ToggleSwitch, UsageTipPopover } from './UiPrimitives';

const CRAM_STORAGE_KEY = 'phys-exam-studio-cram-mastered-v1';

function loadCramMastered(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(CRAM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, boolean>;
  } catch {
    return {};
  }
}

interface ExamCramHubProps {
  chapters: Chapter[];
  onJumpToChapterCards: (chapterId: string) => void;
  onJumpToChapterQuiz: (chapterId: string) => void;
  onJumpToComposeExam: () => void;
}

export function ExamCramHub({
  chapters,
  onJumpToChapterCards,
  onJumpToChapterQuiz,
  onJumpToComposeExam,
}: ExamCramHubProps) {
  const [section, setSection] = useState<CramSectionKey>('all');
  const [chapterFilter, setChapterFilter] = useState<CramChapterId>('all');
  const [query, setQuery] = useState<string>('');
  const [onlyUnmastered, setOnlyUnmastered] = useState<boolean>(false);
  const [recallMode, setRecallMode] = useState<boolean>(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>(() =>
    loadCramMastered(),
  );
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2200);
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(CRAM_STORAGE_KEY, JSON.stringify(masteredIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [masteredIds]);

  const expanded = useMemo(() => expandSearchQuery(query), [query]);

  const toggleMastered = (id: string) => {
    setMasteredIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleReveal = (id: string) => {
    if (!recallMode) return;
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isMasked = (id: string): boolean => recallMode && !revealedIds[id];

  const masteredTotal = useMemo(
    () => ALL_CRAM_ITEM_IDS.filter((id) => Boolean(masteredIds[id])).length,
    [masteredIds],
  );
  const totalCount = ALL_CRAM_ITEM_IDS.length;
  const masteryPct = totalCount > 0 ? Math.round((masteredTotal / totalCount) * 100) : 0;

  const matchCommon = (id: string, itemChapter: CramChapterId, text: string): boolean => {
    if (chapterFilter !== 'all' && itemChapter !== 'all' && itemChapter !== chapterFilter) {
      return false;
    }
    if (onlyUnmastered && masteredIds[id]) return false;
    if (!query.trim()) return true;
    return scoreSmartText(text, expanded) > 0;
  };

  const filteredFormulas = useMemo(
    () =>
      CRAM_FORMULAS.filter((f) =>
        matchCommon(f.id, f.chapterId, `${f.name} ${f.formula} ${f.condition} ${f.memoryTip} ${f.freqTag} ${f.chapterId}`),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapterFilter, onlyUnmastered, masteredIds, query, expanded],
  );

  const filteredConstants = useMemo(
    () =>
      CRAM_CONSTANTS.filter((c) =>
        matchCommon(c.id, c.chapterId, `${c.symbol} ${c.name} ${c.value} ${c.shortcut} ${c.group} ${c.chapterId}`),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapterFilter, onlyUnmastered, masteredIds, query, expanded],
  );

  const filteredConclusions = useMemo(
    () =>
      CRAM_CONCLUSIONS.filter((c) =>
        matchCommon(c.id, c.chapterId, `${c.title} ${c.scenario} ${c.result} ${c.trap} ${c.sourceTag} ${c.chapterId}`),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapterFilter, onlyUnmastered, masteredIds, query, expanded],
  );

  const filteredTables = useMemo(
    () =>
      CRAM_COMPARE_TABLES.filter((t) =>
        matchCommon(
          t.id,
          t.chapterId,
          `${t.title} ${t.subtitle} ${t.columns.join(' ')} ${t.rows.flat().join(' ')} ${t.takeaway}`,
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapterFilter, onlyUnmastered, masteredIds, query, expanded],
  );

  const filteredTemplates = useMemo(
    () =>
      CRAM_TEMPLATES.filter((t) =>
        matchCommon(
          t.id,
          t.chapterId,
          `${t.title} ${t.examSlot} ${t.prototype} ${t.steps.join(' ')} ${t.mustWriteEquations} ${t.deductionTraps}`,
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapterFilter, onlyUnmastered, masteredIds, query, expanded],
  );

  const filteredEssays = useMemo(
    () =>
      CRAM_ESSAYS.filter((e) =>
        matchCommon(
          e.id,
          e.chapterId,
          `${e.question} ${e.examSlot} ${e.keyPoints.map((k) => `${k.lead} ${k.body}`).join(' ')} ${e.mnemonic}`,
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapterFilter, onlyUnmastered, masteredIds, query, expanded],
  );

  const filteredTriggers = useMemo(
    () =>
      CRAM_TRIGGERS.filter((t) =>
        matchCommon(t.id, t.chapterId, `${t.cue} ${t.action} ${t.formula} ${t.watchOut} ${t.chapterId}`),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapterFilter, onlyUnmastered, masteredIds, query, expanded],
  );

  const filteredTraps = useMemo(
    () =>
      CRAM_TRAPS.filter((t) =>
        matchCommon(t.id, t.chapterId, `${t.title} ${t.wrongWay} ${t.rightWay} ${t.why} ${t.chapterId}`),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapterFilter, onlyUnmastered, masteredIds, query, expanded],
  );

  const sectionCounts: Record<CramSectionKey, number> = {
    all:
      filteredFormulas.length +
      filteredConstants.length +
      filteredConclusions.length +
      filteredTables.length +
      filteredTemplates.length +
      filteredEssays.length +
      filteredTriggers.length +
      filteredTraps.length,
    formulas: filteredFormulas.length,
    constants: filteredConstants.length,
    conclusions: filteredConclusions.length,
    qualitative: filteredTables.length,
    templates: filteredTemplates.length,
    essays: filteredEssays.length,
    triggers: filteredTriggers.length,
    traps: filteredTraps.length,
  };

  const showBlock = (key: Exclude<CramSectionKey, 'all'>) =>
    (section === 'all' || section === key) && sectionCounts[key] > 0;

  const totalVisible = section === 'all' ? sectionCounts.all : sectionCounts[section];

  const handleExportMd = () => {
    const md = exportCramSheetMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `大学物理A2_考前必背高回报速记宝典_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出考前必背高回报速记手册（Markdown）');
  };

  const handlePrint = () => {
    if (recallMode) {
      setRecallMode(false);
      window.setTimeout(() => window.print(), 80);
    } else {
      window.print();
    }
  };

  const chapterLabelOf = (chId: CramChapterId): string => {
    if (chId === 'all') return '全书通用';
    const found = chapters.find((c) => c.id === chId);
    return found ? `第${found.num}章` : chId.toUpperCase();
  };

  const renderCheckPill = (id: string) => {
    const done = Boolean(masteredIds[id]);
    return (
      <button
        type="button"
        className={done ? 'cram-check-btn cram-check-btn--done' : 'cram-check-btn'}
        aria-pressed={done}
        onClick={(e) => {
          e.stopPropagation();
          toggleMastered(id);
        }}
      >
        <Check size={12} aria-hidden="true" />
        <span>{done ? '已背牢' : '标为已背'}</span>
      </button>
    );
  };

  const renderMaskBox = (id: string, label: string, content: React.ReactNode) => {
    const masked = isMasked(id);
    if (!masked) {
      return (
        <div
          className={recallMode ? 'cram-reveal-box cram-reveal-box--open' : 'cram-reveal-box'}
          onClick={() => toggleReveal(id)}
          title={recallMode ? '点击重新遮盖自测' : undefined}
        >
          {content}
        </div>
      );
    }
    return (
      <button
        type="button"
        className="cram-mask-btn no-print-mask"
        onClick={() => toggleReveal(id)}
      >
        <Eye size={14} aria-hidden="true" />
        <span>先在脑中默背「{label}」，点击揭晓核对</span>
      </button>
    );
  };

  return (
    <div className="cram-page">
      <ToastNotice message={toastMsg} />

      {/* Print-Only Header */}
      <header className="print-only-header" aria-hidden="true">
        <h1>广工《大学物理 A(2)》考前必背高回报速记宝典（第 11–17 章）</h1>
        <p>核心公式 · 常数单位换算 · 选填秒杀二级结论 · 定性对照大表 · 第 21–23 题大题模板 · 第 24–25 题简答话术 · 审题套路 · 高频避坑</p>
      </header>

      {/* Page Header */}
      <header className="page-header no-print">
        <div className="page-header__main">
          <div className="badge-row" style={{ marginBottom: '6px' }}>
            <span className="badge badge--ink">
              <Flame size={12} aria-hidden="true" />
              考前 48 小时最高 ROI 板块
            </span>
            <span className="badge badge--accent num">共 {totalCount} 条必背干货</span>
          </div>
          <h1>考前必背 · 高回报速记宝典</h1>
          <p className="page-header__sub">
            把广工《大学物理 A(2)》死记硬背回报率最高的核心公式、物理常数/SI 单位/心算换算、选填秒杀二级结论、定性对照大表、第 21–23 题计算采分模板、第 24–25 题简答满分话术、审题条件反射套路与正负号坑点全部打包在一处。
          </p>
        </div>
        <div className="page-header__meta">
          <button type="button" className="btn btn--primary btn--sm" onClick={onJumpToComposeExam}>
            <Zap size={14} aria-hidden="true" />
            <span>背完去做 100 分模考</span>
          </button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={handlePrint}>
            <Printer size={14} aria-hidden="true" />
            <span>打印 A4 速背纸</span>
          </button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={handleExportMd}>
            <Download size={14} aria-hidden="true" />
            <span>导出 Markdown</span>
          </button>
          <UsageTipPopover
            summary="开启「遮盖自测背诵模式」可隐藏所有公式、二级结论、简答话术与审题套路，先凭记忆默背再点击揭晓；点击每条「标为已背」自动保存进度，配合「仅看未背牢」逐条清零。"
          />
        </div>
      </header>

      {/* Mastery & Recall Control Console */}
      <section className="cram-console no-print" aria-label="考前必背进度与自测控制栏">
        <div className="cram-console__top">
          <div className="cram-progress-wrap">
            <div className="cram-progress-head">
              <span className="cram-progress-title">
                <CheckCircle2 size={15} aria-hidden="true" />
                <strong>考前背诵掌握进度</strong>
              </span>
              <span className="badge badge--accent num">
                已背牢 {masteredTotal} / {totalCount}（{masteryPct}%）
              </span>
            </div>
            <div className="mini-progress mini-progress--md">
              <span className="mini-progress__fill" style={{ width: `${masteryPct}%` }} />
            </div>
          </div>

          <div className="cram-console__switches">
            <div className={recallMode ? 'cram-recall-pill cram-recall-pill--on' : 'cram-recall-pill'}>
              <ToggleSwitch
                id="cram-recall-switch"
                checked={recallMode}
                onChange={(next) => {
                  setRecallMode(next);
                  setRevealedIds({});
                  showToast(
                    next
                      ? '已开启遮盖自测模式：先默背再点击任意卡片揭晓'
                      : '已切回全览速读模式',
                  );
                }}
                label="遮盖自测背诵"
              />
              {recallMode && (
                <button
                  type="button"
                  className="btn btn--ghost btn--xs"
                  onClick={() => {
                    const anyHidden = ALL_CRAM_ITEM_IDS.some((id) => !revealedIds[id]);
                    if (anyHidden) {
                      const allOpen: Record<string, boolean> = {};
                      ALL_CRAM_ITEM_IDS.forEach((id) => {
                        allOpen[id] = true;
                      });
                      setRevealedIds(allOpen);
                    } else {
                      setRevealedIds({});
                    }
                  }}
                >
                  {ALL_CRAM_ITEM_IDS.some((id) => !revealedIds[id]) ? (
                    <>
                      <Eye size={12} aria-hidden="true" />
                      <span>全部揭晓</span>
                    </>
                  ) : (
                    <>
                      <EyeOff size={12} aria-hidden="true" />
                      <span>重新全部遮盖</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <ToggleSwitch
              id="cram-unmastered-switch"
              checked={onlyUnmastered}
              onChange={setOnlyUnmastered}
              label="仅看未背牢"
            />

            {masteredTotal > 0 && (
              <button
                type="button"
                className="btn btn--ghost btn--xs"
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                    window.setTimeout(() => setConfirmReset(false), 3000);
                    return;
                  }
                  setMasteredIds({});
                  setConfirmReset(false);
                  showToast('已清空所有背诵打卡记录');
                }}
              >
                <RotateCcw size={12} aria-hidden="true" />
                <span>{confirmReset ? '再点一次确认重置' : '重置打卡'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 8-Category Subtabs */}
        <ScrollStrip role="tablist" ariaLabel="按高回报类别筛选" className="underline-tabs-strip">
          {CRAM_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              className="underline-tab"
              aria-selected={section === s.id}
              title={s.desc}
              onClick={() => setSection(s.id)}
            >
              <span>{s.label}</span>
              <span className="underline-tab__count num">{sectionCounts[s.id]}</span>
            </button>
          ))}
        </ScrollStrip>

        {/* Chapter Filter + Smart Search */}
        <div className="toolbar-row" style={{ marginTop: 'var(--space-2)' }}>
          <ScrollStrip role="group" ariaLabel="按章节筛选" className="toolbar-row__strip">
            <button
              type="button"
              className={chapterFilter === 'all' ? 'chip chip--active chip--sm' : 'chip chip--sm'}
              aria-pressed={chapterFilter === 'all'}
              onClick={() => setChapterFilter('all')}
            >
              全部章节（Ch11–17）
            </button>
            {chapters.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={chapterFilter === ch.id ? 'chip chip--active chip--sm' : 'chip chip--sm'}
                aria-pressed={chapterFilter === ch.id}
                onClick={() => setChapterFilter(ch.id as CramChapterId)}
              >
                第{ch.num}章 {ch.title.slice(0, 5)}
              </button>
            ))}
          </ScrollStrip>

          <div className="search-field" style={{ width: '250px' }}>
            <Search size={14} className="search-field__icon" aria-hidden="true" />
            <input
              type="search"
              className="search-field__input"
              placeholder="搜公式、常数、二级结论（支持 gsdl/gdyx）…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="icon-btn icon-btn--xs"
                aria-label="清空筛选"
                onClick={() => setQuery('')}
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {totalVisible === 0 && (
        <EmptyState
          icon={<CheckCircle2 size={24} />}
          title={onlyUnmastered ? '当前筛选下全部条目都已背牢！' : '没有匹配的必背条目'}
          description={
            onlyUnmastered
              ? '可以关闭「仅看未背牢」再做一轮遮盖自测，或直接去刷一套 100 分广工模考检验！'
              : '试试清空搜索词或放宽章节与类别条件。'
          }
          action={
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => {
                setSection('all');
                setChapterFilter('all');
                setQuery('');
                setOnlyUnmastered(false);
              }}
            >
              重置全部筛选
            </button>
          }
        />
      )}

      {/* ================================================================
          1. 核心公式总表
         ================================================================ */}
      {showBlock('formulas') && (
        <section className="cram-section" aria-label="核心公式总表">
          <div className="cram-section__head">
            <div className="cram-section__title">
              <Calculator size={18} aria-hidden="true" />
              <h2>一、核心公式总表（第 11–17 章必背主方程）</h2>
              <span className="badge num">{filteredFormulas.length} 组</span>
            </div>
            <p className="cram-section__sub">记主公式 + 适用边界，遇到任何计算与选填都能迅速落地列式。</p>
          </div>

          <div className="cram-card-grid">
            {filteredFormulas.map((f) => (
              <article
                key={f.id}
                className={masteredIds[f.id] ? 'cram-card cram-card--done' : 'cram-card'}
              >
                <div className="cram-card__head">
                  <div className="badge-row">
                    <span className="badge badge--ink num">{chapterLabelOf(f.chapterId)}</span>
                    <span className="badge badge--accent">{f.freqTag}</span>
                  </div>
                  {renderCheckPill(f.id)}
                </div>

                <h3 className="cram-card__title">
                  <RichInline text={f.name} />
                </h3>

                {renderMaskBox(
                  f.id,
                  '核心公式与记忆口诀',
                  <>
                    <div className="cram-formula-well">
                      <RichInline text={f.formula} />
                    </div>
                    <p className="cram-meta-line">
                      <strong>适用条件：</strong>
                      <RichInline text={f.condition} />
                    </p>
                    <p className="cram-tip-line">
                      <mark className="verbatim-mark">
                        <RichInline text={f.memoryTip} />
                      </mark>
                    </p>
                  </>,
                )}

                <div className="cram-card__foot no-print">
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => onJumpToChapterCards(f.chapterId)}
                  >
                    <BookOpen size={12} aria-hidden="true" />
                    <span>考点精读</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => onJumpToChapterQuiz(f.chapterId)}
                  >
                    <Layers size={12} aria-hidden="true" />
                    <span>刷本章题</span>
                    <ArrowUpRight size={11} aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ================================================================
          2. 物理常数、SI 单位与高频换算
         ================================================================ */}
      {showBlock('constants') && (
        <section className="cram-section" aria-label="物理常数、SI 单位与高频换算">
          <div className="cram-section__head">
            <div className="cram-section__title">
              <Scale size={18} aria-hidden="true" />
              <h2>二、物理常数、SI 单位与考场心算换算</h2>
              <span className="badge num">{filteredConstants.length} 条</span>
            </div>
            <p className="cram-section__sub">
              <RichInline text="背熟 $hc \approx 1240\,\mathrm{eV\cdot nm}$、$m_e c^2 = 0.511\,\mathrm{MeV}$、勾股 $\gamma$ 与 SI 恒等式，选填省一半时间还能反推验算量纲。" />
            </p>
          </div>

          {(
            [
              ['constant', '核心物理常量（考场直接代入）'],
              ['unit', 'SI 国际单位与量纲恒等式（验算防错神器）'],
              ['conversion', '高频数值换算与考场秒算系数'],
            ] as const
          ).map(([grpKey, grpTitle]) => {
            const rows = filteredConstants.filter((c) => c.group === grpKey);
            if (rows.length === 0) return null;
            return (
              <div key={grpKey} className="table-card cram-table-card">
                <div className="table-card__head">
                  <h3>{grpTitle}</h3>
                  <span className="badge num">{rows.length} 项</span>
                </div>
                <div className="table-scroll">
                  <table className="data-table cram-data-table">
                    <thead>
                      <tr>
                        <th style={{ width: '130px' }}>符号 / 类别</th>
                        <th style={{ width: '190px' }}>名称</th>
                        <th>精确值 / SI 单位表达式</th>
                        <th>考场速算 / 易错提示</th>
                        <th className="no-print" style={{ width: '96px' }}>打卡</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((c) => {
                        const masked = isMasked(c.id);
                        return (
                          <tr
                            key={c.id}
                            className={masteredIds[c.id] ? 'cram-row--done' : undefined}
                            onClick={() => toggleReveal(c.id)}
                            style={recallMode ? { cursor: 'pointer' } : undefined}
                          >
                            <td className="num">
                              <strong>
                                <RichInline text={c.symbol} />
                              </strong>
                            </td>
                            <td>
                              <RichInline text={c.name} />
                            </td>
                            <td>
                              {masked ? (
                                <span className="cram-inline-mask">点击行揭晓数值 / 单位</span>
                              ) : (
                                <RichInline text={c.value} />
                              )}
                            </td>
                            <td>
                              {masked ? (
                                <span className="cram-inline-mask">点击行揭晓速算技巧</span>
                              ) : (
                                <RichInline text={c.shortcut} />
                              )}
                            </td>
                            <td className="no-print">{renderCheckPill(c.id)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* ================================================================
          3. 选填秒杀二级结论
         ================================================================ */}
      {showBlock('conclusions') && (
        <section className="cram-section" aria-label="选填秒杀二级结论">
          <div className="cram-section__head">
            <div className="cram-section__title">
              <Zap size={18} aria-hidden="true" />
              <h2>三、选填秒杀二级结论（真题与雨课堂 3 秒直出）</h2>
              <span className="badge num">{filteredConclusions.length} 条</span>
            </div>
            <p className="cram-section__sub">选择与填空题（共 60 分）全是经典变形，背熟二级结论直接省去考场现推积分。</p>
          </div>

          <div className="cram-card-grid">
            {filteredConclusions.map((con) => (
              <article
                key={con.id}
                className={masteredIds[con.id] ? 'cram-card cram-card--done' : 'cram-card'}
              >
                <div className="cram-card__head">
                  <div className="badge-row">
                    <span className="badge badge--ink num">{chapterLabelOf(con.chapterId)}</span>
                    <span className="badge badge--success">{con.sourceTag}</span>
                  </div>
                  {renderCheckPill(con.id)}
                </div>

                <h3 className="cram-card__title">
                  <RichInline text={con.title} />
                </h3>
                <p className="cram-scenario-line">
                  <strong>考场情景：</strong>
                  <RichInline text={con.scenario} />
                </p>

                {renderMaskBox(
                  con.id,
                  '二级结论与防坑点',
                  <>
                    <div className="cram-conclusion-well">
                      <RichInline text={con.result} />
                    </div>
                    <p className="cram-trap-mini">
                      <AlertTriangle size={13} aria-hidden="true" />
                      <span>
                        <strong>防坑：</strong>
                        <RichInline text={con.trap} />
                      </span>
                    </p>
                  </>,
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ================================================================
          4. 定性结论与概念对照大表
         ================================================================ */}
      {showBlock('qualitative') && (
        <section className="cram-section" aria-label="定性结论与概念对照大表">
          <div className="cram-section__head">
            <div className="cram-section__title">
              <Table2 size={18} aria-hidden="true" />
              <h2>四、高频定性结论与概念对照大表</h2>
              <span className="badge num">{filteredTables.length} 张表</span>
            </div>
            <p className="cram-section__sub">把最易混淆的“变大/变小/不变”“有源/无旋/保守”一次对比清零。</p>
          </div>

          <div className="cram-stack">
            {filteredTables.map((tbl) => (
              <div
                key={tbl.id}
                className={
                  masteredIds[tbl.id]
                    ? 'table-card cram-table-card cram-card--done'
                    : 'table-card cram-table-card'
                }
              >
                <div className="table-card__head">
                  <div>
                    <h3>
                      <RichInline text={tbl.title} />
                    </h3>
                    <p className="cram-table-sub">
                      <RichInline text={tbl.subtitle} />
                    </p>
                  </div>
                  <div className="no-print">{renderCheckPill(tbl.id)}</div>
                </div>

                {renderMaskBox(
                  tbl.id,
                  '整张对照结论表与口诀',
                  <>
                    <div className="table-scroll">
                      <table className="data-table cram-data-table">
                        <thead>
                          <tr>
                            {tbl.columns.map((col, ci) => (
                              <th key={ci}>
                                <RichInline text={col} />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {tbl.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci}>
                                  <RichInline text={cell} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="cram-table-takeaway">
                      <Sparkles size={14} aria-hidden="true" />
                      <span>
                        <mark className="verbatim-mark">
                          <RichInline text={tbl.takeaway} />
                        </mark>
                      </span>
                    </div>
                  </>,
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================================================================
          5. 计算大题 30 分阅卷采分模板（第 21–23 题）
         ================================================================ */}
      {showBlock('templates') && (
        <section className="cram-section" aria-label="计算大题 30 分阅卷采分模板">
          <div className="cram-section__head">
            <div className="cram-section__title">
              <ClipboardList size={18} aria-hidden="true" />
              <h2>五、计算大题 30 分阅卷采分模板（广工第 21 / 22 / 23 题）</h2>
              <span className="badge num">{filteredTemplates.length} 套模板</span>
            </div>
            <p className="cram-section__sub">广工期末 3 道压轴计算题固定落在 Ch11–12 静电介质、Ch13 稳恒磁场、Ch14 电磁感应，按 4 步套路写稳拿步骤分。</p>
          </div>

          <div className="cram-stack">
            {filteredTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className={
                  masteredIds[tpl.id]
                    ? 'cram-template-card cram-card--done'
                    : 'cram-template-card'
                }
              >
                <div className="cram-card__head">
                  <div className="badge-row">
                    <span className="badge badge--ink num">{chapterLabelOf(tpl.chapterId)}</span>
                    <span className="badge badge--warning">{tpl.examSlot}</span>
                  </div>
                  {renderCheckPill(tpl.id)}
                </div>

                <h3 className="cram-card__title">
                  <RichInline text={tpl.title} />
                </h3>
                <p className="cram-scenario-line">
                  <strong>真题原型：</strong>
                  <RichInline text={tpl.prototype} />
                </p>

                {renderMaskBox(
                  tpl.id,
                  '4 步阅卷采分模板与必写方程',
                  <>
                    <ol className="cram-step-list">
                      {tpl.steps.map((st, idx) => (
                        <li key={idx}>
                          <RichInline text={st} />
                        </li>
                      ))}
                    </ol>
                    <div className="cram-formula-well">
                      <strong>必写核心得分方程：</strong>
                      <RichInline text={tpl.mustWriteEquations} />
                    </div>
                    <p className="cram-trap-mini">
                      <AlertTriangle size={13} aria-hidden="true" />
                      <span>
                        <strong>阅卷易扣分点：</strong>
                        <RichInline text={tpl.deductionTraps} />
                      </span>
                    </p>
                  </>,
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ================================================================
          6. 简答题 10 分满分背诵话术（第 24–25 题）
         ================================================================ */}
      {showBlock('essays') && (
        <section className="cram-section" aria-label="简答题 10 分满分背诵话术">
          <div className="cram-section__head">
            <div className="cram-section__title">
              <MessageSquareQuote size={18} aria-hidden="true" />
              <h2>六、简答题 10 分满分背诵话术（广工第 24 / 25 题直接默写）</h2>
              <span className="badge num">{filteredEssays.length} 道必背</span>
            </div>
            <p className="cram-section__sub">近代物理 2 道 5 分简答几乎原题复用，开启「遮盖自测背诵」对着题目默写一遍稳拿满分！</p>
          </div>

          <div className="cram-stack">
            {filteredEssays.map((ess) => (
              <article
                key={ess.id}
                className={
                  masteredIds[ess.id]
                    ? 'cram-essay-card cram-card--done'
                    : 'cram-essay-card'
                }
              >
                <div className="cram-card__head">
                  <div className="badge-row">
                    <span className="badge badge--ink num">{chapterLabelOf(ess.chapterId)}</span>
                    <span className="badge badge--success">{ess.examSlot}</span>
                  </div>
                  {renderCheckPill(ess.id)}
                </div>

                <h3 className="cram-essay-card__q">
                  <RichInline text={ess.question} />
                </h3>

                {renderMaskBox(
                  ess.id,
                  '满分采分话术与背诵口诀',
                  <>
                    <div className="cram-essay-points">
                      {ess.keyPoints.map((kp, idx) => (
                        <div key={idx} className="cram-essay-point">
                          <span className="cram-essay-point__lead">
                            <RichInline text={kp.lead} />
                          </span>
                          <p>
                            <RichInline text={kp.body} />
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="cram-table-takeaway">
                      <Sparkles size={14} aria-hidden="true" />
                      <span>
                        <strong>速记口诀：</strong>
                        <mark className="verbatim-mark">
                          <RichInline text={ess.mnemonic} />
                        </mark>
                      </span>
                    </div>
                  </>,
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ================================================================
          7. 审题触发词 → 条件反射套路
         ================================================================ */}
      {showBlock('triggers') && (
        <section className="cram-section" aria-label="审题触发词与条件反射套路">
          <div className="cram-section__head">
            <div className="cram-section__title">
              <Compass size={18} aria-hidden="true" />
              <h2>七、审题触发词 → 第一秒条件反射套路表</h2>
              <span className="badge num">{filteredTriggers.length} 条套路</span>
            </div>
            <p className="cram-section__sub">考场看到左列关键词，脑中必须条件反射弹出右列模型与公式。</p>
          </div>

          <div className="table-card cram-table-card">
            <div className="table-scroll">
              <table className="data-table cram-data-table">
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>章节</th>
                    <th style={{ width: '28%' }}>题干触发信号（看到什么词）</th>
                    <th style={{ width: '24%' }}>第一秒动作</th>
                    <th>秒写公式 / 结论</th>
                    <th style={{ width: '18%' }}>防坑提醒</th>
                    <th className="no-print" style={{ width: '92px' }}>打卡</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTriggers.map((t) => {
                    const masked = isMasked(t.id);
                    return (
                      <tr
                        key={t.id}
                        className={masteredIds[t.id] ? 'cram-row--done' : undefined}
                        onClick={() => toggleReveal(t.id)}
                        style={recallMode ? { cursor: 'pointer' } : undefined}
                      >
                        <td className="num">
                          <span className="badge badge--xs">{chapterLabelOf(t.chapterId)}</span>
                        </td>
                        <td>
                          <strong>
                            <RichInline text={t.cue} />
                          </strong>
                        </td>
                        <td>
                          {masked ? (
                            <span className="cram-inline-mask">点击行揭晓动作</span>
                          ) : (
                            <RichInline text={t.action} />
                          )}
                        </td>
                        <td>
                          {masked ? (
                            <span className="cram-inline-mask">点击行揭晓公式</span>
                          ) : (
                            <RichInline text={t.formula} />
                          )}
                        </td>
                        <td>
                          {masked ? (
                            <span className="cram-inline-mask">点击揭晓</span>
                          ) : (
                            <RichInline text={t.watchOut} />
                          )}
                        </td>
                        <td className="no-print">{renderCheckPill(t.id)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          8. 高频坑点红黑榜
         ================================================================ */}
      {showBlock('traps') && (
        <section className="cram-section" aria-label="考场高频坑点与正负号红黑榜">
          <div className="cram-section__head">
            <div className="cram-section__title">
              <AlertTriangle size={18} aria-hidden="true" />
              <h2>八、考场高频坑点与正负号红黑榜（避坑保 15 分）</h2>
              <span className="badge num">{filteredTraps.length} 大坑</span>
            </div>
            <p className="cram-section__sub">考前最后 10 分钟过一遍红黑榜，专治“明明会做却丢冤枉分”。</p>
          </div>

          <div className="cram-card-grid">
            {filteredTraps.map((tr) => (
              <article
                key={tr.id}
                className={masteredIds[tr.id] ? 'cram-card cram-card--done' : 'cram-card'}
              >
                <div className="cram-card__head">
                  <span className="badge badge--ink num">{chapterLabelOf(tr.chapterId)}</span>
                  {renderCheckPill(tr.id)}
                </div>

                <h3 className="cram-card__title">
                  <RichInline text={tr.title} />
                </h3>

                <div className="cram-trap-wrong">
                  <strong>✕ 常见错法：</strong>
                  <RichInline text={tr.wrongWay} />
                </div>

                {renderMaskBox(
                  tr.id,
                  '正确铁律与原因',
                  <>
                    <div className="cram-trap-right">
                      <strong>✓ 正确铁律：</strong>
                      <RichInline text={tr.rightWay} />
                    </div>
                    <p className="cram-meta-line">
                      <strong>原因：</strong>
                      <RichInline text={tr.why} />
                    </p>
                  </>,
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
