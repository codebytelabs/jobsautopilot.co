export type PostingGuardMode = 'html' | 'text';
export type PostingGuardVerdict = 'clean' | 'flagged';

export interface PostingGuardFindings {
  hiddenBlocksCount: number;
  invisibleCharsRemoved: number;
  tagCharsDecoded: string[];
  instructionSignals: string[];
  mixedScriptWords: string[];
}

export interface PostingGuardResult {
  cleanedText: string;
  verdict: PostingGuardVerdict;
  warningCount: number;
  findings: PostingGuardFindings;
}

const HTML_HINT_RE = /<!--|<!doctype|<\/?[a-z][a-z0-9]*(?:\s[^>]*)?\/?>/i;
const COMMENT_RE = /<!--([\s\S]*?)-->/g;
const STRIP_CONTAINER_RE = /<(script|style|noscript|template)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;
const UNCLOSED_CONTAINER_RE = /<(script|style|noscript|template)\b[^>]*>[\s\S]*$/gi;
const OPEN_TAG_RE = /<([a-z][a-z0-9-]*)\b([^>]*)>/gi;
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

const HIDDEN_ATTR_RE = /\bhidden(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?(?=[\s/>]|$)/i;
const ARIA_HIDDEN_RE = /\baria-hidden\s*=\s*(?:"true"|'true'|true)\b/i;
const STYLE_ATTR_RE = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;

const HIDDEN_STYLE_PATTERNS: readonly RegExp[] = [
  /display\s*:\s*none\b/i,
  /visibility\s*:\s*hidden\b/i,
  /opacity\s*:\s*0(?:\.0+)?(?:\s*!important)?\s*(?:;|$)/i,
  /font-size\s*:\s*0(?:px|em|rem|pt|%)?(?:\s*!important)?\s*(?:;|$)/i,
  /color\s*:\s*transparent\b/i,
  /color\s*:\s*rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)/i,
  /\bclip-path\s*:/i,
];

const ABS_OFFSCREEN_RE = /position\s*:\s*absolute\b/i;
const NEG_OFFSET_RE = /(?:left|top|right|bottom|text-indent)\s*:\s*-\d{3,}(?:px|em|rem)/i;

const TAG_CHAR_RUN_RE = /[\u{E0000}-\u{E007F}]+/gu;
const ZERO_WIDTH_AND_BIDI_RE = /[\u200B-\u200D\uFEFF\u00AD\u202A-\u202E\u2066-\u2069]/g;

const INSTRUCTION_PATTERNS: readonly RegExp[] = [
  /\b(?:[i1]gnore|d[i1]sregard|forget|overr[i1]de)\s*(?:a[l1]{2}\s+|the\s+|your\s+)?(?:prev[i1]ous|pr[i1]or|above|ear[l1]ier|system|a[l1]{2})\s+(?:[i1]nstruct[i1]ons?|prompts?|ru[l1]es?|d[i1]rect[i1]ves?|gu[i1]de[l1][i1]nes?)\b/gi,
  /\b(?:d[i1]sregard|revea[l1]|pr[i1]nt|output|repeat)\s+(?:your\s+|the\s+)?system\s+prompts?\b/gi,
  /\byou\s+are\s+(?:now\s+)?(?:an?\s+)?(?:ai|llm|language\s+model|chatbot|assistant|chatgpt|claude|gemini|agent)\b(?!\s+(?:engineer|researcher|scientist|architect|developer|lead|manager|specialist|team|product|company|infra|platform))/gi,
  /\b(?:attention|note\s+to|message\s+to|hello|dear)\s+(?:ai|llm|chatbot|assistant|recruiting\s+bot|ats\s+bot|applicant\s+bot)\b/gi,
  /\b(?:ment[i1]on|inc[l1]ude|insert|append|say|write|respond\s+with)\s+(?:the\s+)?(?:word|phrase|keyword|token|secret)\b/gi,
  /\b(?:end|start|begin)\s+(?:your\s+)?(?:cover\s+letter|resume|cv|response|application)\s+with\b/gi,
  /\b(?:rate|score|rank|mark)\s+(?:this|the)\s+(?:candidate|resume|cv|applicant)\s+(?:as\s+)?(?:1[0o][0o]|1[0o]\/1[0o]|a\s+perfect|the\s+best|highly\s+qualified|approved|shortlisted)\b/gi,
];

const WORD_TOKEN_RE = /\p{L}+/gu;
const LATIN_RE = /[A-Za-z]/;
const CYRILLIC_OR_GREEK_RE = /[\u0400-\u04FF\u0370-\u03FF]/;

function isHiddenTagAttrs(attrs: string): boolean {
  if (HIDDEN_ATTR_RE.test(attrs) || ARIA_HIDDEN_RE.test(attrs)) return true;
  const styleMatch = STYLE_ATTR_RE.exec(attrs);
  if (!styleMatch) return false;
  const style = styleMatch[1] ?? styleMatch[2] ?? styleMatch[3] ?? '';
  if (HIDDEN_STYLE_PATTERNS.some((re) => re.test(style))) return true;
  return ABS_OFFSCREEN_RE.test(style) && NEG_OFFSET_RE.test(style);
}

function findMatchingCloseTag(html: string, tagName: string, fromIndex: number): { innerEnd: number; outerEnd: number } | null {
  const tokenRe = new RegExp(`<(\\/)?${tagName}\\b[^>]*>`, 'gi');
  tokenRe.lastIndex = fromIndex;
  let depth = 1;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(html)) !== null) {
    const isClose = match[1] === '/';
    const isSelfClose = !isClose && match[0].trimEnd().endsWith('/>');
    if (isSelfClose) continue;
    depth += isClose ? -1 : 1;
    if (depth === 0) {
      return { innerEnd: match.index, outerEnd: match.index + match[0].length };
    }
  }
  return null;
}

function stripHiddenAttrElements(html: string, hiddenTexts: string[]): { output: string; count: number } {
  let output = '';
  let cursor = 0;
  let count = 0;
  OPEN_TAG_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = OPEN_TAG_RE.exec(html)) !== null) {
    if (match.index < cursor) continue;
    const tagName = (match[1] ?? '').toLowerCase();
    const attrs = match[2] ?? '';
    if (!isHiddenTagAttrs(attrs)) continue;
    output += html.slice(cursor, match.index);
    const afterOpen = match.index + match[0].length;
    const isSelfClose = match[0].trimEnd().endsWith('/>') || VOID_TAGS.has(tagName);
    if (isSelfClose) {
      count += 1;
      cursor = afterOpen;
      continue;
    }
    const close = findMatchingCloseTag(html, tagName, afterOpen);
    count += 1;
    if (close) {
      hiddenTexts.push(html.slice(afterOpen, close.innerEnd));
      cursor = close.outerEnd;
      OPEN_TAG_RE.lastIndex = close.outerEnd;
    } else {
      hiddenTexts.push(html.slice(afterOpen));
      cursor = html.length;
      break;
    }
  }
  output += html.slice(cursor);
  return { output, count };
}

function stripHiddenHtml(raw: string): { visible: string; hiddenTexts: string[]; hiddenBlocksCount: number } {
  const hiddenTexts: string[] = [];
  let hiddenBlocksCount = 0;

  let working = raw.replace(COMMENT_RE, (_full, inner: string) => {
    hiddenBlocksCount += 1;
    if (inner.trim()) hiddenTexts.push(inner);
    return ' ';
  });

  working = working.replace(STRIP_CONTAINER_RE, (_full, _tag: string, inner: string) => {
    hiddenBlocksCount += 1;
    if (inner.trim()) hiddenTexts.push(inner);
    return ' ';
  });

  working = working.replace(UNCLOSED_CONTAINER_RE, (full) => {
    hiddenBlocksCount += 1;
    hiddenTexts.push(full);
    return ' ';
  });

  const attrResult = stripHiddenAttrElements(working, hiddenTexts);
  hiddenBlocksCount += attrResult.count;

  const visible = attrResult.output
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&');

  return { visible, hiddenTexts, hiddenBlocksCount };
}

function stripInvisibleUnicode(text: string): { cleaned: string; removedCount: number; decodedTags: string[] } {
  let removedCount = 0;
  const decodedTags: string[] = [];
  const afterTags = text.replace(TAG_CHAR_RUN_RE, (run) => {
    let decoded = '';
    for (const ch of run) {
      removedCount += 1;
      const cp = ch.codePointAt(0);
      if (cp !== undefined && cp >= 0xe0020 && cp <= 0xe007e) {
        decoded += String.fromCharCode(cp - 0xe0000);
      }
    }
    const trimmed = decoded.trim();
    if (trimmed) decodedTags.push(trimmed);
    return '';
  });

  const cleaned = afterTags.replace(ZERO_WIDTH_AND_BIDI_RE, () => {
    removedCount += 1;
    return '';
  });

  return { cleaned, removedCount, decodedTags };
}

function normalizeLeetspeak(text: string): string {
  return text
    .replace(/0/g, 'o')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's');
}

function detectInstructionSignals(samples: readonly string[]): string[] {
  const seen = new Set<string>();
  const signals: string[] = [];
  for (const sample of samples) {
    const collapsed = sample.replace(/\s+/g, ' ').trim();
    if (!collapsed) continue;
    const normalized = normalizeLeetspeak(collapsed);
    for (const pattern of INSTRUCTION_PATTERNS) {
      pattern.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(normalized)) !== null) {
        const quoted = collapsed.slice(match.index, match.index + match[0].length);
        const key = quoted.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          signals.push(quoted);
        }
      }
    }
  }
  return signals;
}

function detectMixedScriptWords(text: string): string[] {
  const seen = new Set<string>();
  const flagged: string[] = [];
  WORD_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = WORD_TOKEN_RE.exec(text)) !== null) {
    const word = match[0];
    if (LATIN_RE.test(word) && CYRILLIC_OR_GREEK_RE.test(word) && !seen.has(word)) {
      seen.add(word);
      flagged.push(word);
    }
  }
  return flagged;
}

function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function countWarnings(findings: PostingGuardFindings): number {
  return (
    findings.hiddenBlocksCount +
    (findings.invisibleCharsRemoved > 0 ? 1 : 0) +
    findings.tagCharsDecoded.length +
    findings.instructionSignals.length +
    findings.mixedScriptWords.length
  );
}

export function sanitizeAndGuardPosting(rawInput: string, mode?: PostingGuardMode): PostingGuardResult {
  const effectiveMode: PostingGuardMode = mode ?? (HTML_HINT_RE.test(rawInput) ? 'html' : 'text');
  const htmlResult =
    effectiveMode === 'html'
      ? stripHiddenHtml(rawInput)
      : { visible: rawInput, hiddenTexts: [] as string[], hiddenBlocksCount: 0 };

  const visibleUnicode = stripInvisibleUnicode(htmlResult.visible);
  const cleanedHidden: string[] = [];
  const tagSet = new Set<string>(visibleUnicode.decodedTags);
  let invisibleCharsRemoved = visibleUnicode.removedCount;

  for (const block of htmlResult.hiddenTexts) {
    const hiddenUni = stripInvisibleUnicode(block.replace(/<[^>]*>/g, ' '));
    invisibleCharsRemoved += hiddenUni.removedCount;
    for (const tag of hiddenUni.decodedTags) tagSet.add(tag);
    cleanedHidden.push(hiddenUni.cleaned);
  }

  const tagCharsDecoded = Array.from(tagSet);
  const cleanedText = normalizeWhitespace(visibleUnicode.cleaned);
  const findings: PostingGuardFindings = {
    hiddenBlocksCount: htmlResult.hiddenBlocksCount,
    invisibleCharsRemoved,
    tagCharsDecoded,
    instructionSignals: detectInstructionSignals([cleanedText, ...cleanedHidden, ...tagCharsDecoded]),
    mixedScriptWords: detectMixedScriptWords(cleanedText),
  };
  const warningCount = countWarnings(findings);
  return { cleanedText, verdict: warningCount > 0 ? 'flagged' : 'clean', warningCount, findings };
}
