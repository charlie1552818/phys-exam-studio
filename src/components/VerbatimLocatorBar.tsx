import { useMemo, useState } from 'react';
import { BookOpen, Check, Copy } from 'lucide-react';
import type { TextbookLocator, VerbatimCitation } from '../types';
import { CircuitBlockView, isCircuitOrFigureBlock } from './CircuitBlockView';
import { RichInline } from './RichExamContent';

function cleanSnippetRaw(text: string, stripBoxDrawing: boolean): string {
  let out = text;
  if (stripBoxDrawing) {
    // Clean Word table box-drawing borders (│ ─ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ ┃ ━ ═) into tidy separators
    out = out
      .replace(/[┌┐└┘├┤┬┴┼─━═]{2,}/g, ' ')
      .replace(/\s*[│┃║]\s*/g, ' · ')
      .replace(/^\s*·\s*|\s*·\s*$/g, '')
      .replace(/(\s*·\s*){2,}/g, ' · ')
      .replace(/\s{2,}/g, ' ');
  }
  return out;
}

/**
 * Renders verbatim textbook quotes and search snippets cleanly:
 * - Highlights search or key phrases with JiangxiZhuokai golden-orange <mark className="verbatim-mark">
 * - Delegates BOTH highlighted and unhighlighted segments to <RichInline> so every formula,
 *   number, and physics symbol renders in crisp KaTeX LaTeX!
 */
export function HighlightedText({
  text,
  highlight,
  highlights,
  cleanBoxDrawing = false,
  compactCircuit = false,
}: {
  text: string;
  highlight?: string;
  highlights?: string[];
  cleanBoxDrawing?: boolean;
  compactCircuit?: boolean;
}) {
  const isCircuit = isCircuitOrFigureBlock(text);

  const segments = useMemo(() => {
    if (isCircuit) return [];
    const cleaned = cleanSnippetRaw(text, cleanBoxDrawing);
    const phrases = Array.from(
      new Set([
        ...(highlight?.trim() ? [highlight.trim()] : []),
        ...(highlights ?? []).map((h) => h?.trim() ?? '').filter(Boolean),
      ]),
    );
    if (phrases.length === 0) {
      return [{ text: cleaned, mark: false }];
    }

    const lowerText = cleaned.toLowerCase();
    const rawRanges: Array<{ start: number; end: number }> = [];

    for (const phrase of phrases) {
      const lowerPhrase = phrase.toLowerCase();
      let cursor = 0;
      let pos = lowerText.indexOf(lowerPhrase, cursor);
      while (pos !== -1) {
        rawRanges.push({ start: pos, end: pos + phrase.length });
        cursor = pos + phrase.length;
        pos = lowerText.indexOf(lowerPhrase, cursor);
      }
    }

    if (rawRanges.length === 0) {
      return [{ text: cleaned, mark: false }];
    }

    rawRanges.sort((a, b) => a.start - b.start || b.end - a.end);
    const merged: Array<{ start: number; end: number }> = [];
    for (const r of rawRanges) {
      const prev = merged[merged.length - 1];
      if (!prev || r.start > prev.end) {
        merged.push({ ...r });
      } else if (r.end > prev.end) {
        prev.end = r.end;
      }
    }

    const nodes: Array<{ text: string; mark: boolean }> = [];
    let cursor = 0;
    for (const r of merged) {
      if (r.start > cursor) {
        nodes.push({ text: cleaned.slice(cursor, r.start), mark: false });
      }
      nodes.push({ text: cleaned.slice(r.start, r.end), mark: true });
      cursor = r.end;
    }
    if (cursor < cleaned.length) {
      nodes.push({ text: cleaned.slice(cursor), mark: false });
    }
    return nodes;
  }, [text, highlight, highlights, cleanBoxDrawing, isCircuit]);

  if (isCircuit) {
    return <CircuitBlockView raw={text} compact={compactCircuit} />;
  }

  return (
    <>
      {segments.map((seg, idx) =>
        seg.mark ? (
          <mark key={idx} className="verbatim-mark">
            <RichInline text={seg.text} />
          </mark>
        ) : (
          <RichInline key={idx} text={seg.text} />
        ),
      )}
    </>
  );
}

export function LocatorBar({
  locator,
  onOpenContext,
  openLabel,
}: {
  locator: TextbookLocator;
  onOpenContext: (corpusId: string, highlight?: string) => void;
  openLabel?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(locator.searchPrefix);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = locator.searchPrefix;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const shortDoc = locator.docFile.replace(/^Univ_Physics_/, '');

  return (
    <div className="locator-bar">
      <div className="locator-bar__breadcrumb">
        <span>{locator.chapter}</span>
        {locator.section && (
          <>
            <span className="locator-sep" aria-hidden="true">›</span>
            <span>{locator.section}</span>
          </>
        )}
        {locator.page && (
          <>
            <span className="locator-sep" aria-hidden="true">›</span>
            <span className="num">{locator.page}</span>
          </>
        )}
        <span className="locator-dot" aria-hidden="true">·</span>
        <span className="locator-file">{shortDoc}</span>
        <span className="locator-dot" aria-hidden="true">·</span>
        <span className="num">第 {locator.paraIndex} 段</span>
      </div>

      <div className="locator-actions">
        <button
          type="button"
          className="btn btn--ghost btn--xs"
          onClick={handleCopy}
          title={`复制段首「${locator.searchPrefix}」用于 Word Ctrl+F`}
        >
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          <span>{copied ? '已复制段首' : '复制搜索段首'}</span>
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--xs"
          onClick={() => onOpenContext(locator.corpusId)}
        >
          <BookOpen size={13} aria-hidden="true" />
          <span>{openLabel ?? '原书上下文'}</span>
        </button>
      </div>
    </div>
  );
}

export function VerbatimCitationBlock({
  citation,
  onOpenContext,
}: {
  citation: VerbatimCitation;
  onOpenContext: (corpusId: string, highlight?: string) => void;
}) {
  const isCircuit = isCircuitOrFigureBlock(citation.quote);
  return (
    <div className="verbatim-cite-block">
      <div className="verbatim-cite-quote">
        {isCircuit ? (
          <CircuitBlockView raw={citation.quote} />
        ) : (
          <>「<HighlightedText text={citation.quote} />」</>
        )}
      </div>
      <LocatorBar
        locator={citation}
        onOpenContext={(id) => onOpenContext(id, isCircuit ? undefined : citation.quote)}
      />
    </div>
  );
}
