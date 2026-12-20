export interface NormalizedSource {
  readonly rawText: string;
  readonly rawLower: string;
  readonly rawFolded: string;
  readonly rawDigits: string;
  readonly rawAlphaNum: string;
  readonly rawNumbersNoComma: string;
  readonly rawUrls: string;
  readonly rawTokens: ReadonlySet<string>;
}

export const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'for', 'with', 'on', 'at',
  'by', 'from', 'as', 'pte', 'ltd', 'inc', 'llc', 'corp', 'gmbh', 'plc', 'co',
]);

export const SWE_GUARDS: ReadonlyArray<{ pattern: RegExp; requireRe: RegExp; label: string }> = [
  { pattern: /\bllm\s+evals?\b/i, requireRe: /\b(?:llm|model)\s+evals?\b/i, label: 'LLM Evals' },
  { pattern: /\bai\s*(?:&|and)\s*ml\s+platform\s+engineer\b/i, requireRe: /\bai\s*(?:&|and)\s*ml\s+platform\s+engineer\b/i, label: 'AI & ML Platform Engineer' },
  { pattern: /\bai\s+platform\s+engineer\b/i, requireRe: /\bai\s+platform\s+engineer\b/i, label: 'AI Platform Engineer' },
  { pattern: /\bsoftware\s*(?:&|and)\s*platform\s+engineer\b/i, requireRe: /\bsoftware\s*(?:&|and)\s*platform\s+engineer\b/i, label: 'Software & Platform Engineer' },
  { pattern: /\bparsed\s+cv\s+history\b/i, requireRe: /\bparsed\s+cv\s+history\b/i, label: 'Parsed CV History' },
];

export function foldText(s: string): string {
  return s.normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

export function alphaNum(s: string): string {
  return foldText(s).replace(/[^a-z0-9]/g, '');
}

export function tokenize(s: string): string[] {
  return (foldText(s).match(/[a-z0-9+#.-]+/g) ?? []).map((t) => t.replace(/^[.-]+|[.-]+$/g, '')).filter(Boolean);
}

export function buildSource(rawText: string): NormalizedSource {
  const rawLower = rawText.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
  const rawFolded = foldText(rawText);
  return {
    rawText,
    rawLower,
    rawFolded,
    rawDigits: rawText.replace(/\D/g, ''),
    rawAlphaNum: alphaNum(rawText),
    rawNumbersNoComma: rawText.replace(/,/g, ''),
    rawUrls: rawFolded.replace(/https?:\/\/(?:www\.)?/g, ''),
    rawTokens: new Set(tokenize(rawText)),
  };
}

export function findSweHallucination(text: string, rawText: string): string | null {
  for (const g of SWE_GUARDS) {
    if (g.pattern.test(text) && !g.requireRe.test(rawText)) return g.label;
  }
  return null;
}

export function hasEntityMatch(value: string, src: NormalizedSource): boolean {
  const folded = foldText(value);
  if (!folded) return true;
  if (folded.length <= 2) return src.rawTokens.has(folded);
  if (src.rawFolded.includes(folded)) return true;
  const an = alphaNum(value);
  if (an.length >= 3 && src.rawAlphaNum.includes(an)) return true;
  const tokens = tokenize(value).filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  if (tokens.length === 0) return false;
  const hits = tokens.filter((t) => src.rawTokens.has(t) || src.rawFolded.includes(t)).length;
  return hits / tokens.length >= 0.5;
}

export function hasVerifiedYears(value: string, src: NormalizedSource): boolean {
  const years = value.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  return years.every((y) => src.rawFolded.includes(y));
}

export function findUnverifiedNumbers(text: string, src: NormalizedSource): string[] {
  const clean = text.replace(/,/g, '');
  const nums = clean.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
  const bad: string[] = [];
  for (const n of nums) {
    const escaped = n.replace('.', '\\.');
    if (!new RegExp(`(?<!\\d)${escaped}(?!\\d)`).test(src.rawNumbersNoComma)) bad.push(n);
  }
  return bad;
}

export function isUrlVerified(url: string, src: NormalizedSource): boolean {
  const norm = foldText(url).replace(/^https?:\/\/(?:www\.)?/, '').replace(/\/+$/, '');
  return norm.length > 0 && src.rawUrls.includes(norm);
}

export function isPhoneVerified(phone: string, src: NormalizedSource): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 6 && src.rawDigits.includes(digits);
}
