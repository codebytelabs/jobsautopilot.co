import { scoreJobAgainstLoop, selectBestLoopForJob } from '@ja/core/scoring';
import type { AutopilotWorkspaceState, PortalJob, PostingEvidence, ProfileLoop } from '@ja/core/types';
import type { LiveJobDto } from '../jobs/live-types';
import {
  computePostingKey,
  extractCountryCodes,
  inferRemoteEligibility,
  inferSponsorshipEvidence,
  preferTrustedJobRecord,
  resolveJobPostingKey,
} from '../jobs/posting-evidence';

const MIN_LIVE_SCORE = 62;
const MAX_LIVE_JOBS = 60;

export function isLiveJob(job: Pick<PortalJob, 'id'>): boolean {
  return job.id.startsWith('live-');
}

const AMBIGUOUS_SHORT_SKILLS = new Set(['go', 'c', 'r', 'ai']);
const TECH_ROLE_CUE = /\b(engineer|developer|architect|sre|devops|programmer|scientist|coder)\b/i;
const NON_TECH_TITLE_CUE = /\b(business\s+development|partner|partnerships|marketing|sales|account\s+executive|recruiter|talent|finance|accounting|legal|counsel|operations|hr|people|payroll|customer\s+success)\b/i;
const NON_TECH_GO_CUE = /\bgo[- ]to[- ]market\b|\bgo[- ]live\b/i;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWholeSkillToken(haystack: string, skill: string): boolean {
  const norm = skill.trim().toLowerCase();
  if (!norm) return false;
  const re = new RegExp(`(?<![a-z0-9+#._-])${escapeRegex(norm)}(?![a-z0-9+#._-])`, 'i');
  if (!re.test(haystack)) return false;
  if (norm === 'go') {
    const cleaned = haystack.replace(NON_TECH_GO_CUE, ' ');
    return /\b(golang|go\s+(?:services?|backend|api|apis|systems|microservices|runtime|developer|engineer)|python[,\s/]+go)\b/i.test(cleaned);
  }
  return true;
}

function userSkillsFound(state: AutopilotWorkspaceState, dto: LiveJobDto): string[] {
  const haystack = `${dto.title} ${dto.summary}`;
  const isTechnical = TECH_ROLE_CUE.test(dto.title) && !NON_TECH_TITLE_CUE.test(dto.title);
  return state.baseCv.skills.filter((skill) => {
    const norm = skill.trim().toLowerCase();
    if (AMBIGUOUS_SHORT_SKILLS.has(norm) && !isTechnical) return false;
    return hasWholeSkillToken(haystack, skill);
  });
}

function mergedSkills(state: AutopilotWorkspaceState, dto: LiveJobDto): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const skill of [...dto.skills, ...userSkillsFound(state, dto)]) {
    const key = skill.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(skill);
    }
  }
  return out.slice(0, 10);
}

function resolveDtoPosting(dto: LiveJobDto): PostingEvidence {
  if (dto.posting) return dto.posting;
  const sourceKind = dto.atsProvider === 'Direct' ? 'aggregator' : 'official_ats';
  return {
    sourceKind,
    postingKey: computePostingKey({ url: dto.sourceUrl, company: dto.company, title: dto.title, location: dto.location, text: dto.summary }),
    applyUrl: dto.sourceUrl || null,
    checkedAt: null,
    publication: 'unknown',
    workMode: dto.workMode,
    countryCodes: extractCountryCodes(dto.location),
    remoteEligibility: inferRemoteEligibility(dto.location, dto.workMode, dto.summary),
    sponsorship: inferSponsorshipEvidence(`${dto.title} ${dto.summary}`),
    salary: null,
  };
}

function draftJob(dto: LiveJobDto, loop: ProfileLoop, skills: string[]): PortalJob {
  const posting = resolveDtoPosting(dto);
  return {
    id: dto.id, title: dto.title, company: dto.company, location: dto.location,
    countryCode: dto.countryCode, workMode: dto.workMode,
    salaryLabel: 'Not listed', salaryMinUsd: 0,
    atsProvider: dto.atsProvider,
    // Public boards accept applications only with employer credentials, so every live job
    // is prepared by Autopilot and finished by the user on the official page.
    directAutoApplySupported: false, hasCaptchaOrLoginWall: false,
    visaFriendly: posting.sponsorship === 'offered',
    verifiedActive: posting.publication === 'listed' && posting.sourceKind === 'official_ats',
    postedAgo: dto.postedAgo,
    matchedLoopId: loop.id, matchScore: 0, matchReasons: [],
    requiredSkills: skills, descriptionSummary: dto.summary || `${dto.title} at ${dto.company}.`,
    sourceUrl: dto.sourceUrl, status: 'discovered', posting,
  };
}

function bestLoopMatch(state: AutopilotWorkspaceState, dto: LiveJobDto, loops: ProfileLoop[]): PortalJob | null {
  const skills = mergedSkills(state, dto);
  if (loops.length === 0) return null;
  const seedDraft = draftJob(dto, loops[0]!, skills);
  const selected = selectBestLoopForJob(state.baseCv, loops, seedDraft);
  if (!selected) return null;
  const match = scoreJobAgainstLoop(state.baseCv, selected.loop, seedDraft);
  const best: PortalJob = { ...seedDraft, matchedLoopId: selected.loop.id, matchScore: match.score, matchReasons: match.reasons };
  return best.matchScore >= MIN_LIVE_SCORE ? best : null;
}

export function mergeLiveJobs(state: AutopilotWorkspaceState, dtos: readonly LiveJobDto[]): AutopilotWorkspaceState {
  const loops = state.loops.filter((loop) => loop.isActive);
  const kept = state.jobs.filter((job) => !isLiveJob(job) || job.status !== 'discovered');
  const keptByKey = new Map(kept.map((job) => [resolveJobPostingKey(job), job]));
  const freshByKey = new Map<string, PortalJob>();
  for (const dto of dtos) {
    const matched = bestLoopMatch(state, dto, loops);
    if (!matched) continue;
    const key = resolveJobPostingKey(matched);
    const existingKept = keptByKey.get(key);
    if (existingKept) {
      if (preferTrustedJobRecord(existingKept, matched) === existingKept) continue;
    }
    const existingFresh = freshByKey.get(key);
    freshByKey.set(key, existingFresh ? preferTrustedJobRecord(existingFresh, matched) : matched);
  }
  const fresh = [...freshByKey.values()]
    .sort((a, b) => b.matchScore - a.matchScore || resolveJobPostingKey(a).localeCompare(resolveJobPostingKey(b)))
    .slice(0, MAX_LIVE_JOBS);
  const keptLive = kept.filter(isLiveJob);
  const sample = kept.filter((job) => !isLiveJob(job));
  return { ...state, jobs: [...fresh, ...keptLive, ...sample] };
}
