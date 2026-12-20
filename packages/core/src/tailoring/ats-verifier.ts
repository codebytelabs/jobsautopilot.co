import { CV_ARCHETYPES, type CanonicalArchetypeId } from '../country/archetype-resolver';
import type { BaseCvProfile, ProfileLoop } from '../types/autopilot';
import { DEFAULT_ANSWER_VAULT } from '../types/studio-v3';
import { compileMarkdownCv, compilePrintHtmlCv, type CvCompilerInput } from './cv-compiler';

export interface AtsCheck {
  readonly label: string;
  readonly ok: boolean;
  readonly detail: string;
}

export interface AtsKeywordCoverage {
  readonly matchedKeywords: readonly string[];
  readonly missingKeywords: readonly string[];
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
}

const PHOTO_WARN_ARCHETYPES = new Set<CanonicalArchetypeId>([
  'americas_letter',
  'uk_commonwealth_a4',
  'oceania_a4',
]);

function countQuantifiedBullets(input: CvCompilerInput): { total: number; quantified: number } {
  let total = 0;
  let quantified = 0;
  const numRe = /\d/;
  for (const exp of input.baseCv.experiences) {
    for (const bullet of exp.bullets) {
      total += 1;
      if (numRe.test(bullet)) quantified += 1;
    }
  }
  return { total, quantified };
}

function datesLookConsistent(input: CvCompilerInput): boolean {
  const periodRe = /(\d{4}|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\d{2}\/\d{4})/i;
  return input.baseCv.experiences.every((exp) => periodRe.test(exp.period));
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
  const { total, quantified } = countQuantifiedBullets(input);
  const ratio = total === 0 ? 0 : quantified / total;
  const datesOk = datesLookConsistent(input);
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
): { score: number; matchedKeywordCount?: number; missingKeywordCount?: number; totalKeywordCount?: number } {
  const failedStructural = checks.filter((c) => !c.ok).length;
  if (!keywordCoverage) {
    return { score: Math.max(0, Math.min(100, 100 - failedStructural * 12)) };
  }
  const matchedList = dedupeKeywords(keywordCoverage.matchedKeywords);
  const matchedSet = new Set(matchedList.map((k) => k.toLowerCase()));
  const missingList = dedupeKeywords(keywordCoverage.missingKeywords).filter((k) => !matchedSet.has(k.toLowerCase()));
  const total = matchedList.length + missingList.length;
  if (total === 0) {
    return {
      score: Math.max(0, Math.min(100, 100 - failedStructural * 12)),
      matchedKeywordCount: 0,
      missingKeywordCount: 0,
      totalKeywordCount: 0,
    };
  }
  checks.push({
    label: 'JD keyword coverage',
    ok: missingList.length === 0,
    detail: missingList.length === 0
      ? `All ${total}/${total} JD keywords verified in Base CV`
      : `${missingList.length}/${total} JD keywords missing from Base CV (${matchedList.length}/${total} matched)`,
  });
  const structuralPts = Math.max(0, 40 - failedStructural * 8);
  const keywordPts = Math.round((60 * matchedList.length) / total);
  const rawScore = Math.max(0, Math.min(100, structuralPts + keywordPts));
  return {
    score: missingList.length > 0 ? Math.min(rawScore, 94) : rawScore,
    matchedKeywordCount: matchedList.length,
    missingKeywordCount: missingList.length,
    totalKeywordCount: total,
  };
}

export function evaluateCompiledCvAts(
  input: CvCompilerInput,
  keywordCoverage?: AtsKeywordCoverage,
): AtsEvaluation {
  const policy = CV_ARCHETYPES[input.archetype];
  const checks = buildStructuralChecks(input);
  const scored = computeKeywordAwareScore(checks, keywordCoverage);
  const estimatedPages = estimatePages(input);
  const maxPages = policy.maxPages;
  return {
    score: scored.score,
    estimatedPages,
    maxPages,
    fitsPageBudget: estimatedPages <= maxPages,
    checks,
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
