import { domToBlob } from 'modern-screenshot';

export type CaptureAnswerTone = 'neutral' | 'selected' | 'correct' | 'wrong';

export interface QuestionCaptureOptions {
  sourceEl: HTMLElement;
  answerSummary: string;
  answerTone?: CaptureAnswerTone;
  footerRightText?: string;
  filename?: string;
  minWidth?: number;
  maxWidth?: number;
  scale?: number;
}

export interface QuestionCaptureResult {
  status: 'copied' | 'downloaded';
  blob: Blob;
}

const fontDataUrlCache = new Map<string, Promise<string | null>>();

function parseUnicodeRanges(rangeValue: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const part of rangeValue.split(',')) {
    const token = part.trim().toUpperCase();
    if (!token.startsWith('U+')) continue;
    const body = token.slice(2);
    if (body.includes('-')) {
      const [rawStart, rawEnd] = body.split('-');
      const start = Number.parseInt(rawStart, 16);
      const end = Number.parseInt(rawEnd, 16);
      if (!Number.isNaN(start) && !Number.isNaN(end)) {
        ranges.push([start, end]);
      }
    } else if (body.includes('?')) {
      const start = Number.parseInt(body.replace(/\?/g, '0'), 16);
      const end = Number.parseInt(body.replace(/\?/g, 'F'), 16);
      if (!Number.isNaN(start) && !Number.isNaN(end)) {
        ranges.push([start, end]);
      }
    } else {
      const cp = Number.parseInt(body, 16);
      if (!Number.isNaN(cp)) {
        ranges.push([cp, cp]);
      }
    }
  }
  return ranges;
}

function codePointsMatchUnicodeRange(codePoints: Set<number>, rangeValue: string): boolean {
  const trimmed = rangeValue.trim();
  if (!trimmed) return true;
  const ranges = parseUnicodeRanges(trimmed);
  if (ranges.length === 0) return true;
  for (const cp of codePoints) {
    for (const [start, end] of ranges) {
      if (cp >= start && cp <= end) return true;
    }
  }
  return false;
}

function collectUsedFontFamilies(rootEl: HTMLElement): Set<string> {
  const families = new Set<string>();
  const addFromList = (raw: string) => {
    for (const item of raw.split(',')) {
      const cleaned = item.trim().replace(/^['"]|['"]$/g, '').toLowerCase();
      if (cleaned) families.add(cleaned);
    }
  };

  addFromList(window.getComputedStyle(rootEl).fontFamily);
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT);
  let cur: Node | null = walker.nextNode();
  while (cur) {
    if (cur instanceof Element) {
      addFromList(window.getComputedStyle(cur).fontFamily);
    }
    cur = walker.nextNode();
  }

  // Ensure stretched KaTeX math glyphs never miss any math font family
  if (rootEl.querySelector('.katex')) {
    for (const kf of [
      'katex_main',
      'katex_math',
      'katex_size1',
      'katex_size2',
      'katex_size3',
      'katex_size4',
      'katex_ams',
      'katex_caligraphic',
      'katex_fraktur',
      'katex_sansserif',
      'katex_script',
      'katex_typewriter',
    ]) {
      families.add(kf);
    }
  }

  return families;
}

function collectCodePoints(rootEl: HTMLElement): Set<number> {
  const cps = new Set<number>();
  const text = rootEl.textContent ?? '';
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined) cps.add(cp);
  }
  // Common ASCII punctuation/digits used by KaTeX & numbers
  for (let cp = 0x20; cp <= 0x7e; cp++) {
    cps.add(cp);
  }
  return cps;
}

interface ParsedFontSrc {
  url: string;
  format: string;
}

function pickBestFontSrc(srcValue: string): ParsedFontSrc | null {
  const candidates: ParsedFontSrc[] = [];
  const re = /url\(\s*(['"]?)([^'")]+)\1\s*\)(?:\s*format\(\s*(['"]?)([^'")]+)\3\s*\))?/gi;
  let match: RegExpExecArray | null = re.exec(srcValue);
  while (match) {
    const url = match[2].trim();
    const rawFormat = (match[4] ?? '').trim().toLowerCase();
    const inferredFormat =
      rawFormat ||
      (url.includes('.woff2')
        ? 'woff2'
        : url.includes('.woff')
          ? 'woff'
          : url.includes('.ttf')
            ? 'truetype'
            : url.includes('.otf')
              ? 'opentype'
              : '');
    if (url) {
      candidates.push({ url, format: inferredFormat });
    }
    match = re.exec(srcValue);
  }
  if (candidates.length === 0) return null;
  const priority = ['woff2', 'woff', 'truetype', 'opentype'];
  for (const fmt of priority) {
    const hit = candidates.find((c) => c.format === fmt);
    if (hit) return hit;
  }
  return candidates[0];
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert font blob to data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function fetchFontAsDataUrl(absUrl: string): Promise<string | null> {
  if (absUrl.startsWith('data:')) return Promise.resolve(absUrl);
  const existing = fontDataUrlCache.get(absUrl);
  if (existing) return existing;

  const task = (async () => {
    try {
      const resp = await fetch(absUrl, { cache: 'force-cache' });
      if (!resp.ok) return null;
      const blob = await resp.blob();
      return await blobToDataUrl(blob);
    } catch {
      return null;
    }
  })();

  fontDataUrlCache.set(absUrl, task);
  return task;
}

function collectFontFaceRules(
  rules: CSSRuleList,
  baseHref: string,
  out: Array<{ rule: CSSFontFaceRule; baseHref: string }>,
) {
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSFontFaceRule) {
      out.push({ rule, baseHref });
    } else if ('cssRules' in rule) {
      try {
        const nested = (rule as CSSGroupingRule).cssRules;
        if (nested) collectFontFaceRules(nested, baseHref, out);
      } catch {
        // Ignore restricted nested rules
      }
    }
  }
}

async function buildMatchedFontCss(rootEl: HTMLElement): Promise<string> {
  const usedFamilies = collectUsedFontFamilies(rootEl);
  if (usedFamilies.size === 0) return '';
  const codePoints = collectCodePoints(rootEl);

  const fontFaceRules: Array<{ rule: CSSFontFaceRule; baseHref: string }> = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      if (!sheet.cssRules?.length) continue;
      const baseHref = sheet.href || document.baseURI;
      collectFontFaceRules(sheet.cssRules, baseHref, fontFaceRules);
    } catch {
      // Skip cross-origin sheets that disallow cssRules inspection
    }
  }

  const matchedTasks: Array<Promise<string | null>> = [];
  const seenKeys = new Set<string>();

  for (const { rule, baseHref } of fontFaceRules) {
    const rawFamily = rule.style.getPropertyValue('font-family');
    const cleanFamily = rawFamily.trim().replace(/^['"]|['"]$/g, '').toLowerCase();
    if (!cleanFamily || !usedFamilies.has(cleanFamily)) continue;

    const unicodeRange = rule.style.getPropertyValue('unicode-range');
    if (unicodeRange && !codePointsMatchUnicodeRange(codePoints, unicodeRange)) {
      continue;
    }

    const srcValue = rule.style.getPropertyValue('src');
    const picked = pickBestFontSrc(srcValue);
    if (!picked) continue;

    let absUrl: string;
    try {
      absUrl = new URL(picked.url, baseHref).href;
    } catch {
      continue;
    }

    const fontStyle = rule.style.getPropertyValue('font-style') || 'normal';
    const fontWeight = rule.style.getPropertyValue('font-weight') || '400';
    const dedupeKey = `${cleanFamily}|${fontStyle}|${fontWeight}|${absUrl}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    matchedTasks.push(
      fetchFontAsDataUrl(absUrl).then((dataUrl) => {
        if (!dataUrl) return null;
        const fmtPart = picked.format ? ` format('${picked.format}')` : '';
        const rangePart = unicodeRange ? ` unicode-range: ${unicodeRange};` : '';
        return `@font-face { font-family: ${rawFamily}; font-style: ${fontStyle}; font-weight: ${fontWeight}; src: url("${dataUrl}")${fmtPart};${rangePart} }`;
      }),
    );
  }

  const resolved = await Promise.all(matchedTasks);
  return resolved.filter((item): item is string => Boolean(item)).join('\n');
}

async function waitForImages(rootEl: HTMLElement): Promise<void> {
  const imgs = Array.from(rootEl.querySelectorAll('img'));
  if (imgs.length === 0) return;

  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          img.loading = 'eager';
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve();
          };
          const timer = window.setTimeout(finish, 4000);
          const done = () => {
            window.clearTimeout(timer);
            finish();
          };
          if (img.complete && img.naturalWidth > 0) {
            if (typeof img.decode === 'function') {
              img.decode().then(done, done);
            } else {
              done();
            }
            return;
          }
          img.addEventListener('load', () => {
            if (typeof img.decode === 'function') {
              img.decode().then(done, done);
            } else {
              done();
            }
          }, { once: true });
          img.addEventListener('error', done, { once: true });
        }),
    ),
  );
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function renderQuestionCaptureBlob(
  options: QuestionCaptureOptions,
): Promise<Blob> {
  const {
    sourceEl,
    answerSummary,
    answerTone = 'neutral',
    footerRightText = '大学物理 A(2) · 不含解析',
    minWidth = 580,
    maxWidth = 820,
    scale = 2,
  } = options;

  const sourceRect = sourceEl.getBoundingClientRect();
  const targetWidth = Math.round(
    Math.min(Math.max(sourceRect.width || 720, minWidth), maxWidth),
  );

  // Snapshot live form field values before cloning
  const liveTextareaValues = Array.from(sourceEl.querySelectorAll('textarea')).map(
    (ta) => ta.value,
  );
  const liveInputValues = Array.from(sourceEl.querySelectorAll('input')).map((inp) => ({
    value: inp.value,
    checked: inp.checked,
  }));

  const clonedContent = sourceEl.cloneNode(true) as HTMLElement;

  // Sync live input values onto cloned inputs (e.g. DiagramRenderer sliders)
  const clonedInputs = Array.from(clonedContent.querySelectorAll('input'));
  clonedInputs.forEach((inp, idx) => {
    const snap = liveInputValues[idx];
    if (!snap) return;
    inp.value = snap.value;
    inp.setAttribute('value', snap.value);
    if (inp.type === 'checkbox' || inp.type === 'radio') {
      inp.checked = snap.checked;
      if (snap.checked) inp.setAttribute('checked', 'checked');
      else inp.removeAttribute('checked');
    }
  });

  // Replace textareas with full-height readable blocks so long written answers are never clipped
  const clonedTextareas = Array.from(clonedContent.querySelectorAll('textarea'));
  clonedTextareas.forEach((ta, idx) => {
    const rawValue = (liveTextareaValues[idx] ?? '').trim();
    if (!rawValue) {
      ta.remove();
      return;
    }
    const draftBox = document.createElement('div');
    draftBox.className = 'capture-draft-readonly';
    const labelEl = document.createElement('div');
    labelEl.className = 'capture-draft-readonly__label';
    labelEl.textContent = '我的作答';
    const textEl = document.createElement('div');
    textEl.className = 'capture-draft-readonly__text';
    textEl.textContent = rawValue;
    draftBox.appendChild(labelEl);
    draftBox.appendChild(textEl);
    ta.replaceWith(draftBox);
  });

  // Strip UI controls, buttons, keyboard tips, and excluded answer hints
  for (const ignored of Array.from(clonedContent.querySelectorAll('[data-capture-ignore="true"]'))) {
    ignored.remove();
  }

  // Remove draft wrappers that became empty after removing action buttons and blank textareas
  for (const wrap of Array.from(clonedContent.querySelectorAll('.practice-draft-wrap'))) {
    if (wrap.children.length === 0 && !(wrap.textContent ?? '').trim()) {
      wrap.remove();
    }
  }

  const stage = document.createElement('div');
  stage.className = 'question-capture-stage';
  stage.setAttribute('aria-hidden', 'true');

  const frame = document.createElement('div');
  frame.className = 'question-capture-frame';
  frame.style.width = `${targetWidth}px`;
  frame.appendChild(clonedContent);

  // Append clean "我的作答" summary bar at bottom of captured image
  const footer = document.createElement('div');
  footer.className = 'capture-answer-footer';

  const summaryPill = document.createElement('span');
  summaryPill.className = `capture-answer-footer__pill capture-answer-footer__pill--${answerTone}`;
  summaryPill.textContent = answerSummary;

  const metaStamp = document.createElement('span');
  metaStamp.className = 'capture-answer-footer__meta';
  metaStamp.textContent = footerRightText;

  footer.appendChild(summaryPill);
  footer.appendChild(metaStamp);
  frame.appendChild(footer);

  stage.appendChild(frame);
  document.body.appendChild(stage);

  try {
    await document.fonts.ready;
    await waitForImages(frame);
    await nextAnimationFrame();

    const frameStyle = window.getComputedStyle(frame);
    const rootStyle = window.getComputedStyle(document.documentElement);
    const bgColor =
      frameStyle.backgroundColor && frameStyle.backgroundColor !== 'rgba(0, 0, 0, 0)'
        ? frameStyle.backgroundColor
        : rootStyle.getPropertyValue('--color-canvas').trim() || '#FFF6E6';

    const fontCssText = await buildMatchedFontCss(frame);

    const blob = await domToBlob(frame, {
      scale,
      backgroundColor: bgColor,
      type: 'image/png',
      font: fontCssText ? { cssText: fontCssText } : false,
      features: {
        copyScrollbar: false,
      },
    });

    if (!blob || blob.size === 0) {
      throw new Error('Generated screenshot blob is empty');
    }

    return blob;
  } finally {
    stage.remove();
  }
}

export async function captureQuestionToClipboard(
  options: QuestionCaptureOptions,
): Promise<QuestionCaptureResult> {
  const filename = options.filename ?? 'phys-question-capture.png';

  // Start rendering synchronously inside the click handler so ClipboardItem(Promise) keeps user activation
  const blobPromise = renderQuestionCaptureBlob(options);

  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': blobPromise,
        }),
      ]);
      const blob = await blobPromise;
      return { status: 'copied', blob };
    } catch {
      const blob = await blobPromise;
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'image/png': blob,
          }),
        ]);
        return { status: 'copied', blob };
      } catch {
        downloadBlob(blob, filename);
        return { status: 'downloaded', blob };
      }
    }
  }

  const blob = await blobPromise;
  downloadBlob(blob, filename);
  return { status: 'downloaded', blob };
}
