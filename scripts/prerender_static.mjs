import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dataDir = path.join(root, 'src', 'data');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isMultiTermFormula(tex) {
  const clean = tex.trim();
  if (/^-?\d+(?:\.\d+)?(?:\^\\circ)?$/.test(clean)) return false;
  if (/^(?:\\mathrm\{[A-Za-z]\}|[A-Za-z])$/.test(clean)) return false;
  if (/^(?:\\vec\{)?[A-Za-z]\}?(?:_(?:\{[A-Za-z0-9]{1,3}\}|[A-Za-z0-9]))?$/.test(clean)) return false;
  if (/^\\(?:alpha|beta|gamma|delta|varepsilon|eta|theta|lambda|mu|nu|pi|rho|sigma|tau|varphi|omega|Delta|Sigma|Phi|Psi|Omega|hbar)(?:_(?:\{[A-Za-z0-9]{1,3}\}|[A-Za-z0-9]))?$/.test(clean)) return false;
  if (/^-?\d+(?:\.\d+)?(?:\\,)?(?:\\mu)?(?:\\mathrm\{[A-Za-z0-9/]+\}|\\%|\^\\circ|c)$/.test(clean)) return false;
  return true;
}

function renderPlainAtomMath(plain) {
  // Auto-render standalone numbers, physics units, and single Latin letters in blueprint plain text
  const re = /(\b\d{4}[-–]\d{4}\b|\b(?:24A|24B|A2|B2|Ch\d+(?:[–-]\d+)?)\b|\b\d+(?:\.\d+)?\s*(?:eV|keV|MeV|pm|nm|mm|cm|km|Hz|kHz|MHz|GHz|m\/s|%)\b|\b\d+(?:\.\d+)?\b|(?<![A-Za-z0-9_])[NP](?=型)|(?<![A-Za-z0-9_])[A-Za-z](?![A-Za-z0-9_]))/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(plain)) !== null) {
    if (m.index > last) out += escapeHtml(plain.slice(last, m.index));
    const tok = m[0];
    if (/^\d{4}[-–]\d{4}$|^(?:24A|24B|A2|B2|Ch\d+)/.test(tok)) {
      out += escapeHtml(tok);
    } else if (/^[NP]$/.test(tok) && plain[m.index + 1] === '型') {
      const html = katex.renderToString(`\\mathrm{${tok}}`, { throwOnError: false, displayMode: false, strict: 'ignore' });
      out += `<span class="katex-inline-wrap katex-inline-wrap--atom">${html}</span>`;
    } else if (/^\d+(?:\.\d+)?\s*(?:eV|keV|MeV|pm|nm|mm|cm|km|Hz|kHz|MHz|GHz|m\/s|%)$/.test(tok)) {
      const um = tok.match(/^(\d+(?:\.\d+)?)\s*(.+)$/);
      const expr = um[2] === '%' ? `${um[1]}\\%` : `${um[1]}\\,\\mathrm{${um[2]}}`;
      const html = katex.renderToString(expr, { throwOnError: false, displayMode: false, strict: 'ignore' });
      out += `<span class="katex-inline-wrap katex-inline-wrap--atom">${html}</span>`;
    } else if (/^\d+(?:\.\d+)?$/.test(tok)) {
      const html = katex.renderToString(tok, { throwOnError: false, displayMode: false, strict: 'ignore' });
      out += `<span class="katex-inline-wrap katex-inline-wrap--atom">${html}</span>`;
    } else if (/^[A-Za-z]$/.test(tok)) {
      const prev = plain[m.index - 1] ?? '';
      const next = plain[m.index + 1] ?? '';
      const isPaperOrOpt = /[AB]/.test(tok) && /[卷选填]/.test(next);
      const hasCjk = /[\u4e00-\u9fff，。；：！？、（ ）()]/.test(prev) || /[\u4e00-\u9fff，。；：！？、（ ）()]/.test(next);
      if (hasCjk) {
        const expr = isPaperOrOpt ? `\\mathrm{${tok}}` : tok;
        const html = katex.renderToString(expr, { throwOnError: false, displayMode: false, strict: 'ignore' });
        out += `<span class="katex-inline-wrap katex-inline-wrap--atom">${html}</span>`;
      } else {
        out += escapeHtml(tok);
      }
    } else {
      out += escapeHtml(tok);
    }
    last = m.index + tok.length;
  }
  if (last < plain.length) out += escapeHtml(plain.slice(last));
  return out;
}

function renderInlineRich(text) {
  const input = String(text ?? '');
  const parts = [];
  let i = 0;
  while (i < input.length) {
    // Display/inline $...$
    if (input[i] === '$' && input[i + 1] !== '$') {
      const end = input.indexOf('$', i + 1);
      if (end !== -1) {
        const expr = input.slice(i + 1, end);
        try {
          const html = katex.renderToString(expr, { throwOnError: false, displayMode: false, strict: 'ignore' });
          const cls = isMultiTermFormula(expr)
            ? 'katex-inline-wrap katex-inline-wrap--formula'
            : 'katex-inline-wrap katex-inline-wrap--atom';
          parts.push(`<span class="${cls}">${html}</span>`);
        } catch {
          parts.push(`<code>${escapeHtml(expr)}</code>`);
        }
        i = end + 1;
        continue;
      }
    }
    // Inline code `...`
    if (input[i] === '`') {
      const end = input.indexOf('`', i + 1);
      if (end !== -1) {
        parts.push(`<code class="inline-code">${escapeHtml(input.slice(i + 1, end))}</code>`);
        i = end + 1;
        continue;
      }
    }
    // Bold **...**
    if (input[i] === '*' && input[i + 1] === '*') {
      const end = input.indexOf('**', i + 2);
      if (end !== -1) {
        parts.push(`<strong>${renderInlineRich(input.slice(i + 2, end))}</strong>`);
        i = end + 2;
        continue;
      }
    }
    // Plain char until next special delimiter
    let next = input.length;
    for (const ch of ['$', '`', '*']) {
      const idx = input.indexOf(ch, i + 1);
      if (idx !== -1 && idx < next) next = idx;
    }
    parts.push(renderPlainAtomMath(input.slice(i, next)));
    i = next;
  }
  return parts.join('');
}

const studyData = JSON.parse(fs.readFileSync(path.join(dataDir, 'studyData.json'), 'utf-8'));
const blueprintSource = JSON.parse(fs.readFileSync(path.join(dataDir, 'blueprintSource.json'), 'utf-8'));

// 1. Generate studyIndex.generated.ts
const studyIndex = {
  meta: studyData.meta,
  chapters: studyData.chapters,
  cardIndex: studyData.knowledgeCards.map((c) => ({
    id: c.id,
    chapterId: c.chapterId,
    title: c.title,
    syllabusTag: c.syllabusTag,
    anchorCount: (c.anchors || []).length,
    searchText: [
      c.title,
      c.syllabusTag,
      c.pptPriority?.source || '',
      ...(c.pptPriority?.points || []),
      c.pptPriority?.diffNote || '',
      ...(c.anchors || []).map((a) => `${a.section} ${a.highlight} ${a.marginNote}`),
    ]
      .join(' ')
      .toLowerCase(),
  })),
  problemIndex: studyData.problems.map((p) => ({
    id: p.id,
    chapterId: p.chapterId,
    title: p.title,
    sourceBadge: p.sourceBadge,
    typeLabel: p.typeLabel,
    searchText: [
      p.title,
      p.sourceBadge,
      p.typeLabel,
      p.pptRef || '',
      p.stem || '',
      p.closingRecap?.oneSentenceCore || '',
    ]
      .join(' ')
      .toLowerCase(),
  })),
};

const studyIndexTs = `/* AUTO-GENERATED by scripts/prerender_static.mjs — DO NOT EDIT BY HAND */
import type { Chapter, StudyData } from '../types';

export interface StudyCardSummary {
  id: string;
  chapterId: string;
  title: string;
  syllabusTag: string;
  anchorCount: number;
  searchText: string;
}

export interface StudyProblemSummary {
  id: string;
  chapterId: string;
  title: string;
  sourceBadge: string;
  typeLabel: string;
  searchText: string;
}

export interface StudyIndex {
  meta: StudyData['meta'];
  chapters: Chapter[];
  cardIndex: StudyCardSummary[];
  problemIndex: StudyProblemSummary[];
}

export const STUDY_INDEX: StudyIndex = ${JSON.stringify(studyIndex, null, 2)};
`;
fs.writeFileSync(path.join(dataDir, 'studyIndex.generated.ts'), studyIndexTs, 'utf-8');

// 2. Generate blueprintHtml.generated.ts
const renderedBlueprints = blueprintSource.map((b) => ({
  chapterId: b.chapterId,
  layerTag: b.layerTag,
  sectionsHtml: (b.sections || []).map(renderInlineRich),
  formulasHtml: (b.formulas || []).map(renderInlineRich),
  examTrapsHtml: renderInlineRich(b.examTraps || ''),
  pptFile: b.pptFile,
  textbookDoc: b.textbookDoc,
}));

const blueprintTs = `/* AUTO-GENERATED by scripts/prerender_static.mjs — DO NOT EDIT BY HAND */
export interface RenderedChapterBlueprint {
  chapterId: string;
  layerTag: string;
  sectionsHtml: string[];
  formulasHtml: string[];
  examTrapsHtml: string;
  pptFile: string;
  textbookDoc: string;
}

export const RENDERED_CHAPTER_BLUEPRINTS: RenderedChapterBlueprint[] = ${JSON.stringify(renderedBlueprints, null, 2)};
`;
fs.writeFileSync(path.join(dataDir, 'blueprintHtml.generated.ts'), blueprintTs, 'utf-8');

console.log(
  `[prerender_static] Generated studyIndex (${studyIndex.cardIndex.length} cards, ${studyIndex.problemIndex.length} problems) & blueprintHtml (${renderedBlueprints.length} chapters).`,
);
