export type PiiKind = 'EMAIL' | 'PHONE' | 'ADDRESS' | 'NRIC' | 'SSN' | 'AADHAAR';

export interface PiiReplacement {
  readonly placeholder: string;
  readonly original: string;
  readonly kind: PiiKind;
}

export interface PiiRedaction {
  readonly redacted: string;
  readonly replacements: readonly PiiReplacement[];
}

export interface RedactOptions {
  readonly allowContactFields?: boolean;
}

interface PiiPattern {
  readonly kind: PiiKind;
  readonly source: string;
  readonly flags: string;
}

interface PiiHit {
  readonly kind: PiiKind;
  readonly start: number;
  readonly end: number;
  readonly value: string;
}

interface RedactState {
  assigned: Map<string, string>;
  counts: Record<PiiKind, number>;
  replacements: PiiReplacement[];
}

const PATTERNS: readonly PiiPattern[] = [
  { kind: 'EMAIL', flags: 'g', source: String.raw`\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b` },
  { kind: 'NRIC', flags: 'g', source: String.raw`\b[STFG]\d{7}[A-Z]\b` },
  { kind: 'SSN', flags: 'g', source: String.raw`\b\d{3}-\d{2}-\d{4}\b` },
  { kind: 'AADHAAR', flags: 'g', source: String.raw`\b(?:\d{4}[ \-]\d{4}[ \-]\d{4}|\d{12})\b` },
  {
    kind: 'PHONE',
    flags: 'g',
    source: String.raw`(?<!\d)(?:\+\d{1,3}[\s.\-]?)?(?:\(\d{3}\)|\d{3})[\s.\-]\d{3}[\s.\-]\d{4}(?!\d)|(?<!\d)\+\d{1,3}[\s.\-]\d{4}[\s.\-]\d{4}(?!\d)`,
  },
  {
    kind: 'ADDRESS',
    flags: 'gi',
    source: String.raw`\b\d{1,6}\s+(?:[A-Za-z0-9.'\-]+\s+){1,6}(?:Boulevard|Avenue|Street|Court|Drive|Place|Lane|Road|Way|Blvd|Ave|St|Ct|Dr|Pl|Ln|Rd)\b`,
  },
];

export function redactPii(text: string, options?: RedactOptions): PiiRedaction {
  if (options?.allowContactFields === true) return { redacted: text, replacements: [] };
  return applyRedaction(text);
}

export function restorePii(text: string, redaction: PiiRedaction): string {
  const ordered = [...redaction.replacements].sort(byPlaceholderLength);
  return ordered.reduce(swapPlaceholder, text);
}

export function restoreJsonValue(value: unknown, redaction: PiiRedaction): unknown {
  if (typeof value === 'string') return restorePii(value, redaction);
  if (Array.isArray(value)) return value.map((item) => restoreJsonValue(item, redaction));
  if (typeof value === 'object' && value !== null) return restoreObject(value, redaction);
  return value;
}

function applyRedaction(text: string): PiiRedaction {
  const state = createState();
  let cursor = 0;
  let redacted = '';
  let hit = nextHit(text, cursor);
  while (hit !== null && hit.end > cursor) {
    redacted += text.slice(cursor, hit.start);
    redacted += remember(state, hit);
    cursor = hit.end;
    hit = nextHit(text, cursor);
  }
  return { redacted: redacted + text.slice(cursor), replacements: state.replacements };
}

function createState(): RedactState {
  return {
    assigned: new Map(),
    counts: { EMAIL: 0, PHONE: 0, ADDRESS: 0, NRIC: 0, SSN: 0, AADHAAR: 0 },
    replacements: [],
  };
}

function nextHit(text: string, from: number): PiiHit | null {
  let best: PiiHit | null = null;
  for (const pattern of PATTERNS) {
    const hit = firstHit(pattern, text, from);
    if (hit === null) continue;
    if (best === null || hit.start < best.start) best = hit;
  }
  return best;
}

function firstHit(pattern: PiiPattern, text: string, from: number): PiiHit | null {
  const re = new RegExp(pattern.source, pattern.flags);
  for (const match of text.matchAll(re)) {
    if (match.index === undefined || match.index < from) continue;
    return { kind: pattern.kind, start: match.index, end: match.index + match[0].length, value: match[0] };
  }
  return null;
}

function remember(state: RedactState, hit: PiiHit): string {
  const key = `${hit.kind}\u0000${hit.value}`;
  const existing = state.assigned.get(key);
  if (existing !== undefined) return existing;
  const next = state.counts[hit.kind] + 1;
  state.counts[hit.kind] = next;
  const placeholder = `<PII_${hit.kind}_${next}>`;
  state.assigned.set(key, placeholder);
  state.replacements.push({ placeholder, original: hit.value, kind: hit.kind });
  return placeholder;
}

function restoreObject(value: object, redaction: PiiRedaction): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    output[key] = restoreJsonValue(item, redaction);
  }
  return output;
}

function byPlaceholderLength(left: PiiReplacement, right: PiiReplacement): number {
  return right.placeholder.length - left.placeholder.length;
}

function swapPlaceholder(text: string, item: PiiReplacement): string {
  return text.split(item.placeholder).join(item.original);
}
