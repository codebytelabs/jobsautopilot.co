import { sanitizeAndGuardPosting } from '@ja/core/jobs';
import { scoreJobAgainstLoop } from '@ja/core/scoring';
import type { AutopilotWorkspaceState, PortalJob, PostingEvidence, ProfileLoop } from '@ja/core/types';
import { extractRequirementAcronyms, SKILL_VOCAB } from '../jobs/live-normalize';
import {
  computePostingKey,
  extractCountryCodes,
  extractCountryCodesFromJdText,
  inferRemoteEligibility,
  inferSponsorshipEvidence,
  resolveJobPostingKey,
} from '../jobs/posting-evidence';

export interface CustomJobImportInput {
  url: string;
  title: string;
  company: string;
  location: string;
  loopId: string;
  description: string;
  salary?: PostingEvidence['salary'];
  applyUrl?: string | null;
  sourceKind?: PostingEvidence['sourceKind'];
  workMode?: PostingEvidence['workMode'];
  checkedAt?: string | null;
}

const HYBRID_LOC_RE = /\bhybrid\b(?!\s+(?:cloud|infrastructure|architecture|environment|database|system|platform|network|data|ai|ml|storage))/i;
const REMOTE_LOC_RE = /\bremote\b(?!\s+(?:troubleshooting|support|teams?|access|desktop|management|monitoring|sessions?|diagnostics?|endpoint|office|offices|workforce))/i;
const HYBRID_JD_RE = /\b(hybrid\s+(?:work|role|schedule|model|position|arrangement|policy)|(?:\d+\s*)?days?\s*(?:a|per|\/)\s*(?:week|wk)\s+in\s+(?:the\s+)?office|days\s+in\s+office|in[- ]office\s+and\s+remote|remote\s+and\s+in[- ]office)\b/i;
const ONSITE_RE = /\b(on[- ]?site|in[- ]office|in\s+office|in[- ]person|office[- ]based|(?:100%|fully)\s+on[- ]?site|singapore\s+office|(?:work|based)\s+(?:in|from|out\s+of)\s+(?:our|the)\s+[\w\s,]{0,25}office|full[- ]?time\s+in\s+(?:our|the)\s+office)\b/i;
const REMOTE_JD_RE = /\b(100%\s*remote|fully\s+remote|remote[- ]first|remote\s*\(|all[- ]remote|work\s+from\s+(?:home|anywhere))\b/i;

function escapeSkillRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesSkillToken(haystack: string, skill: string): boolean {
  const norm = skill.trim();
  if (!norm) return false;
  const re = new RegExp(`(?<![a-z0-9+#._-])${escapeSkillRegex(norm)}(?![a-z0-9+#._-])`, 'i');
  if (!re.test(haystack)) return false;
  if (norm.toLowerCase() === 'go') {
    const cleaned = haystack.replace(/\bgo[- ]to[- ]market\b|\bgo[- ]live\b/gi, ' ');
    const isTech = /\b(engineer|developer|architect|sre|devops|systems|backend|infra|golang|rust|python|kubernetes|terraform)\b/i.test(cleaned);
    return isTech
      ? re.test(cleaned)
      : /\b(golang|go\s+(?:services?|backend|api|apis|systems|microservices|runtime|developer|engineer)|python[,\s/]+go)\b/i.test(cleaned);
  }
  return true;
}

export function extractRequiredSkillsFromJd(
  title: string,
  description: string,
  baseSkills: readonly string[],
): string[] {
  const haystack = `${title} ${description}`;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const [name, re] of SKILL_VOCAB) {
    const key = name.toLowerCase();
    if (!seen.has(key) && re.test(haystack)) {
      seen.add(key);
      out.push(name);
    }
  }
  for (const acronym of extractRequirementAcronyms(description, seen)) {
    const key = acronym.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(acronym);
    }
  }
  for (const candidate of baseSkills) {
    const clean = candidate.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key) || !matchesSkillToken(haystack, clean)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out.slice(0, 12);
}

function sanitizeImportText(raw: string, mode: 'text' | 'html' = 'text'): string {
  return sanitizeAndGuardPosting(raw, mode).cleanedText.replace(/\s+/g, ' ').trim();
}

function detectExplicitWorkMode(
  location: string,
  description: string,
  override?: PostingEvidence['workMode'],
): PostingEvidence['workMode'] {
  if (override && override !== 'unknown') return override;
  if (ONSITE_RE.test(location)) return 'onsite';
  if (HYBRID_LOC_RE.test(location)) return 'hybrid';
  if (REMOTE_LOC_RE.test(location)) return 'remote';
  if (ONSITE_RE.test(description) && !HYBRID_JD_RE.test(description)) return 'onsite';
  if (HYBRID_JD_RE.test(description)) return 'hybrid';
  if (REMOTE_JD_RE.test(description)) return 'remote';
  return 'unknown';
}

function formatInferredLocation(countryCodes: readonly string[], workMode: PostingEvidence['workMode']): string {
  if (countryCodes.length === 0) return 'Location not specified';
  let display: Intl.DisplayNames | null = null;
  try {
    display = new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    display = null;
  }
  const names = countryCodes.map((code) => display?.of(code) ?? code).join(', ');
  if (workMode === 'onsite') return `${names} (Onsite)`;
  if (workMode === 'hybrid') return `${names} (Hybrid)`;
  if (workMode === 'remote') return `${names} (Remote)`;
  return names;
}

function formatPastedSalary(salary: PostingEvidence['salary']): string {
  if (!salary) return 'Not listed';
  const cur = salary.currency.toUpperCase();
  const range = salary.max ? `${salary.min.toLocaleString('en-US')}–${salary.max.toLocaleString('en-US')}` : salary.min.toLocaleString('en-US');
  const label = `${cur} ${range}/${salary.period}`;
  return salary.source === 'user_pasted' ? `${label} · From pasted description` : label;
}

function resolveImportAtsProvider(url: string): PortalJob['atsProvider'] {
  const lower = url.toLowerCase();
  if (lower.includes('workday')) return 'Workday';
  if (lower.includes('greenhouse')) return 'Greenhouse';
  if (lower.includes('lever.co')) return 'Lever';
  if (lower.includes('ashbyhq.com')) return 'Ashby';
  if (lower.includes('smartrecruiters.com')) return 'SmartRecruiters';
  if (lower.includes('recruitee.com')) return 'Recruitee';
  return 'Direct';
}

export function findDuplicatePortalJob(
  jobs: readonly PortalJob[],
  input: CustomJobImportInput,
): PortalJob | undefined {
  const safeTitle = sanitizeImportText(input.title);
  const safeCompany = sanitizeImportText(input.company);
  const safeLocation = sanitizeImportText(input.location);
  const safeDesc = sanitizeImportText(input.description, /<[^>]+>/.test(input.description) ? 'html' : 'text');
  const targetKey = computePostingKey({
    url: input.url.trim(),
    company: safeCompany,
    title: safeTitle,
    location: safeLocation,
    text: safeDesc,
  });
  return jobs.find((job) => resolveJobPostingKey(job) === targetKey);
}

function resolveTargetLoop(state: AutopilotWorkspaceState, loopId: string): ProfileLoop {
  return (
    state.loops.find((item) => item.id === loopId) ??
    state.loops.find((item) => item.isActive) ??
    state.loops[0]!
  );
}

function buildPostingEvidence(input: {
  safeUrl: string; safeCompany: string; safeTitle: string; safeLocation: string; safeDesc: string;
  isOfficial: boolean; workMode: PostingEvidence['workMode']; salary: PostingEvidence['salary'];
  applyUrl?: string | null | undefined; checkedAt?: string | null | undefined;
}): PostingEvidence {
  const locCodes = extractCountryCodes(input.safeLocation);
  const countryCodes = locCodes.length > 0 ? locCodes : extractCountryCodesFromJdText(`${input.safeTitle} ${input.safeDesc}`);
  return {
    sourceKind: input.isOfficial ? 'official_ats' : 'pasted',
    postingKey: computePostingKey({ url: input.safeUrl, company: input.safeCompany, title: input.safeTitle, location: input.safeLocation, text: input.safeDesc }),
    applyUrl: input.applyUrl ?? (input.safeUrl.startsWith('https://') ? input.safeUrl : null),
    checkedAt: input.isOfficial ? (input.checkedAt ?? new Date().toISOString()) : null,
    publication: input.isOfficial ? 'listed' : 'unknown',
    workMode: input.workMode,
    countryCodes,
    remoteEligibility: inferRemoteEligibility(input.safeLocation, input.workMode, input.safeDesc),
    sponsorship: inferSponsorshipEvidence(`${input.safeTitle} ${input.safeDesc}`),
    salary: input.salary,
  };
}

export function buildImportedPortalJob(state: AutopilotWorkspaceState, input: CustomJobImportInput): PortalJob {
  const loop = resolveTargetLoop(state, input.loopId);
  const safeTitle = sanitizeImportText(input.title);
  const safeCompany = sanitizeImportText(input.company);
  const safeLocation = sanitizeImportText(input.location);
  const descMode = /<[^>]+>/.test(input.description) ? 'html' : 'text';
  const rawSafeDesc = sanitizeAndGuardPosting(input.description, descMode).cleanedText.trim();
  const safeDesc = rawSafeDesc.replace(/\s+/g, ' ').trim();
  const extracted = extractRequiredSkillsFromJd(safeTitle, rawSafeDesc, state.baseCv.skills);
  const safeUrl = input.url.trim();
  const isOfficial = input.sourceKind === 'official_ats' && safeUrl.startsWith('https://');
  const workMode = detectExplicitWorkMode(safeLocation, safeDesc, input.workMode);
  const salary = input.salary ?? null;
  const posting = buildPostingEvidence({ safeUrl, safeCompany, safeTitle, safeLocation, safeDesc, isOfficial, workMode, salary, applyUrl: input.applyUrl, checkedAt: input.checkedAt });
  const draft: PortalJob = {
    id: `job-custom-${Date.now().toString(36)}`,
    title: safeTitle, company: safeCompany, location: safeLocation || formatInferredLocation(posting.countryCodes, workMode),
    countryCode: posting.countryCodes[0] ?? 'WW',
    workMode: workMode === 'unknown' ? 'onsite' : workMode,
    salaryLabel: formatPastedSalary(salary),
    salaryMinUsd: salary && salary.currency.toUpperCase() === 'USD' && salary.period === 'year' ? Math.round(salary.min) : 0,
    atsProvider: safeUrl ? resolveImportAtsProvider(safeUrl) : 'Direct',
    directAutoApplySupported: false, hasCaptchaOrLoginWall: safeUrl.toLowerCase().includes('workday'),
    visaFriendly: isOfficial && posting.sponsorship === 'offered',
    verifiedActive: false,
    postedAgo: isOfficial ? 'Listed' : 'Not verified',
    matchedLoopId: loop.id, matchScore: 0, matchReasons: [],
    requiredSkills: extracted,
    descriptionSummary: safeDesc || `Imported role at ${safeCompany}.`,
    sourceUrl: safeUrl, status: 'discovered', posting,
  };
  const match = scoreJobAgainstLoop(state.baseCv, loop, draft, state.answerVault);
  return { ...draft, matchScore: match.score, matchReasons: match.reasons };
}
