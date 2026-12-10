import katex from 'katex';

export type InlineToken =
  | { kind: 'text'; val: string }
  | { kind: 'bold'; val: string }
  | { kind: 'italic'; val: string }
  | { kind: 'code'; val: string }
  | { kind: 'math'; val: string; display: boolean; isFormula: boolean };

const LATEX_HTML_CACHE = new Map<string, string>();
const MAX_CACHE_SIZE = 20000;

const CJK_RE = /[\u4e00-\u9fff]/;
const CJK_CONTEXT_RE = /[\u4e00-\u9fff，。；：！？、（）【】《》「」“”‘’—·～]/;

const GREEK_MAP: Record<string, string> = {
  α: '\\alpha',
  β: '\\beta',
  γ: '\\gamma',
  δ: '\\delta',
  ε: '\\varepsilon',
  ζ: '\\zeta',
  η: '\\eta',
  θ: '\\theta',
  λ: '\\lambda',
  μ: '\\mu',
  ν: '\\nu',
  ξ: '\\xi',
  π: '\\pi',
  ρ: '\\rho',
  σ: '\\sigma',
  τ: '\\tau',
  φ: '\\varphi',
  χ: '\\chi',
  ψ: '\\psi',
  ω: '\\omega',
  Γ: '\\Gamma',
  Δ: '\\Delta',
  Θ: '\\Theta',
  Λ: '\\Lambda',
  Π: '\\Pi',
  Σ: '\\Sigma',
  Φ: '\\Phi',
  Ψ: '\\Psi',
  Ω: '\\Omega',
  ħ: '\\hbar',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '₊': '+',
  '₋': '-',
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
};

const KNOWN_TEXT_VARS = new Set([
  'eV',
  'keV',
  'MeV',
  'GeV',
  'nm',
  'pm',
  'mm',
  'cm',
  'km',
  'Hz',
  'kHz',
  'MHz',
  'GHz',
  'Wb',
  'mH',
  'mF',
  'nF',
  'pF',
  'mC',
  'nC',
  'pC',
  'mT',
  'kV',
  'mV',
  'Pa',
  'kg',
  'ms',
  'ns',
  'us',
  'dB',
  'rad',
  'Ek',
  'Ua',
  'UH',
  'Id',
  'Ic',
  'Ei',
  'Eg',
  'En',
  'we',
  'wm',
  'pe',
  'qi',
  'Ii',
  'ml',
  'ms',
  'dl',
  'dS',
  'dq',
  'dt',
  'dx',
  'dr',
  'dB',
  'dI',
  'dQ',
]);

function convertUnicodeScripts(input: string): string {
  let s = input;
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋]+/g, (run) => {
    const mapped = run
      .split('')
      .map((c) => SUBSCRIPT_MAP[c] ?? c)
      .join('');
    return mapped.length === 1 ? `_${mapped}` : `_{${mapped}}`;
  });
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (run) => {
    const mapped = run
      .split('')
      .map((c) => SUPERSCRIPT_MAP[c] ?? c)
      .join('');
    return mapped.length === 1 ? `^${mapped}` : `^{${mapped}}`;
  });
  return s;
}

/**
 * Normalize Unicode math symbols, Unicode super/subscripts, Greek letters and bare CJK runs
 * inside explicit or auto-generated LaTeX strings so KaTeX renders crisp Computer Modern math
 * and PingFang Chinese inside \text{...}.
 */
export function normalizeTexInput(raw: string): string {
  let s = raw.trim();
  if (!s) return s;

  s = convertUnicodeScripts(s);

  s = s
    .replace(/½/g, '\\frac{1}{2}')
    .replace(/¼/g, '\\frac{1}{4}')
    .replace(/¾/g, '\\frac{3}{4}')
    .replace(/∮/g, '\\oint ')
    .replace(/∫/g, '\\int ')
    .replace(/∂/g, '\\partial ')
    .replace(/∇/g, '\\nabla ')
    .replace(/√\(([^()]+)\)/g, '\\sqrt{$1}')
    .replace(/√([0-9A-Za-z]+)/g, '\\sqrt{$1}')
    .replace(/×/g, ' \\times ')
    .replace(/÷/g, ' \\div ')
    .replace(/≤/g, ' \\le ')
    .replace(/≥/g, ' \\ge ')
    .replace(/≠/g, ' \\neq ')
    .replace(/≈/g, ' \\approx ')
    .replace(/±/g, ' \\pm ')
    .replace(/∈/g, ' \\in ')
    .replace(/⊥/g, ' \\perp ')
    .replace(/∥/g, ' \\parallel ')
    .replace(/∝/g, ' \\propto ')
    .replace(/⇒/g, ' \\Rightarrow ')
    .replace(/↔/g, ' \\leftrightarrow ')
    .replace(/→/g, ' \\to ')
    .replace(/←/g, ' \\leftarrow ')
    .replace(/…/g, ' \\dots ')
    .replace(/·/g, ' \\cdot ')
    .replace(/−/g, '-')
    .replace(/∞/g, ' \\infty ')
    .replace(/°/g, '^\\circ');

  s = s.replace(/[αβγδεζηθλμνξπρστφχψωΓΔΘΛΠΣΦΨΩħ]/g, (ch) => {
    const cmd = GREEK_MAP[ch];
    return cmd ? `${cmd} ` : ch;
  });

  // Wrap bare CJK runs (not already inside \text{...} / \mbox{...} / \textrm{...}) in \text{...}
  if (CJK_RE.test(s)) {
    let out = '';
    let i = 0;
    let inTextDepth = 0;
    const braceStack: boolean[] = [];

    while (i < s.length) {
      if (
        s.startsWith('\\text{', i) ||
        s.startsWith('\\mbox{', i) ||
        s.startsWith('\\textrm{', i)
      ) {
        const openIdx = s.indexOf('{', i);
        out += s.slice(i, openIdx + 1);
        braceStack.push(true);
        inTextDepth += 1;
        i = openIdx + 1;
        continue;
      }
      const ch = s[i];
      if (ch === '\\' && i + 1 < s.length) {
        out += s.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (ch === '{') {
        braceStack.push(false);
        out += ch;
        i += 1;
        continue;
      }
      if (ch === '}') {
        const wasText = braceStack.pop();
        if (wasText) inTextDepth = Math.max(0, inTextDepth - 1);
        out += ch;
        i += 1;
        continue;
      }
      if (inTextDepth === 0 && CJK_RE.test(ch)) {
        let j = i + 1;
        while (j < s.length && (CJK_RE.test(s[j]) || s[j] === '、' || s[j] === '·')) {
          j += 1;
        }
        out += `\\text{${s.slice(i, j)}}`;
        i = j;
        continue;
      }
      out += ch;
      i += 1;
    }
    s = out;
  }

  return s.replace(/\s{2,}/g, ' ').trim();
}

export function renderLatexHtml(expr: string, displayMode: boolean): string {
  const normalized = normalizeTexInput(expr);
  if (!normalized) return '';
  const cacheKey = `${displayMode ? 'D' : 'I'}:${normalized}`;
  const cached = LATEX_HTML_CACHE.get(cacheKey);
  if (cached !== undefined) return cached;

  let html: string;
  try {
    html = katex.renderToString(normalized, {
      throwOnError: false,
      displayMode,
      strict: 'ignore',
    });
  } catch {
    html = expr;
  }

  if (LATEX_HTML_CACHE.size >= MAX_CACHE_SIZE) {
    LATEX_HTML_CACHE.clear();
  }
  LATEX_HTML_CACHE.set(cacheKey, html);
  return html;
}

/**
 * Distinguish multi-term formulas (gets subtle readability emphasis pill & underline)
 * from simple standalone numbers / single variables / simple number+unit atoms.
 */
export function isMultiTermFormula(tex: string): boolean {
  const clean = tex.trim();
  // Pure number or negative number
  if (/^-?\d+(?:\.\d+)?(?:\^\\circ)?$/.test(clean)) return false;
  // Thin-spaced integer
  if (/^\d{1,3}(?:\\,\d{3})+$/.test(clean)) return false;
  // Single upright or italic Latin letter
  if (/^(?:\\mathrm\{[A-Za-z]\}|[A-Za-z])$/.test(clean)) return false;
  // Single letter with simple subscript (e.g. q_0, E_k, R_1)
  if (/^(?:\\vec\{)?[A-Za-z]\}?(?:_(?:\{[A-Za-z0-9]{1,3}\}|[A-Za-z0-9]))?$/.test(clean)) {
    return false;
  }
  // Single Greek symbol (with optional simple subscript like \varepsilon_0, \mu_0, \lambda_C)
  if (
    /^\\(?:alpha|beta|gamma|delta|varepsilon|zeta|eta|theta|lambda|mu|nu|xi|pi|rho|sigma|tau|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Pi|Sigma|Phi|Psi|Omega|hbar)(?:_(?:\{[A-Za-z0-9]{1,3}\}|[A-Za-z0-9]))?$/.test(
      clean,
    )
  ) {
    return false;
  }
  // Simple number + unit or number + c (e.g. 0.8c, 13.6\,\mathrm{eV}, 2.426\,\mathrm{pm}, 81.8\%)
  if (
    /^-?\d+(?:\.\d+)?(?:\\,)?(?:\\mu|\\Omega)?(?:\\mathrm\{[A-Za-z0-9/\\cdot^_{}-]+\}|\\%|\^\\circ|c)$/.test(
      clean,
    )
  ) {
    return false;
  }
  return true;
}

function unitToTex(unit: string): string {
  const u = unit.trim();
  if (u === '%') return '\\%';
  if (u === '°') return '^\\circ';
  if (u === 'Ω') return '\\,\\Omega';
  if (u === 'kΩ') return '\\,\\mathrm{k}\\Omega';
  if (u === 'MΩ') return '\\,\\mathrm{M}\\Omega';
  if (u === 'μs' || u === 'us') return '\\,\\mu\\mathrm{s}';
  if (u === 'μm') return '\\,\\mu\\mathrm{m}';
  if (u === 'μC') return '\\,\\mu\\mathrm{C}';
  if (u === 'μF') return '\\,\\mu\\mathrm{F}';
  if (u === 'μH') return '\\,\\mu\\mathrm{H}';
  if (u === 'μT') return '\\,\\mu\\mathrm{T}';
  if (u === 'μA') return '\\,\\mu\\mathrm{A}';
  if (u === 'm/s²' || u === 'm/s^2') return '\\,\\mathrm{m/s}^2';
  if (u === 'C/m²' || u === 'C/m^2') return '\\,\\mathrm{C/m}^2';
  if (u === 'C/m³' || u === 'C/m^3') return '\\,\\mathrm{C/m}^3';
  if (u === 'J/m³' || u === 'J/m^3') return '\\,\\mathrm{J/m}^3';
  if (u === 'N·m') return '\\,\\mathrm{N\\cdot m}';
  return `\\,\\mathrm{${u}}`;
}

const FORMULA_IDENT_RE =
  /\b(MeV|keV|GeV|eV|GHz|MHz|kHz|Hz|m\/s|V\/m|N\/C|A\/m|C\/m|Wb|mH|mF|nF|pF|mC|nC|pC|mT|kV|mV|Pa|kg|mm|cm|km|nm|pm|ms|ns|rad|dB|Ek|Ua|UH|Id|Ic|Ei|Eg|En|we|wm|pe|qi|Ii|ml|dl|dS|dq|dt|dx|dr|dB|dI|dQ)\b/g;

function plainFormulaToTex(raw: string): string {
  let s = raw.trim();

  if (s.startsWith('{') && s.endsWith('}') && !s.startsWith('\\{')) {
    s = `\\{${s.slice(1, -1)}\\}`;
  }

  s = convertUnicodeScripts(s);
  s = s.replace(/\.{2,3}/g, '\\dots ');
  s = s.replace(/(?<!\\)%/g, '\\%');

  // Function names
  s = s
    .replace(/\b(?:Min|min)\s*(?=[(\[])/g, '\\min')
    .replace(/\b(?:Max|max)\s*(?=[(\[])/g, '\\max')
    .replace(/\bsin(?![a-z])/g, '\\sin ')
    .replace(/\bcos(?![a-z])/g, '\\cos ')
    .replace(/\btan(?![a-z])/g, '\\tan ')
    .replace(/\blog_?2\b/g, '\\log_2 ')
    .replace(/\blog_?10\b/g, '\\log_{10} ')
    .replace(/\bln\b/g, '\\ln ')
    .replace(/\bmod\b/g, '\\bmod ');

  // Single-pass physics identifier & unit replacement
  s = s.replace(FORMULA_IDENT_RE, (tok) => {
    switch (tok) {
      case 'Ek':
        return 'E_k';
      case 'Ua':
        return 'U_a';
      case 'UH':
        return 'U_H';
      case 'Id':
        return 'I_d';
      case 'Ic':
        return 'I_c';
      case 'Ei':
        return 'E_i';
      case 'Eg':
        return 'E_g';
      case 'En':
        return 'E_n';
      case 'we':
        return 'w_e';
      case 'wm':
        return 'w_m';
      case 'pe':
        return 'p_e';
      case 'qi':
        return 'q_i';
      case 'Ii':
        return 'I_i';
      case 'ml':
        return 'm_l';
      case 'dl':
        return '\\mathrm{d}l';
      case 'dS':
        return '\\mathrm{d}S';
      case 'dq':
        return '\\mathrm{d}q';
      case 'dt':
        return '\\mathrm{d}t';
      case 'dx':
        return '\\mathrm{d}x';
      case 'dr':
        return '\\mathrm{d}r';
      case 'dB':
        return '\\mathrm{d}B';
      case 'dI':
        return '\\mathrm{d}I';
      case 'dQ':
        return '\\mathrm{d}Q';
      default:
        return `\\mathrm{${tok}}`;
    }
  });

  // Physics Greek + subscript pairs like εr, μr, λC, ΦB, ΦD, Φe, Φm
  s = s
    .replace(/εr\b/g, '\\varepsilon_r')
    .replace(/μr\b/g, '\\mu_r')
    .replace(/λC\b/g, '\\lambda_C')
    .replace(/ΦB\b/g, '\\Phi_B')
    .replace(/ΦD\b/g, '\\Phi_D')
    .replace(/Φe\b/g, '\\Phi_e')
    .replace(/Φm\b/g, '\\Phi_m');

  // Thin-space between numbers and units inside formulas
  s = s
    .replace(/(\d+(?:\.\d+)?)\s*μ(s|m|C|F|H|T|A)(?![A-Za-z0-9_])/g, '$1\\,\\mu\\mathrm{$2}')
    .replace(
      /(\d+(?:\.\d+)?)\s*\\mathrm\{(MeV|keV|GeV|eV|GHz|MHz|kHz|Hz|m\/s|V\/m|N\/C|A\/m|C\/m|Wb|mH|mF|nF|pF|mC|nC|pC|mT|kV|mV|Pa|kg|mm|cm|km|nm|pm|ms|ns|rad|dB)\}/g,
      '$1\\,\\mathrm{$2}',
    )
    .replace(/(\d+(?:\.\d+)?)\s*([AVTCJHFNWsKm])(?![A-Za-z0-9_])/g, '$1\\,\\mathrm{$2}');

  // Multi-char exponents/subscripts without braces
  s = s.replace(/\^(-?[A-Za-z0-9]{2,})/g, '^{$1}');
  s = s.replace(/(?<![\\])_([A-Za-z0-9]{2,})/g, '_{$1}');

  return normalizeTexInput(s);
}

const GREEK_CHARS = 'αβγδεζηθλμνξπρστφχψωΓΔΘΛΠΣΦΨΩħ';
const UNICODE_SCRIPTS = '₀₁₂₃₄₅₆₇₈₉₊₋⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻';
const NUM = '\\d+(?:\\.\\d+)?';
const UNIT =
  '(?:MeV|keV|GeV|eV|GHz|MHz|kHz|Hz|m\\/s²|m\\/s\\^2|m\\/s|V\\/m|N\\/C|N·m|J\\/m³|J\\/m\\^3|C\\/m³|C\\/m\\^3|C\\/m²|C\\/m\\^2|C\\/m|A\\/m|Wb|mH|μH|mF|μF|nF|pF|mC|μC|nC|pC|mT|μT|μA|kV|mV|kΩ|MΩ|Ω|Pa|kg|μm|mm|cm|km|nm|pm|μs|ms|ns|rad|dB|°|%)';

const MATH_IDENT = `(?:Ek|Ua|UH|Id|Ic|Ei|Eg|En|we|wm|pe|qi|Ii|ml|dl|dS|dq|dt|dx|dr|dB|dI|dQ|εr|μr|λC|ΦB|ΦD|Φe|Φm|[A-Za-z](?:_[A-Za-z0-9]+|[${UNICODE_SCRIPTS}]+|\\^(?:\\{[^}]+\\}|-?[A-Za-z0-9]+))?(?![A-Za-z]))`;

const MATH_ATOM = `(?:(?:∮|∫|∂|∇|√\\([^()\\n]+\\)|√[0-9A-Za-z]+)?(?:${NUM}(?:\\s*(?:${UNIT}|[AVTCJHFNWsKmc](?![A-Za-z0-9_]))|[${GREEK_CHARS}${UNICODE_SCRIPTS}]+|\\^(?:\\{[^}]+\\}|-?[A-Za-z0-9]+))?|${MATH_IDENT}(?:\\([A-Za-z0-9]+\\))?|[${GREEK_CHARS}](?:_[A-Za-z0-9]+|[${UNICODE_SCRIPTS}]+|\\^(?:\\{[^}]+\\}|-?[A-Za-z0-9]+))?))`;

const PROTECTED_PATTERNS = [
  'https?:\\/\\/[^\\s)）\\]】]+',
  '[\\w.-]+\\.(?:pdf|pptx?|docx?|xlsx?|png|jpe?g|webp|svg|json|html?|css|tsx?|mjs|txt)\\b',
  '\\b\\d{4}[-–~]\\d{4}\\b',
  '\\b\\d{4}-\\d{2}-\\d{2}\\b',
  '\\b(?:Ch|CH)\\s*\\d+(?:[–~-]\\d+)?\\b',
  '\\bRC_\\d+[A-Za-z0-9_]*\\b',
  '\\b(?:24A|24B|22B|A2|B2|A\\(2\\)|B\\(2\\)|A\\(1\\))\\b',
  '\\b\\d{2}-\\d+(?:[~–-]\\d+)?\\b',
  '\\b(?:PDF|PPT|DOCX|SVG|OCR|HTML|CSS|JSON|Word|LaTeX|KaTeX|MD|SRS|Ctrl\\+[A-Z]|Alt\\+[A-Z]|⌘[A-Z])\\b',
  '¶\\d+',
  '\\bP\\d+(?:[～~-]\\d+)?\\b',
  '(?:表|图|式|题|例)\\s*(?:\\(\\s*\\d+-\\d+\\s*\\)|\\d+-\\d+)',
  '(?<![A-Za-z0-9_])(?:\\(\\d{1,2}\\)|（\\d{1,2}）)(?!\\s*[=+\\-*/×÷^≤≥<>])',
  '(?:^|(?<=[\\s；;]))[A-F]\\.\\s',
  '\\b[A-F]-[A-F]\\b',
  '\\b[NP]型',
].join('|');

const PLAIN_TOKEN_RE = new RegExp(
  [
    // 1: Bare LaTeX set \{...\}
    '(\\\\\\{[^{}\\n]{1,100}\\\\\\})',
    // 2: Bare LaTeX thin-spaced number
    '(\\b\\d{1,3}(?:\\\\,\\d{3})+\\b)',
    // 3: Bare LaTeX braced script or \cmd span
    '((?:[A-Za-z0-9]+[_^]\\{(?:[^{}]|\\{[^{}]*\\})+\\}|\\\\(?:text|mathrm|mathbf|vec|operatorname|dfrac|frac|sqrt|sum|prod|lim|log|ln|sin|cos|tan|min|max|oint|int|partial|nabla|times|cdot|div|pm|le|leq|ge|geq|neq|ne|approx|sim|propto|perp|parallel|to|rightarrow|Rightarrow|in|dots|cdots|ldots|alpha|beta|gamma|delta|varepsilon|eta|theta|lambda|mu|nu|pi|rho|sigma|tau|varphi|omega|Delta|Sigma|Phi|Psi|Omega|hbar|circ|infty|ll|gg)\\b)(?:\\\\[A-Za-z,;:!]+|\\{(?:[^{}]|\\{[^{}]*\\})*\\}|[0-9_^()+\\-*/=<>.,]|\\s+(?![a-z]{3,}\\b)|\\b[A-Za-z]{1,2}\\b)*)',
    // 4: Protected non-math tokens
    `(${PROTECTED_PATTERNS})`,
    // 5: Scientific notation like 1.5×10⁻³ s or 3×10^8 m/s
    `((?<![A-Za-z0-9_.])(?:${NUM}\\s*[×x]\\s*)?10(?:\\^(?:\\{-?\\d+\\}|-?\\d+)|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)(?:\\s*(?:${UNIT}|[AVTCJHFNWsKm](?![A-Za-z0-9_])))?)`,
    // 6: Math sets & intervals
    `(\\{(?=[^{}\\n]*(?:,|\\.{2,}|…|\\^))[0-9A-Za-z^_{}()+\\-*/·×${GREEK_CHARS}\\s,.…]+\\}|\\[(?=[^\\[\\]\\n]*,)\\s*-?[0-9A-Za-z^_{}()+\\-*/·×${GREEK_CHARS}\\s]+,\\s*-?[0-9A-Za-z^_{}()+\\-*/·×${GREEK_CHARS}\\s]+\\])`,
    // 7: Plain-text equations & binary-op expressions
    `(${MATH_ATOM}(?:(?:\\s*(?:=|≠|≤|≥|≈|±|∈|×|÷|·|⊥|∥|∝|\\+|\\s-\\s|<|>)\\s*|\\/)${MATH_ATOM})+(?:\\s*(?:${UNIT}|[AVTCJHFNWsKm](?![A-Za-z0-9_])))?)`,
    // 8: Number + unit (13.6 eV, 2.426 pm, 0.8c, 180°, 81.8%, 1000 km)
    `((?<![A-Za-z0-9_.])(?:${NUM})(?:\\s*${UNIT}|\\s*[AVTCJHFNWsKm](?![A-Za-z0-9_])|c(?![A-Za-z0-9_]))(?![A-Za-z0-9_]))`,
    // 9: Single exponent or math subscript (r², m₀, ε₀, μ₀, 2^k, R_1, v_d, E_k, q₁)
    `((?<![A-Za-z0-9])(?:[A-Za-z0-9${GREEK_CHARS}]+(?:\\^(?:\\{[^}]+\\}|-?[A-Za-z0-9]+)|[${UNICODE_SCRIPTS}]+)|(?:[A-Za-z${GREEK_CHARS}])_(?:\\{[^}]+\\}|[A-Za-z0-9]+))(?![A-Za-z0-9]))`,
    // 10: Greek / integral / differential symbol with optional numeric coeff (2π, Δt, Δx, ħ, ε, μ, Φ, λ, ν, φ, ω, γ)
    `((?<![A-Za-z0-9])(?:${NUM})?[${GREEK_CHARS}∮∫∂∇∞](?:[A-Za-z](?![A-Za-z]))?)`,
    // 11: Normal multi-letter English words & numbered labels (Gauss, Maxwell, Ch11)
    '(\\b[A-Za-z]{2,}(?:[0-9]*)(?:-[A-Za-z0-9]+)*\\b|\\b[A-Za-z]\\d+\\b)',
    // 12: Standalone numbers (11, 17, 575, 0.5)
    `((?<![A-Za-z0-9_.\\-/])${NUM}(?![A-Za-z0-9_.\\-/]))`,
    // 13: Standalone single Latin letter (validated in loop for CJK/math context)
    "((?<![A-Za-z0-9_'/.-])[A-Za-z](?![A-Za-z0-9_'.-]))",
  ].join('|'),
  'g',
);

const UPRIGHT_NODE_LETTERS = new Set(['A', 'B', 'C', 'D', 'E', 'F', 'N', 'P', 'O']);
const UPRIGHT_FOLLOW_RE = /^[类卷组型项点端极板面框]/;
const UPRIGHT_PRECEDE_RE = /(?:选项|选|为|与|和|、|到|向|给|从|在|将|把|称|点|端|卷)$/;

function isCleanEquationMatch(raw: string): boolean {
  const trimmed = raw.trim();
  if (
    !/[=≠≤≥≈±∈×÷·⊥∥∝+<>^_∮∫∂∇√αβγδεζηθλμνξπρστφχψωΓΔΘΛΠΣΦΨΩħ₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/.test(
      trimmed,
    ) &&
    !/\s-\s/.test(trimmed)
  ) {
    if (/^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/.test(trimmed)) return true;
    return false;
  }
  const open = (trimmed.match(/\(/g) ?? []).length;
  const close = (trimmed.match(/\)/g) ?? []).length;
  if (open !== close) return false;
  const words = trimmed.match(/[A-Za-z]{2,}/g) ?? [];
  for (const w of words) {
    if (
      !KNOWN_TEXT_VARS.has(w) &&
      !/^(?:min|max|Min|Max|log|ln|sin|cos|tan|mod|rad|exp|lim)$/.test(w)
    ) {
      return false;
    }
  }
  return true;
}

function pushText(out: InlineToken[], text: string) {
  if (!text) return;
  const prev = out[out.length - 1];
  if (prev && prev.kind === 'text') {
    prev.val += text;
  } else {
    out.push({ kind: 'text', val: text });
  }
}

export function tokenizePlainSegmentAutoLatex(segment: string): InlineToken[] {
  if (!segment) return [];
  const out: InlineToken[] = [];

  PLAIN_TOKEN_RE.lastIndex = 0;
  let last = 0;
  let m: RegExpExecArray | null;

  while ((m = PLAIN_TOKEN_RE.exec(segment)) !== null) {
    if (m.index > last) {
      pushText(out, segment.slice(last, m.index));
    }

    const full = m[0];

    if (m[1] !== undefined) {
      out.push({ kind: 'math', val: m[1], display: false, isFormula: true });
    } else if (m[2] !== undefined) {
      out.push({ kind: 'math', val: m[2], display: false, isFormula: false });
    } else if (m[3] !== undefined) {
      let trimmed = m[3].replace(/[\s.,;:!?]+$/, '');
      while (
        trimmed.endsWith(')') &&
        (trimmed.match(/\(/g)?.length ?? 0) < (trimmed.match(/\)/g)?.length ?? 0)
      ) {
        trimmed = trimmed.slice(0, -1).replace(/[\s.,;:!?]+$/, '');
      }
      const trailing = m[3].slice(trimmed.length);
      if (trimmed) {
        out.push({
          kind: 'math',
          val: trimmed,
          display: false,
          isFormula: isMultiTermFormula(trimmed),
        });
      }
      if (trailing) pushText(out, trailing);
    } else if (m[4] !== undefined) {
      pushText(out, m[4]);
    } else if (m[5] !== undefined) {
      const tex = plainFormulaToTex(m[5].replace(/x/g, '×'));
      out.push({ kind: 'math', val: tex, display: false, isFormula: false });
    } else if (m[6] !== undefined) {
      const tex = plainFormulaToTex(m[6]);
      out.push({ kind: 'math', val: tex, display: false, isFormula: true });
    } else if (m[7] !== undefined) {
      const rawEq = m[7];
      const leadSp = rawEq.match(/^\s*/)?.[0] ?? '';
      const trailSp = rawEq.match(/\s*$/)?.[0] ?? '';
      const coreEq = rawEq.trim();
      if (isCleanEquationMatch(coreEq)) {
        if (leadSp) pushText(out, leadSp);
        const tex = plainFormulaToTex(coreEq);
        out.push({ kind: 'math', val: tex, display: false, isFormula: isMultiTermFormula(tex) });
        if (trailSp) pushText(out, trailSp);
      } else {
        pushText(out, rawEq);
      }
    } else if (m[8] !== undefined) {
      const um = m[8].match(/^(\d+(?:\.\d+)?)\s*(.+)$/);
      if (um) {
        const tex = um[2] === 'c' ? `${um[1]}c` : `${um[1]}${unitToTex(um[2])}`;
        out.push({ kind: 'math', val: tex, display: false, isFormula: false });
      } else {
        pushText(out, m[8]);
      }
    } else if (m[9] !== undefined) {
      const tex = plainFormulaToTex(m[9]);
      out.push({ kind: 'math', val: tex, display: false, isFormula: isMultiTermFormula(tex) });
    } else if (m[10] !== undefined) {
      const tex = plainFormulaToTex(m[10]);
      out.push({ kind: 'math', val: tex, display: false, isFormula: isMultiTermFormula(tex) });
    } else if (m[11] !== undefined) {
      pushText(out, m[11]);
    } else if (m[12] !== undefined) {
      out.push({ kind: 'math', val: m[12], display: false, isFormula: false });
    } else if (m[13] !== undefined) {
      const ch = m[13];
      const before = segment.slice(Math.max(0, m.index - 6), m.index).trimEnd();
      const after = segment.slice(m.index + 1, Math.min(segment.length, m.index + 7)).trimStart();
      const leftChar = before.slice(-1);
      const rightChar = after.slice(0, 1);

      const inEnglishProse =
        (/[A-Za-z]/.test(leftChar) && /[A-Za-z]/.test(rightChar)) ||
        (ch === 'a' && /^[A-Za-z]/.test(after)) ||
        (ch === 'A' && /^[a-z]/.test(after)) ||
        (ch === 'I' && /^[a-z]/.test(after));

      const hasCjkOrMathContext =
        CJK_CONTEXT_RE.test(leftChar) ||
        CJK_CONTEXT_RE.test(rightChar) ||
        (before === '' && CJK_CONTEXT_RE.test(rightChar)) ||
        (after === '' && CJK_CONTEXT_RE.test(leftChar));

      if (!inEnglishProse && hasCjkOrMathContext) {
        const useUpright =
          UPRIGHT_NODE_LETTERS.has(ch) &&
          (UPRIGHT_FOLLOW_RE.test(after) || UPRIGHT_PRECEDE_RE.test(before));
        out.push({
          kind: 'math',
          val: useUpright ? `\\mathrm{${ch}}` : ch,
          display: false,
          isFormula: false,
        });
      } else {
        pushText(out, ch);
      }
    } else {
      pushText(out, full);
    }

    last = m.index + full.length;
  }

  if (last < segment.length) {
    pushText(out, segment.slice(last));
  }

  return out;
}

const DELIMITED_RE = /\$\$([^$]+)\$\$|\$([^$\n]+)\$|\*\*([\s\S]+?)\*\*|`([^`\n]+)`|\*([^*\n]+)\*/g;

export function tokenizeRichInline(text: string, enableAutoLatex = true): InlineToken[] {
  if (!text) return [];
  const out: InlineToken[] = [];
  DELIMITED_RE.lastIndex = 0;
  let last = 0;
  let m: RegExpExecArray | null;

  const emitPlain = (plain: string) => {
    if (!plain) return;
    if (!enableAutoLatex) {
      pushText(out, plain);
      return;
    }
    for (const tok of tokenizePlainSegmentAutoLatex(plain)) {
      if (tok.kind === 'text') {
        pushText(out, tok.val);
      } else {
        out.push(tok);
      }
    }
  };

  while ((m = DELIMITED_RE.exec(text)) !== null) {
    if (m.index > last) {
      emitPlain(text.slice(last, m.index));
    }
    if (m[1] !== undefined) {
      out.push({ kind: 'math', val: m[1], display: true, isFormula: true });
    } else if (m[2] !== undefined) {
      out.push({
        kind: 'math',
        val: m[2],
        display: false,
        isFormula: isMultiTermFormula(m[2]),
      });
    } else if (m[3] !== undefined) {
      out.push({ kind: 'bold', val: m[3] });
    } else if (m[4] !== undefined) {
      out.push({ kind: 'code', val: m[4] });
    } else if (m[5] !== undefined) {
      out.push({ kind: 'italic', val: m[5] });
    }
    last = m.index + m[0].length;
  }

  if (last < text.length) {
    emitPlain(text.slice(last));
  }

  return out;
}
