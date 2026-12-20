import type { AnswerVault, BaseCvProfile, PortalJob, ProfileLoop } from '../types/autopilot';
import type { EligibilityGateResult } from './eligibility-gate';
import { evaluatePostingGeography } from './location-match';
import { scoreJobAgainstLoop } from './loop-matcher';

export type FitGroup = 'target_fit' | 'needs_review' | 'outside_targets';

export const FIT_GROUP_LABELS: Record<FitGroup, string> = {
  target_fit: 'Target fit',
  needs_review: 'Needs review',
  outside_targets: 'Outside targets',
};

const FIT_GROUP_RANK: Record<FitGroup, number> = {
  target_fit: 0,
  needs_review: 1,
  outside_targets: 2,
};

export interface RankedJobEntry {
  job: PortalJob;
  loop: ProfileLoop;
  score: number;
  reasons: string[];
  eligibility: EligibilityGateResult;
  group: FitGroup;
  groupReasons: string[];
  requiredCount: number;
  verifiedSkillCount: number;
  postingKey: string;
  publishedAtMs: number | null;
  isLimitedEvidence: boolean;
  isRecommended: boolean;
}

export interface RankJobsInput {
  baseCv: BaseCvProfile;
  loops: readonly ProfileLoop[];
  jobs: readonly PortalJob[];
  explicitLoopId?: string;
  vault?: AnswerVault | undefined;
}

export interface GroupedRankedJobs {
  target_fit: RankedJobEntry[];
  needs_review: RankedJobEntry[];
  outside_targets: RankedJobEntry[];
}

export function resolvePostingKeyForRanking(job: PortalJob): string {
  return job.posting?.postingKey ?? job.id;
}

function parsePublishedAtMs(job: PortalJob): number | null {
  const iso = job.posting?.publishedAt;
  if (iso) {
    const parsed = Date.parse(iso);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function classifyFitGroup(
  job: PortalJob,
  loop: ProfileLoop,
  match: ReturnType<typeof scoreJobAgainstLoop>,
): { group: FitGroup; groupReasons: string[] } {
  const outside: string[] = [];
  const review: string[] = [];
  const geo = match.geography ?? evaluatePostingGeography(loop, job);
  if (job.posting?.publication === 'closed') outside.push('Listing closed');
  if (loop.visaSponsorshipNeeded && (match.eligibility?.status === 'fail' || job.posting?.sponsorship === 'not_offered')) {
    outside.push('Sponsorship blocked');
  }
  if (geo.geoStatus === 'mismatch') outside.push('Outside target region');
  if (geo.modeStatus === 'mismatch') outside.push('Work mode outside target');
  if (match.familyFit === 'mismatch') outside.push('Role-family mismatch');
  if (outside.length > 0) return { group: 'outside_targets', groupReasons: outside };

  if (geo.geoStatus === 'unknown') review.push('Remote or location eligibility unknown');
  if (geo.modeStatus === 'unknown') review.push('Work mode unknown');
  if (job.posting?.sourceKind === 'pasted') review.push('Pasted job · Not verified');
  if (job.posting?.publication === 'unknown') review.push('Listing status unknown');
  if (loop.visaSponsorshipNeeded && match.eligibility?.status === 'unverified') {
    review.push('Sponsorship unverified');
  }
  if ((match.requiredCount ?? job.requiredSkills.length) === 0) review.push('Limited evidence');
  if (review.length > 0) return { group: 'needs_review', groupReasons: review };
  return { group: 'target_fit', groupReasons: [] };
}

function evaluateEntry(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob, vault?: AnswerVault): RankedJobEntry {
  const match = scoreJobAgainstLoop(baseCv, loop, job, vault);
  const { group, groupReasons } = classifyFitGroup(job, loop, match);
  const requiredCount = match.requiredCount ?? job.requiredSkills.length;
  const eligibility: EligibilityGateResult = match.eligibility ?? {
    status: 'unverified',
    label: 'Sponsorship Unverified',
    quotedClause: null,
    highRiskSector: false,
    reason: 'No eligibility evidence provided.',
  };
  return {
    job: { ...job, matchedLoopId: loop.id, matchScore: match.score, matchReasons: match.reasons },
    loop,
    score: match.score,
    reasons: match.reasons,
    eligibility,
    group,
    groupReasons,
    requiredCount,
    verifiedSkillCount: match.verifiedSkillCount ?? 0,
    postingKey: resolvePostingKeyForRanking(job),
    publishedAtMs: parsePublishedAtMs(job),
    isLimitedEvidence: requiredCount === 0,
    isRecommended: group === 'target_fit',
  };
}

function compareEntries(a: RankedJobEntry, b: RankedJobEntry): number {
  const groupDiff = FIT_GROUP_RANK[a.group] - FIT_GROUP_RANK[b.group];
  if (groupDiff !== 0) return groupDiff;
  if (b.score !== a.score) return b.score - a.score;
  const aPub = a.publishedAtMs;
  const bPub = b.publishedAtMs;
  if (aPub !== null && bPub !== null && bPub !== aPub) return bPub - aPub;
  if (aPub !== null && bPub === null) return -1;
  if (aPub === null && bPub !== null) return 1;
  return a.postingKey.localeCompare(b.postingKey);
}

export function selectBestLoopForJob(
  baseCv: BaseCvProfile,
  loops: readonly ProfileLoop[],
  job: PortalJob,
  explicitLoopId?: string,
  vault?: AnswerVault,
): RankedJobEntry | null {
  if (loops.length === 0) return null;
  if (explicitLoopId && explicitLoopId !== 'all') {
    const explicit = loops.find((l) => l.id === explicitLoopId);
    if (explicit) return evaluateEntry(baseCv, explicit, job, vault);
  }
  const active = loops.filter((l) => l.isActive);
  const candidates = active.length > 0 ? active : loops;
  const evaluated = candidates.map((loop) => evaluateEntry(baseCv, loop, job, vault));
  evaluated.sort((a, b) => {
    const cmp = compareEntries(a, b);
    if (cmp !== 0) return cmp;
    return a.loop.id.localeCompare(b.loop.id);
  });
  return evaluated[0] ?? null;
}

export function rankAndGroupJobs(input: RankJobsInput): RankedJobEntry[] {
  const entries: RankedJobEntry[] = [];
  for (const job of input.jobs) {
    const best = selectBestLoopForJob(input.baseCv, input.loops, job, input.explicitLoopId, input.vault);
    if (best) entries.push(best);
  }
  entries.sort(compareEntries);
  return entries;
}

export function groupRankedJobs(entries: readonly RankedJobEntry[]): GroupedRankedJobs {
  const grouped: GroupedRankedJobs = { target_fit: [], needs_review: [], outside_targets: [] };
  for (const entry of entries) grouped[entry.group].push(entry);
  return grouped;
}
