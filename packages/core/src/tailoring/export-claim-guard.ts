import type { CanonicalCvDocument } from './cv-document';
import { EXPORT_BLOCKED_UNVERIFIED_CLAIM } from './export';
import { SHORT_TECH_TOKENS, verifyBulletFactsV2 } from './fact-verifier';

export interface ExportClaimGuardInput {
  readonly doc: CanonicalCvDocument;
  readonly sourceFacts: readonly string[];
  readonly attestedSkills?: readonly string[];
  readonly coverText?: string;
}

export type ExportClaimGuardResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: typeof EXPORT_BLOCKED_UNVERIFIED_CLAIM;
      readonly unverified: string[];
      readonly reason: string;
    };

const NUMBER_RE =
  /(?<![A-Za-z0-9])\d+(?:[.,]\d+)?(?:\+|%|x|k|m|b|ms|s|hrs?|yrs?)?(?![A-Za-z0-9])/gi;
const BRACKET_TAG_RE = /\[.*?:.*?\]|\[\.\.\.\]/g;
const BANNED_PUFFERY = [
  'world-class', 'best-in-class', 'unparalleled', 'visionary',
  'synergy', 'guru', 'rockstar', 'ninja',
] as const;
const COVER_STOP_CAPS = new Set([
  'I', 'I\'d', 'I\'m', 'I\'ve', 'I\'ll', 'Dear', 'Hello', 'Hi', 'Best', 'Regards',
  'Sincerely', 'Thanks', 'Thank', 'Hiring', 'Team', 'Manager', 'Recruiting',
]);
const COVER_TOKEN_RE = /(?<![A-Za-z0-9+#.])(?:[A-Za-z][A-Za-z0-9+#.'-]*|\.[A-Za-z][A-Za-z0-9+#.-]*)(?![A-Za-z0-9+#.])/g;

function escapeRe(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normWs(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function containsWholeTerm(haystack: string, term: string): boolean {
  const clean = term.trim();
  if (!clean) return false;
  return new RegExp(`(?<![A-Za-z0-9+#.])${escapeRe(clean)}(?![A-Za-z0-9+#.-])`, 'i').test(haystack);
}

function collectNumbers(texts: readonly string[]): Set<string> {
  const found = new Set<string>();
  for (const text of texts) {
    for (const match of text.matchAll(NUMBER_RE)) {
      found.add(match[0].toLowerCase());
    }
  }
  return found;
}

function verifySkills(
  doc: CanonicalCvDocument,
  combinedFacts: string,
  attestedSet: ReadonlySet<string>,
  unverified: string[],
): void {
  const seen = new Set<string>();
  const allSkills = [...doc.skills, ...doc.skillGroups.flatMap((g) => g.skills)];
  for (const raw of allSkills) {
    const skill = raw.trim();
    const key = skill.toLowerCase();
    if (!skill || seen.has(key)) continue;
    seen.add(key);
    if (attestedSet.has(key) || containsWholeTerm(combinedFacts, skill)) continue;
    unverified.push(`skill:${skill}`);
  }
}

function verifyBullets(
  doc: CanonicalCvDocument,
  exactFacts: ReadonlySet<string>,
  combinedFacts: string,
  allowedSkills: readonly string[],
  unverified: string[],
): void {
  for (const exp of doc.experiences) {
    for (const bullet of exp.bullets) {
      const clean = bullet.trim();
      if (!clean) continue;
      if (exactFacts.has(normWs(clean))) continue;
      const result = verifyBulletFactsV2(combinedFacts, clean, allowedSkills, combinedFacts);
      if (!result.passed) {
        const preview = clean.length > 60 ? `${clean.slice(0, 60)}...` : clean;
        unverified.push(`bullet:${preview} (${result.failures.join(', ')})`);
      }
    }
  }
}

function verifySummary(
  doc: CanonicalCvDocument,
  exactFacts: ReadonlySet<string>,
  factNumbers: ReadonlySet<string>,
  combinedFacts: string,
  attestedSet: ReadonlySet<string>,
  unverified: string[],
): void {
  const summary = doc.summary?.trim();
  if (!summary || exactFacts.has(normWs(summary))) return;
  for (const match of summary.matchAll(NUMBER_RE)) {
    if (!factNumbers.has(match[0].toLowerCase())) {
      unverified.push(`summary_metric:${match[0]}`);
    }
  }
  const lowered = summary.toLowerCase();
  for (const phrase of BANNED_PUFFERY) {
    if (lowered.includes(phrase)) unverified.push(`summary_puffery:${phrase}`);
  }
  if (BRACKET_TAG_RE.test(summary)) unverified.push('summary_bracket_tag');
  BRACKET_TAG_RE.lastIndex = 0;
  verifyProseTechTokens(summary, 'summary_token', combinedFacts, attestedSet, unverified);
}

function isTechOrProperToken(raw: string, isStart: boolean): boolean {
  if (COVER_STOP_CAPS.has(raw) || /^[A-Z]$/.test(raw)) return false;
  const norm = raw.toLowerCase();
  if (SHORT_TECH_TOKENS.has(norm) && (raw !== norm || norm === 'c++' || norm === 'c#' || norm === 'f#' || norm === '.net')) {
    return true;
  }
  if (/[0-9+#]/.test(raw) && /[a-z]/i.test(raw)) return true;
  if (raw.length >= 2 && raw === raw.toUpperCase() && /^[A-Z]+$/.test(raw)) return true;
  if (raw.length > 1 && raw.slice(1) !== raw.slice(1).toLowerCase()) return true;
  return !isStart && raw[0] === raw[0]?.toUpperCase() && /[a-z]/.test(raw);
}

function verifyProseTechTokens(
  text: string,
  prefix: string,
  combinedFacts: string,
  attestedSet: ReadonlySet<string>,
  unverified: string[],
): void {
  for (const match of text.matchAll(COVER_TOKEN_RE)) {
    const raw = match[0].replace(/[.-]+$/, '');
    if (!raw) continue;
    const before = text.slice(0, match.index ?? 0);
    const isStart = !/[A-Za-z0-9]/.test(before) || /[.!?\n]\s*$/.test(before);
    if (!isTechOrProperToken(raw, isStart)) continue;
    const norm = raw.toLowerCase();
    if (attestedSet.has(norm) || containsWholeTerm(combinedFacts, raw)) continue;
    unverified.push(`${prefix}:${raw}`);
  }
}

function verifyCoverText(
  coverText: string,
  factNumbers: ReadonlySet<string>,
  combinedFacts: string,
  attestedSet: ReadonlySet<string>,
  unverified: string[],
): void {
  const clean = coverText.trim();
  if (!clean) return;
  for (const match of clean.matchAll(NUMBER_RE)) {
    if (!factNumbers.has(match[0].toLowerCase())) {
      unverified.push(`cover_metric:${match[0]}`);
    }
  }
  const lowered = clean.toLowerCase();
  for (const phrase of BANNED_PUFFERY) {
    if (lowered.includes(phrase)) unverified.push(`cover_puffery:${phrase}`);
  }
  if (BRACKET_TAG_RE.test(clean)) unverified.push('cover_bracket_tag');
  BRACKET_TAG_RE.lastIndex = 0;
  verifyProseTechTokens(clean, 'cover_token', combinedFacts, attestedSet, unverified);
}

function blockExport(unverified: string[], reason: string): ExportClaimGuardResult {
  return { ok: false, code: EXPORT_BLOCKED_UNVERIFIED_CLAIM, unverified, reason };
}

/** Verifies every bullet, skill, metric, summary, and optional cover claim before export. No opt-out flag exists. */
export function verifyDocumentClaimsBeforeExport(
  input: ExportClaimGuardInput,
): ExportClaimGuardResult {
  const cleanFacts = input.sourceFacts.map((f) => f.trim()).filter(Boolean);
  const attestedList = (input.attestedSkills ?? []).map((s) => s.trim()).filter(Boolean);
  if (cleanFacts.length === 0 && attestedList.length === 0) {
    return blockExport(
      ['missing_source_facts'],
      'Export blocked: no verified candidate source facts or attested skills provided.',
    );
  }
  const exactFacts = new Set(cleanFacts.map(normWs));
  const combinedFacts = [...cleanFacts, ...attestedList].join('\n');
  const attestedSet = new Set(attestedList.map((s) => s.toLowerCase()));
  const factNumbers = collectNumbers(cleanFacts);
  const unverified: string[] = [];

  verifySkills(input.doc, combinedFacts, attestedSet, unverified);
  verifyBullets(input.doc, exactFacts, combinedFacts, attestedList, unverified);
  verifySummary(input.doc, exactFacts, factNumbers, combinedFacts, attestedSet, unverified);
  if (input.coverText) {
    verifyCoverText(input.coverText, factNumbers, combinedFacts, attestedSet, unverified);
  }
  if (unverified.length > 0) {
    return blockExport(
      unverified,
      `Export blocked: ${unverified.length} unverified claim(s) not grounded in candidate facts.`,
    );
  }
  return { ok: true };
}
