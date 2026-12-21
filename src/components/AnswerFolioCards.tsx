import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronUp, Copy, Highlighter } from 'lucide-react';
import type {
  CardAnchor,
  CorpusRecord,
  KnowledgeCard,
  MockQuestion,
  Problem,
  TextbookLocator,
} from '../types';
import { HighlightedText, LocatorBar } from './VerbatimLocatorBar';
import { RichInline } from './RichExamContent';

export interface CuratedPhysAnchor {
  corpusId: string;
  checkKey: string;
  cardId: string;
  chapterId: string;
  cardTitle: string;
  syllabusTag: string;
  diffNote: string;
  anchor: CardAnchor;
  importance: 'core' | 'high' | 'trap';
}

export interface AnswerFolioItem {
  corpusId: string;
  noteKey: string;
  locator: TextbookLocator;
  fullText: string;
  highlight: string;
  marginNote: string;
  examTip?: string;
  sourceTag?: string;
  importance: 'core' | 'high' | 'trap';
  isCurated: boolean;
}

function getImportanceMeta(imp: 'core' | 'high' | 'trap') {
  if (imp === 'core') return { label: '★ 必背核心', cls: 'imp-pill imp-pill--core' };
  if (imp === 'trap') return { label: '⚠ 易错防坑', cls: 'imp-pill imp-pill--trap' };
  return { label: '高频考点', cls: 'imp-pill imp-pill--high' };
}

function inferHighlightPhrase(fullText: string, keyword?: string): string {
  const clean = fullText.trim();
  if (!clean) return '';
  const sentences = clean
    .split(/(?<=[。！？；;])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
  if (sentences.length === 0) return clean.slice(0, Math.min(64, clean.length));

  const kw = (keyword ?? '').trim();
  if (kw) {
    const tokens = kw
      .split(/[\s/、，,：:·\-()（）【】$]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);
    let best = '';
    let bestScore = 0;
    for (const sent of sentences) {
      let sc = 0;
      const low = sent.toLowerCase();
      for (const tok of tokens) {
        if (low.includes(tok.toLowerCase())) sc += tok.length;
      }
      if (sc > bestScore) {
        bestScore = sc;
        best = sent;
      }
    }
    if (best) return best.slice(0, 96);
  }
  const mid = sentences.find((s) => s.length >= 14 && s.length <= 96);
  return (mid ?? sentences[0]).slice(0, 96);
}

/**
 * Build a corpusId-keyed lookup of all curated KnowledgeCard anchors.
 * Preserves `checkKey = "${card.id}-a-${idx}"` so checkmarks & personal notes
 * stay 1-to-1 synchronized with KnowledgeStudio!
 */
export function buildPhysCuratedMap(cards: KnowledgeCard[]): Record<string, CuratedPhysAnchor> {
  const map: Record<string, CuratedPhysAnchor> = {};
  for (const card of cards) {
    card.anchors.forEach((anc, idx) => {
      if (!anc.corpusId || map[anc.corpusId]) return;
      const hasTrap = /易错|避坑|切勿|注意|误区|陷阱/.test(`${anc.marginNote} ${card.pptPriority.diffNote}`);
      map[anc.corpusId] = {
        corpusId: anc.corpusId,
        checkKey: `${card.id}-a-${idx}`,
        cardId: card.id,
        chapterId: card.chapterId,
        cardTitle: card.title,
        syllabusTag: card.syllabusTag,
        diffNote: card.pptPriority.diffNote,
        anchor: anc,
        importance: idx === 0 ? 'core' : hasTrap ? 'trap' : 'high',
      };
    });
  }
  return map;
}

function fromCurated(
  cur: CuratedPhysAnchor,
  examTip?: string,
  sourceTag?: string,
): AnswerFolioItem {
  const anc = cur.anchor;
  const cleanTip = examTip?.trim();
  const distinctTip =
    cleanTip && cleanTip !== anc.marginNote.trim() ? cleanTip : undefined;
  return {
    corpusId: cur.corpusId,
    noteKey: cur.checkKey,
    locator: {
      corpusId: anc.corpusId,
      sourceKind: anc.sourceKind,
      docFile: anc.docFile,
      paraIndex: anc.paraIndex,
      chapter: anc.chapter,
      section: anc.section,
      subHeading: anc.subHeading,
      page: anc.page,
      searchPrefix: anc.searchPrefix,
    },
    fullText: anc.fullText,
    highlight: anc.highlight || inferHighlightPhrase(anc.fullText),
    marginNote: anc.marginNote,
    examTip: distinctTip,
    sourceTag: sourceTag || cur.syllabusTag,
    importance: cur.importance,
    isCurated: true,
  };
}

function extractMatchTokens(text: string): string[] {
  const stop = new Set([
    '已知', '求', '计算', '下列', '关于', '正确', '错误', '如图', '所示', '真空', '中', '的', '与', '和', '或', '第', '章', '题', '分', '习题', '作业', '例题',
  ]);
  const raw = text
    .replace(/\$[^$]+\$/g, ' ')
    .split(/[\s/、，,。；;：:·\-()（）【】《》「」+=*!?？！]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !stop.has(t) && !/^\d+$/.test(t));
  return Array.from(new Set(raw)).slice(0, 40);
}

/**
 * Resolve 1–3 high-relevance textbook/PPT golden-orange folio cards for any mock question:
 *   1. Direct `q.anchors` (when present)
 *   2. Best-matching `KnowledgeCard` anchors in the same chapter (live-synced with 考点精读)
 *   3. Linked `relatedProblem` citations / annotationBundle (for mother-problem derivations)
 */
export function buildPhysQuestionFolioItems(
  q: MockQuestion,
  curatedMap: Record<string, CuratedPhysAnchor>,
  cards: KnowledgeCard[],
  corpusMap: Map<string, CorpusRecord>,
  relatedProblem?: Problem | null,
): AnswerFolioItem[] {
  const items: AnswerFolioItem[] = [];
  const seen = new Set<string>();

  const pushCorpusId = (
    cid: string,
    fallbackNote?: string,
    sourceTag?: string,
    fallbackQuote?: string,
  ) => {
    if (!cid || seen.has(cid)) return;
    const cur = curatedMap[cid];
    if (cur) {
      seen.add(cid);
      items.push(fromCurated(cur, fallbackNote, sourceTag));
      return;
    }
    const rec = corpusMap.get(cid);
    if (!rec) return;
    seen.add(cid);
    const hl =
      fallbackQuote && rec.text.includes(fallbackQuote)
        ? fallbackQuote
        : inferHighlightPhrase(rec.text, q.searchKeyword);
    items.push({
      corpusId: cid,
      noteKey: `q-folio-${cid}`,
      locator: {
        corpusId: rec.id,
        sourceKind: rec.sourceKind,
        docFile: rec.docFile,
        paraIndex: rec.paraIndex,
        chapter: rec.chapter,
        section: rec.section,
        subHeading: rec.subHeading,
        page: rec.page,
        searchPrefix: rec.searchPrefix,
      },
      fullText: rec.text,
      highlight: hl,
      marginNote:
        fallbackNote?.trim() ||
        `【考点旁批 · ${rec.section || rec.chapter}】结合本题核对加亮原句与核心公式条件。`,
      sourceTag: sourceTag?.trim() || undefined,
      importance: 'high',
      isCurated: false,
    });
  };

  // 1. Direct question anchors (exact topic-linked curated textbook/PPT anchors)
  for (const anc of q.anchors ?? []) {
    pushCorpusId(anc.corpusId);
  }

  // 2. High-confidence chapter KnowledgeCard fallback (only when direct anchors < 2, strict score threshold)
  if (items.length < 2) {
    const hay = [
      q.stemMarkdown,
      q.options.map((o) => o.text).join(' '),
      q.answerMarkdown.slice(0, 420),
      q.searchKeyword ?? '',
      q.sourceLabel ?? '',
    ].join(' ');
    const qTokens = extractMatchTokens(hay);

    const chapterCards = cards.filter((c) => c.chapterId === q.chapterId);
    const scoredCurated: Array<{ cur: CuratedPhysAnchor; score: number }> = [];

    for (const card of chapterCards) {
      const cardHay = `${card.title} ${card.syllabusTag} ${card.pptPriority.points.join(' ')} ${card.pptPriority.diffNote}`;
      let cardScore = 0;
      for (const tok of qTokens) {
        if (cardHay.includes(tok)) cardScore += tok.length >= 3 ? 4 : 2;
      }

      card.anchors.forEach((anc) => {
        const cur = curatedMap[anc.corpusId];
        if (!cur) return;
        let sc = cardScore;
        const ancHay = `${anc.highlight} ${anc.marginNote} ${anc.fullText}`;
        if (anc.highlight && hay.includes(anc.highlight)) sc += 10;
        for (const tok of qTokens) {
          if (ancHay.includes(tok)) sc += tok.length >= 3 ? 4 : 2;
        }
        if (q.pptAnchors?.some((pa) => pa.docFile === anc.docFile)) {
          sc += 4;
        }
        scoredCurated.push({ cur, score: sc });
      });
    }

    scoredCurated.sort((a, b) => b.score - a.score);
    const needed = 2 - items.length;
    let added = 0;
    for (const entry of scoredCurated) {
      if (added >= needed) break;
      if (entry.score < 6) break;
      if (seen.has(entry.cur.corpusId)) continue;
      seen.add(entry.cur.corpusId);
      const tip = entry.cur.diffNote ? `避坑提醒：${entry.cur.diffNote}` : undefined;
      items.push(fromCurated(entry.cur, tip, entry.cur.syllabusTag));
      added += 1;
    }
  }

  // 3. Linked Problem citations / annotationBundle (add up to 1 distinct mother-problem citation if < 3)
  if (relatedProblem && items.length < 3) {
    const bundleNoteByCid = new Map<string, { note: string; tag: string; id: string }>();
    for (const ab of relatedProblem.annotationBundle ?? []) {
      if (ab.corpusId && !bundleNoteByCid.has(ab.corpusId)) {
        bundleNoteByCid.set(ab.corpusId, {
          note: ab.note,
          tag: ab.sourceTag,
          id: ab.id,
        });
      }
    }

    let addedFromProb = 0;
    for (const step of relatedProblem.steps ?? []) {
      for (const ct of step.citations ?? []) {
        if (addedFromProb >= 1) break;
        if (!ct.corpusId || seen.has(ct.corpusId)) continue;
        const cur = curatedMap[ct.corpusId];
        const bMeta = bundleNoteByCid.get(ct.corpusId);
        if (cur) {
          seen.add(ct.corpusId);
          items.push(fromCurated(cur, bMeta?.note ?? step.marginNote, bMeta?.tag ?? relatedProblem.typeLabel));
          addedFromProb += 1;
          continue;
        }
        seen.add(ct.corpusId);
        const hl =
          ct.quote && ct.quote.length < ct.fullText.length && ct.fullText.includes(ct.quote)
            ? ct.quote
            : inferHighlightPhrase(ct.fullText, q.searchKeyword || relatedProblem.title);
        items.push({
          corpusId: ct.corpusId,
          noteKey: bMeta?.id ?? `prob-folio-${relatedProblem.id}-${ct.corpusId}`,
          locator: {
            corpusId: ct.corpusId,
            sourceKind: ct.sourceKind,
            docFile: ct.docFile,
            paraIndex: ct.paraIndex,
            chapter: ct.chapter,
            section: ct.section,
            subHeading: ct.subHeading,
            page: ct.page,
            searchPrefix: ct.searchPrefix,
          },
          fullText: ct.fullText,
          highlight: hl,
          marginNote: bMeta?.note || step.marginNote || relatedProblem.closingRecap.oneSentenceCore,
          examTip:
            relatedProblem.closingRecap.oneSentenceCore &&
            relatedProblem.closingRecap.oneSentenceCore !== (bMeta?.note || step.marginNote)
              ? `母题口诀：${relatedProblem.closingRecap.oneSentenceCore}`
              : undefined,
          sourceTag: bMeta?.tag || `精讲母题 · ${relatedProblem.typeLabel}`,
          importance: 'core',
          isCurated: false,
        });
        addedFromProb += 1;
      }
      if (addedFromProb >= 1) break;
    }
  }

  return items;
}

interface AnswerFolioCardsProps {
  items: AnswerFolioItem[];
  scopeId: string;
  checkedIds: Record<string, boolean>;
  customNotes: Record<string, string>;
  onToggleChecked: (key: string) => void;
  onUpdateCustomNote: (key: string, note: string) => void;
  onOpenContext: (corpusId: string, highlight?: string) => void;
  onOpenPptRef?: (docFile: string, slideNum: number, highlight?: string) => void;
  onCopied?: (msg: string) => void;
  onNextQuestion?: () => void;
  defaultExpandedCount?: number;
}

export function AnswerFolioCards({
  items,
  scopeId,
  checkedIds,
  customNotes,
  onToggleChecked,
  onUpdateCustomNote,
  onOpenContext,
  onOpenPptRef,
  onCopied,
  onNextQuestion,
  defaultExpandedCount = 3,
}: AnswerFolioCardsProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setCollapsed(false);
  }, [scopeId]);

  const checkedCount = useMemo(
    () => items.filter((it) => Boolean(checkedIds[it.noteKey])).length,
    [items, checkedIds],
  );

  const visibleItems = collapsed
    ? items.slice(0, Math.min(1, defaultExpandedCount))
    : items.slice(0, defaultExpandedCount);
  const hiddenCount = Math.max(0, items.length - visibleItems.length);

  const handleCopyPrefix = useCallback(
    async (noteKey: string, prefix: string) => {
      try {
        await navigator.clipboard.writeText(prefix);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = prefix;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedKey(noteKey);
      onCopied?.('已复制段首，去教材 Word / PPT 检索即可秒定位');
      window.setTimeout(() => setCopiedKey(null), 1600);
    },
    [onCopied],
  );

  const openLocatorTarget = useCallback(
    (item: AnswerFolioItem) => {
      if (item.locator.sourceKind === 'ppt' && onOpenPptRef) {
        onOpenPptRef(item.locator.docFile, item.locator.paraIndex, item.highlight);
      } else {
        onOpenContext(item.corpusId, item.highlight);
      }
    },
    [onOpenContext, onOpenPptRef],
  );

  const handleCheckAndAdvance = useCallback(
    (item: AnswerFolioItem, idx: number) => {
      if (!checkedIds[item.noteKey]) {
        onToggleChecked(item.noteKey);
      }
      if (idx + 1 < items.length) {
        if (collapsed) setCollapsed(false);
        const nextId = `ans-folio-${scopeId}-${idx + 1}`;
        window.requestAnimationFrame(() => {
          document.getElementById(nextId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      } else if (onNextQuestion) {
        onCopied?.('已勾记本考点，进入下一题');
        onNextQuestion();
      } else {
        openLocatorTarget(item);
      }
    },
    [checkedIds, onToggleChecked, items.length, collapsed, scopeId, onNextQuestion, onCopied, openLocatorTarget],
  );

  if (items.length === 0) return null;

  return (
    <section className="answer-folio-wrap" aria-label="本题对应的教材与课件金橙高亮原句与书旁批注">
      <div className="answer-folio-head">
        <div className="answer-folio-head__title">
          <Highlighter size={14} aria-hidden="true" />
          <strong>教材 / 课件金橙高亮原句与书旁批注</strong>
          <span className="badge badge--accent num" style={{ padding: '1px 7px', fontSize: '11px' }}>
            共 {items.length} 处 · 已勾 {checkedCount}/{items.length}
          </span>
        </div>
        <div className="answer-folio-head__actions">
          <span className="answer-folio-head__hint">勾选与笔记与「考点精读」实时同步</span>
          {items.length >= 2 && (
            <button
              type="button"
              className="btn btn--ghost btn--xs"
              onClick={() => setCollapsed((c) => !c)}
            >
              {collapsed ? (
                <>
                  <ChevronDown size={12} aria-hidden="true" />
                  <span>展开全部 {items.length} 处</span>
                </>
              ) : (
                <>
                  <ChevronUp size={12} aria-hidden="true" />
                  <span>精简折叠</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="answer-folio-list">
        {visibleItems.map((item, idx) => {
          const isChecked = Boolean(checkedIds[item.noteKey]);
          const customNote = customNotes[item.noteKey] ?? '';
          const imp = getImportanceMeta(item.importance);
          const hasNextCard = idx + 1 < items.length;
          const nextBtnLabel = hasNextCard
            ? isChecked
              ? '看下一处高亮'
              : '勾完跳下一处'
            : onNextQuestion
              ? isChecked
                ? '去下一题'
                : '勾完去下一题'
              : isChecked
                ? '看原页上下文'
                : '勾完看上下文';

          return (
            <article
              key={`${scopeId}-${item.corpusId}-${idx}`}
              id={`ans-folio-${scopeId}-${idx}`}
              className={
                isChecked
                  ? 'folio-row folio-row--checked folio-row--answer'
                  : 'folio-row folio-row--answer'
              }
            >
              <div className="folio-passage">
                <div className="role-quote">
                  <div>
                    <div className="folio-passage__head">
                      <div className="folio-passage__badges">
                        {items.length > 1 && (
                          <span className="folio-index-pill num">
                            考点 {idx + 1}/{items.length}
                          </span>
                        )}
                        <span className="folio-page-pill num">
                          {item.locator.sourceKind === 'ppt' ? '课件' : '教材'}{' '}
                          {item.locator.page || `P${item.locator.paraIndex}`}
                        </span>
                        <span className={imp.cls}>{imp.label}</span>
                        {item.sourceTag && (
                          <span className="folio-source-tag">
                            <RichInline text={item.sourceTag} />
                          </span>
                        )}
                        {isChecked && (
                          <span
                            className="badge badge--success"
                            style={{ padding: '1px 6px', fontSize: '11px' }}
                          >
                            <Check size={11} aria-hidden="true" />
                            已掌握
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="folio-quick-copy"
                        title="复制本段段首用于 Word / PDF 检索定位"
                        onClick={() => handleCopyPrefix(item.noteKey, item.locator.searchPrefix)}
                      >
                        {copiedKey === item.noteKey ? (
                          <Check size={12} aria-hidden="true" />
                        ) : (
                          <Copy size={12} aria-hidden="true" />
                        )}
                        <span>{copiedKey === item.noteKey ? '已复制段首' : '复制段首'}</span>
                      </button>
                    </div>

                    <p className="folio-text">
                      <HighlightedText text={item.fullText} highlight={item.highlight} />
                    </p>
                  </div>

                  <LocatorBar
                    locator={item.locator}
                    openLabel={item.locator.sourceKind === 'ppt' ? '打开课件原页' : '原书上下文'}
                    onOpenContext={() => openLocatorTarget(item)}
                  />
                </div>
              </div>

              <aside className="folio-margin" aria-label="考点旁批注">
                <div className="margin-head">
                  <span className="margin-label">
                    <span className="margin-badge-char" aria-hidden="true">
                      批
                    </span>
                    <span>{item.examTip ? '考点批注与避坑' : '建议记在书旁'}</span>
                  </span>
                  <label className="check-toggle">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleChecked(item.noteKey)}
                    />
                    <span>{isChecked ? '已标记掌握' : '标记掌握'}</span>
                  </label>
                </div>

                <p className="margin-note-body">
                  <RichInline text={item.marginNote} />
                </p>

                {item.examTip && (
                  <p className="margin-generic-note">
                    <RichInline text={item.examTip} />
                  </p>
                )}

                <label htmlFor={`ans-note-${scopeId}-${idx}`} className="visually-hidden">
                  补充我的个人物理公式或易错旁批注
                </label>
                <textarea
                  id={`ans-note-${scopeId}-${idx}`}
                  className="personal-note-input"
                  placeholder="补充我的公式口诀、易错符号或纸质教材页码记号…"
                  value={customNote}
                  onChange={(e) => onUpdateCustomNote(item.noteKey, e.target.value)}
                />

                <div className="margin-foot-row">
                  <span className="autosave-hint">输入即自动保存到本机</span>
                  <button
                    type="button"
                    className="fw-table-link"
                    onClick={() => handleCheckAndAdvance(item, idx)}
                  >
                    <span>{nextBtnLabel}</span>
                    <ArrowRight size={11} aria-hidden="true" />
                  </button>
                </div>
              </aside>
            </article>
          );
        })}
      </div>

      {hiddenCount > 0 && (
        <button
          type="button"
          className="btn btn--ghost btn--xs answer-folio-more"
          onClick={() => setCollapsed(false)}
        >
          <ChevronDown size={13} aria-hidden="true" />
          <span>展开其余 {hiddenCount} 处考点金橙高亮原句</span>
        </button>
      )}
    </section>
  );
}
