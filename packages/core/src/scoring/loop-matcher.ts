import type { BaseCvProfile, PortalJob, ProfileLoop } from '../types/autopilot';

export interface LoopMatchResult {
  score: number;
  reasons: string[];
}

function toLowerSet(items: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const item of items) {
    const normalized = item.trim().toLowerCase();
    if (normalized.length > 0) out.add(normalized);
  }
  return out;
}

function collectVerifiedJobSkills(baseCv: BaseCvProfile, job: PortalJob): string[] {
  const baseSet = toLowerSet(baseCv.skills);
  const matched: string[] = [];
  const seen = new Set<string>();
  for (const req of job.requiredSkills) {
    const key = req.trim().toLowerCase();
    if (key.length > 0 && baseSet.has(key) && !seen.has(key)) {
      seen.add(key);
      matched.push(req.trim());
    }
  }
  return matched;
}

function hasTitleAlignment(loop: ProfileLoop, job: PortalJob): boolean {
  const jobTitleLower = job.title.toLowerCase();
  const candidates = [loop.name, ...loop.roleTitles];
  for (const candidate of candidates) {
    const tokens = candidate.toLowerCase().split(/[\s,/+-]+/);
    const hits = tokens.filter((t) => t.length >= 3 && jobTitleLower.includes(t));
    if (hits.length >= 1) return true;
  }
  return false;
}

function hasCountryAlignment(loop: ProfileLoop, job: PortalJob): boolean {
  const targets = toLowerSet(loop.targetCountries);
  if (targets.has(job.countryCode.trim().toLowerCase())) return true;
  if (job.workMode === 'remote' && (targets.has('remote') || targets.has('global') || targets.has('global remote'))) {
    return true;
  }
  return false;
}

function computeScore(
  loop: ProfileLoop,
  job: PortalJob,
  verifiedSkills: readonly string[],
  titleAligned: boolean,
  countryAligned: boolean,
): number {
  const reqCount = job.requiredSkills.length;
  const skillPts = reqCount > 0 ? (verifiedSkills.length / reqCount) * 45 : 35;
  const highlightSet = toLowerSet(loop.highlightedSkills);
  const highlightHits = verifiedSkills.filter((s) => highlightSet.has(s.toLowerCase())).length;
  const highlightPts = Math.min(10, highlightHits * 3.5);
  const titlePts = titleAligned ? 20 : 8;
  const geoPts = (countryAligned ? 8 : 2) + (loop.workModes.includes(job.workMode) ? 7 : 0);
  const compPts = job.salaryMinUsd === 0 || job.salaryMinUsd >= loop.minSalaryUsd ? 5 : 1;
  const visaPts = !loop.visaSponsorshipNeeded || job.visaFriendly ? 5 : 0;
  const stretchDelta =
    loop.stretchMode === 'stretch_pivot' ? 3 : loop.stretchMode === 'strict' && verifiedSkills.length < reqCount ? -4 : 0;
  return Math.max(0, Math.min(100, Math.round(skillPts + highlightPts + titlePts + geoPts + compPts + visaPts + stretchDelta)));
}

function buildReasons(
  loop: ProfileLoop,
  job: PortalJob,
  verifiedSkills: readonly string[],
  titleAligned: boolean,
): string[] {
  const loopReason = titleAligned ? `Matches ${loop.name} Loop` : `Transferable fit for ${loop.name} Loop`;
  const skillSummary = verifiedSkills.slice(0, 2).join(' & ') || 'core';
  const skillReason =
    job.requiredSkills.length > 0
      ? `${verifiedSkills.length}/${job.requiredSkills.length} required ${skillSummary} skills verified`
      : `Core experience aligned with ${job.title}`;
  const modeReason =
    loop.visaSponsorshipNeeded && job.visaFriendly
      ? `Visa-friendly ${job.workMode} role in ${job.countryCode}`
      : `Supports ${job.workMode} in ${job.countryCode}`;
  return [loopReason, skillReason, modeReason];
}

export function scoreJobAgainstLoop(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
): LoopMatchResult {
  const verifiedSkills = collectVerifiedJobSkills(baseCv, job);
  const titleAligned = hasTitleAlignment(loop, job);
  const countryAligned = hasCountryAlignment(loop, job);
  const score = computeScore(loop, job, verifiedSkills, titleAligned, countryAligned);
  const reasons = buildReasons(loop, job, verifiedSkills, titleAligned);
  return { score, reasons };
}
