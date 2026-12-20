import { CV_ARCHETYPES, type CanonicalArchetypeId } from '../country/archetype-resolver';
import type { BaseCvProfile, ProfileLoop } from '../types/autopilot';
import { DEFAULT_ANSWER_VAULT } from '../types/studio-v3';
import { compileMarkdownCv, compilePrintHtmlCv, type CvCompilerInput } from './cv-compiler';

export interface CanonicalAtsScoreInput {
  readonly expCount: number; readonly totalRequiredCount: number;
  readonly matchedRequiredCount: number; readonly failedStructuralCount?: number | undefined;
}
export interface BaseCvStructuralInput {
  readonly fullName: string; readonly location: string;
  readonly experiences: readonly { readonly period: string; readonly bullets: readonly string[] }[];
}
export interface AtsCheck { readonly label: string; readonly ok: boolean; readonly detail: string; }
export interface AtsKeywordCoverage { readonly matchedKeywords: readonly string[]; readonly missingKeywords: readonly string[]; }

export interface KeywordCoverageResult {
  readonly matchedTerms: readonly string[];
  readonly missingTerms: readonly string[];
  readonly matchedCount: number;
  readonly totalCount: number;
  readonly label: string;
}

export interface AtsEvaluation {
  readonly score: number;
  readonly estimatedPages: number;
  readonly maxPages: number;
  readonly fitsPageBudget: boolean;
  readonly checks: readonly AtsCheck[];
  readonly matchedKeywordCount?: number;
  readonly missingKeywordCount?: number;
  readonly totalKeywordCount?: number;
  readonly keywordCoverage?: KeywordCoverageResult;
  readonly parseQualityLabel?: string;
}

const PHOTO_WARN_ARCHETYPES = new Set<CanonicalArchetypeId>([
  'americas_letter',
  'uk_commonwealth_a4',
  'oceania_a4',
]);

const PERIOD_RE = /(\d{4}|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\d{2}\/\d{4})/i;

/** Single canonical ATS score shared across /jobs, /profiles, and /studio. */
export function computeCanonicalAtsScore(input: CanonicalAtsScoreInput): number {
  const expCount = Math.max(0, input.expCount);
  const total = Math.max(0, input.totalRequiredCount);
  const matched = Math.min(total, Math.max(0, input.matchedRequiredCount));
  const penalty = Math.max(0, input.failedStructuralCount ?? 0) * 8;
  if (total === 0) return Math.max(0, Math.min(75, Math.min(75, 58 + Math.min(17, expCount * 4)) - penalty));
  if (matched === 0) return 0;
  const coverage = matched / total;
  if (coverage === 1) return Math.max(0, Math.min(penalty > 0 ? 89 : 100, 100 - penalty));
  const raw = Math.round(Math.min(28, 20 + expCount * 2) + coverage * 62) - penalty;
  return Math.max(0, Math.min(coverage < 0.5 ? 68 : 78, raw));
}

function countQuantifiedBullets(exps: readonly { readonly bullets: readonly string[] }[]): { total: number; quantified: number } {
  let [total, quantified] = [0, 0];
  for (const exp of exps) for (const b of exp.bullets) { total += 1; if (/\d/.test(b)) quantified += 1; }
  return { total, quantified };
}

/** Counts base-CV structural ATS issues identically to evaluateCompiledCvAts (excluding archetype photo rule). */
export function countBaseCvStructuralIssues(baseCv: BaseCvStructuralInput, linkedinUrl = ''): number {
  let failed = 0;
  if (!(baseCv.fullName.trim().length > 0 && (baseCv.location.trim().length > 0 || linkedinUrl.length > 0))) failed += 1;
  const { total, quantified } = countQuantifiedBullets(baseCv.experiences);
  if (total > 0 && quantified / total < 0.35) failed += 1;
  if (!baseCv.experiences.every((exp) => PERIOD_RE.test(exp.period))) failed += 1;
  return failed;
}

function estimatePages(input: CvCompilerInput): number {
  const bullets = input.baseCv.experiences.reduce((n, e) => n + e.bullets.length, 0);
  const policy = CV_ARCHETYPES[input.archetype];
  const lines = bullets * 2 + input.baseCv.experiences.length * 3 + 12;
  const perPage = policy.paperSize === 'letter' ? 42 : 46;
  return Math.max(1, Math.ceil(lines / perPage));
}

function photoWarning(input: CvCompilerInput): AtsCheck {
  const flagged =
    input.vault.showPhotoPlaceholder && PHOTO_WARN_ARCHETYPES.has(input.archetype);
  return {
    label: 'Regional photo policy',
    ok: !flagged,
    detail: flagged
      ? `Photo placeholder enabled on ${input.archetype} (ATS risk in US/UK/AU markets)`
      : 'Photo usage matches regional expectations',
  };
}

function dedupeKeywords(keywords: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of keywords) {
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (key.length > 0 && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

function buildStructuralChecks(input: CvCompilerInput): AtsCheck[] {
  const markdown = compileMarkdownCv(input);
  const html = compilePrintHtmlCv(input);
  const hasName = markdown.includes(input.baseCv.fullName);
  const hasContact = markdown.includes(input.baseCv.location) || input.vault.linkedinUrl.length > 0;
  const multiColumn = /column-count|grid-template-columns:\s*[^;]*\s1fr\s+1fr/i.test(html);
  const { total, quantified } = countQuantifiedBullets(input.baseCv.experiences);
  const ratio = total === 0 ? 0 : quantified / total;
  const datesOk = input.baseCv.experiences.every((exp) => PERIOD_RE.test(exp.period));
  return [
    {
      label: 'Contact parseability',
      ok: hasName && hasContact,
      detail: hasName && hasContact ? 'Name and contact cues present' : 'Missing name or contact cues',
    },
    {
      label: 'Single-column reading order',
      ok: !multiColumn,
      detail: multiColumn ? 'Multi-column layout detected' : 'Single-column layout preserved',
    },
    {
      label: 'Quantified bullet ratio',
      ok: total === 0 || ratio >= 0.35,
      detail: `Quantified ${quantified}/${total} bullets (${Math.round(ratio * 100)}%)`,
    },
    {
      label: 'Date consistency',
      ok: datesOk,
      detail: datesOk ? 'Experience periods include parseable dates' : 'Some periods lack clear dates',
    },
    photoWarning(input),
  ];
}

function computeKeywordAwareScore(
  checks: AtsCheck[],
  keywordCoverage: AtsKeywordCoverage | undefined,
  expCount: number,
): { score: number; matchedKeywordCount?: number; missingKeywordCount?: number; totalKeywordCount?: number } {
  const failedStructuralCount = checks.filter((c) => !c.ok).length;
  if (!keywordCoverage) {
    return { score: computeCanonicalAtsScore({ expCount, totalRequiredCount: 0, matchedRequiredCount: 0, failedStructuralCount }) };
  }
  const matchedList = dedupeKeywords(keywordCoverage.matchedKeywords);
  const matchedSet = new Set(matchedList.map((k) => k.toLowerCase()));
  const missingList = dedupeKeywords(keywordCoverage.missingKeywords).filter((k) => !matchedSet.has(k.toLowerCase()));
  const total = matchedList.length + missingList.length;
  if (total === 0) {
    return {
      score: computeCanonicalAtsScore({ expCount, totalRequiredCount: 0, matchedRequiredCount: 0, failedStructuralCount }),
      matchedKeywordCount: 0, missingKeywordCount: 0, totalKeywordCount: 0,
    };
  }
  checks.push({
    label: 'JD keyword coverage',
    ok: missingList.length === 0,
    detail: missingList.length === 0
      ? `All ${total}/${total} JD keywords verified in Base CV`
      : `${missingList.length}/${total} JD keywords missing from Base CV (${matchedList.length}/${total} matched)`,
  });
  return {
    score: computeCanonicalAtsScore({ expCount, totalRequiredCount: total, matchedRequiredCount: matchedList.length, failedStructuralCount }),
    matchedKeywordCount: matchedList.length, missingKeywordCount: missingList.length, totalKeywordCount: total,
  };
}

function escapeTermRegex(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termPresentInText(visibleText: string, term: string): boolean {
  const clean = term.trim();
  if (!clean) return false;
  const pattern = new RegExp(`(?<![A-Za-z0-9+#.])${escapeTermRegex(clean)}(?![A-Za-z0-9+#.-])`, 'i');
  return pattern.test(visibleText);
}

/** Computes exact unique keyword coverage ("N of M" or "No requirements available") without opaque percentages. */
export function computeKeywordCoverage(
  visibleText: string,
  requiredTerms: readonly string[],
): KeywordCoverageResult {
  const uniqueTerms = dedupeKeywords(requiredTerms);
  if (uniqueTerms.length === 0) {
    return { matchedTerms: [], missingTerms: [], matchedCount: 0, totalCount: 0, label: 'No requirements available' };
  }
  const matchedTerms: string[] = [];
  const missingTerms: string[] = [];
  for (const term of uniqueTerms) {
    if (termPresentInText(visibleText, term)) matchedTerms.push(term);
    else missingTerms.push(term);
  }
  return {
    matchedTerms,
    missingTerms,
    matchedCount: matchedTerms.length,
    totalCount: uniqueTerms.length,
    label: `${matchedTerms.length} of ${uniqueTerms.length}`,
  };
}

function buildKeywordCoverageSummary(keywordCoverage?: AtsKeywordCoverage): KeywordCoverageResult | undefined {
  if (!keywordCoverage) return undefined;
  const matchedTerms = dedupeKeywords(keywordCoverage.matchedKeywords);
  const matchedSet = new Set(matchedTerms.map((k) => k.toLowerCase()));
  const missingTerms = dedupeKeywords(keywordCoverage.missingKeywords).filter((k) => !matchedSet.has(k.toLowerCase()));
  const totalCount = matchedTerms.length + missingTerms.length;
  return {
    matchedTerms,
    missingTerms,
    matchedCount: matchedTerms.length,
    totalCount,
    label: totalCount === 0 ? 'No requirements available' : `${matchedTerms.length} of ${totalCount}`,
  };
}

export function evaluateCompiledCvAts(
  input: CvCompilerInput,
  keywordCoverage?: AtsKeywordCoverage,
): AtsEvaluation {
  const policy = CV_ARCHETYPES[input.archetype];
  const checks = buildStructuralChecks(input);
  const scored = computeKeywordAwareScore(checks, keywordCoverage, input.baseCv.experiences.length);
  const coverageSummary = buildKeywordCoverageSummary(keywordCoverage);
  const estimatedPages = estimatePages(input);
  const maxPages = policy.maxPages;
  const structuralFails = checks.filter((c) => c.label !== 'JD keyword coverage' && !c.ok).length;
  return {
    score: scored.score,
    estimatedPages,
    maxPages,
    fitsPageBudget: estimatedPages <= maxPages,
    checks,
    parseQualityLabel: structuralFails === 0 ? 'Pre-export structure OK' : `${structuralFails} structure issue(s)`,
    ...(coverageSummary ? { keywordCoverage: coverageSummary } : {}),
    ...(scored.totalKeywordCount !== undefined ? {
      matchedKeywordCount: scored.matchedKeywordCount,
      missingKeywordCount: scored.missingKeywordCount,
      totalKeywordCount: scored.totalKeywordCount,
    } : {}),
  };
}

export function buildSampleCvCompilerInput(archetype: CanonicalArchetypeId): CvCompilerInput {
  const baseCv: BaseCvProfile = {
    fullName: 'Alex Rivera',
    headline: 'Staff Platform Engineer',
    location: 'Austin, TX',
    summary: 'Platform engineer shipping reliable distributed systems.',
    skills: ['Go', 'Kubernetes', 'PostgreSQL'],
    education: 'B.S. Computer Science, UT Austin',
    languages: ['English'],
    experiences: [{
      id: 'exp-1', roleTitle: 'Staff Engineer', company: 'CloudCore', period: '2022 — Present', location: 'Austin, TX',
      bullets: ['Scaled Go services to 42% more traffic with $140M annual GMV support.'],
    }],
    sourceFileName: 'sample.pdf',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };
  const loop: ProfileLoop = {
    id: 'loop_sample', name: 'Platform', roleTitles: ['Staff Engineer'], targetCountries: ['US'],
    workModes: ['remote'], minSalaryUsd: 180000, currency: 'USD', stretchMode: 'smart_restitch',
    autopilotMode: 'copilot', dreamThreshold: 85, dailyLimit: 10, visaSponsorshipNeeded: false,
    isActive: true, highlightedSkills: ['Go'], accentAngle: 'platform',
    stats: { matchedCount: 0, restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
  return {
    baseCv,
    loop,
    packet: {
      tailoredHeadline: baseCv.headline, tailoredSummary: baseCv.summary, reorderedSkills: baseCv.skills,
      bulletDiffs: [], screeningQa: [], atsCompatibilityScore: 95,
    },
    archetype,
    theme: 'classic_engineering',
    vault: { ...DEFAULT_ANSWER_VAULT, noticePeriodLabel: '30 days' },
  };
}
