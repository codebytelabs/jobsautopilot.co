import type { AnswerVault, BaseCvProfile, PortalJob, ProfileLoop } from '../types/autopilot';
import { evaluateEligibilityGate, type EligibilityGateInput, type EligibilityGateResult } from './eligibility-gate';
import { evaluatePostingGeography, type PostingGeographyEvaluation } from './location-match';

export type RoleFamily =
  | 'infra_sre_platform'
  | 'backend_systems'
  | 'frontend_fullstack'
  | 'data_ml_ai'
  | 'security'
  | 'hardware_analog'
  | 'support_cs'
  | 'comms_marketing'
  | 'product_design'
  | 'finance_ops'
  | 'general';

export type RoleFamilyFit = 'exact' | 'adjacent' | 'neutral' | 'mismatch';

export interface LoopMatchResult {
  score: number;
  reasons: string[];
  eligibility?: EligibilityGateResult;
  geography?: PostingGeographyEvaluation;
  requiredCount?: number;
  verifiedSkillCount?: number;
  familyFit?: RoleFamilyFit;
}

const ROLE_FAMILY_LABELS: Record<RoleFamily, string> = {
  infra_sre_platform: 'infra',
  backend_systems: 'backend',
  frontend_fullstack: 'frontend',
  data_ml_ai: 'data/AI',
  security: 'security',
  hardware_analog: 'hardware',
  support_cs: 'support',
  comms_marketing: 'comms',
  product_design: 'product/design',
  finance_ops: 'finance/ops',
  general: 'general',
};

const FAMILY_RULES: ReadonlyArray<{ family: RoleFamily; pattern: RegExp }> = [
  { family: 'hardware_analog', pattern: /\b(analog|asic|fpga|pcb|silicon|rtl|verilog|vlsi|circuit|rf\s+engineer|electrical\s+engineer|mechanical\s+engineer|hardware\s+design|embedded\s+hardware)\b/i },
  { family: 'support_cs', pattern: /\b(support\s+engineer|technical\s+support|customer\s+support|solutions?\s+support|help\s*desk|desktop\s+support|it\s+support|customer\s+success|tier\s*[123]\s+support|field\s+service|application\s+support|client\s+support|technical\s+account\s+manager)\b/i },
  { family: 'comms_marketing', pattern: /\b(communications?|internal\s+comms|pr\s+manager|public\s+relations|marketing|brand\s+(?:manager|lead|strateg)|content\s+strateg|copywriter|social\s+media|business\s+development|partnerships?|channel\s+partner|sales\b|account\s+executive|growth\s+manager|event\s+manager|community\s+manager)\b/i },
  { family: 'finance_ops', pattern: /\b(finance|accounting|accountant|payroll|legal|counsel|paralegal|recruiter|recruiting|talent\s+acquisition|human\s+resources|\bhr\b|people\s+ops|people\s+partner|procurement|audit\s+manager|fp&a|treasury|controller|executive\s+assistant|office\s+manager|operations\s+coordinator|supply\s+chain)\b/i },
  { family: 'product_design', pattern: /\b(product\s+manager|product\s+owner|program\s+manager|project\s+manager|ux\s+designer|ui\s+designer|product\s+designer|graphic\s+designer|visual\s+designer|user\s+research|ux\s+researcher|brand\s+designer|motion\s+designer|creative\s+director)\b/i },
  { family: 'security', pattern: /\b(security|infosec|appsec|devsecops|cloud\s+security|infra(?:structure)?\s+security|network\s+security|cybersecurity|detection\s+and\s+response|threat\b|soc\s+analyst|vulnerability|iam\b|penetration\s+test|red\s+team|blue\s+team)\b/i },
  { family: 'data_ml_ai', pattern: /\b(data\s+scientist|data\s+engineer|data\s+analyst|analytics\s+engineer|machine\s+learning|ml\s+engineer|ai\s+(?:engineer|platform|systems?|research|scientist|infra)|llm\s+(?:engineer|systems?|platform)|research\s+scientist|applied\s+scientist|nlp\b|computer\s+vision|mlops)\b/i },
  { family: 'infra_sre_platform', pattern: /\b(sre|site\s+reliability|reliability\s+engineer|platform\s+engineer|infrastructure|infra\b|devops|cloud\s+engineer|kubernetes|network\s+(?:ops|operations|engineer|reliability)|production\s+engineer|systems?\s+reliability|distributed\s+systems?\s+reliability|observability|release\s+engineer|build\s+engineer|database\s+reliability|dbre)\b/i },
  { family: 'frontend_fullstack', pattern: /\b(front[- ]?end|full[- ]?stack|ui\s+engineer|web\s+engineer|react\s+engineer|ios\s+engineer|android\s+engineer|mobile\s+engineer|swift\s+engineer|kotlin\s+engineer|design\s+engineer)\b/i },
  { family: 'backend_systems', pattern: /\b(back[- ]?end|systems?\s+engineer|distributed\s+systems?|software\s+engineer|api\s+engineer|kernel|storage\s+engineer|database\s+engineer|core\s+engineer|golang|rust\s+engineer|java\s+engineer|python\s+engineer|principal\s+engineer|staff\s+engineer|architect)\b/i },
];

const ADJACENT_FAMILIES: Record<RoleFamily, readonly RoleFamily[]> = {
  infra_sre_platform: ['backend_systems', 'security'],
  backend_systems: ['infra_sre_platform', 'frontend_fullstack', 'data_ml_ai', 'security'],
  frontend_fullstack: ['backend_systems', 'product_design'],
  data_ml_ai: ['backend_systems', 'infra_sre_platform'],
  security: ['infra_sre_platform', 'backend_systems'],
  hardware_analog: [],
  support_cs: [],
  comms_marketing: [],
  product_design: ['frontend_fullstack'],
  finance_ops: [],
  general: [],
};

export function classifyRoleFamily(text: string): RoleFamily {
  const normalized = text.trim();
  if (normalized.length === 0) return 'general';
  for (const rule of FAMILY_RULES) {
    if (rule.pattern.test(normalized)) return rule.family;
  }
  return 'general';
}

function classifyLoopFamily(loop: ProfileLoop): RoleFamily {
  const fromName = classifyRoleFamily(loop.name);
  if (fromName !== 'general') return fromName;
  return classifyRoleFamily(loop.roleTitles.join(' '));
}

function classifyJobFamily(job: PortalJob): RoleFamily {
  const fromTitle = classifyRoleFamily(job.title);
  if (fromTitle !== 'general') return fromTitle;
  return classifyRoleFamily(job.descriptionSummary);
}

function compareRoleFamilies(loopFamily: RoleFamily, jobFamily: RoleFamily): RoleFamilyFit {
  if (loopFamily === 'general' || jobFamily === 'general') return 'neutral';
  if (loopFamily === jobFamily) return 'exact';
  if (ADJACENT_FAMILIES[loopFamily].includes(jobFamily)) return 'adjacent';
  return 'mismatch';
}

function toLowerSet(items: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const item of items) {
    const normalized = item.trim().toLowerCase();
    if (normalized.length > 0) out.add(normalized);
  }
  return out;
}

function collectVerifiedJobSkills(baseCv: BaseCvProfile, job: PortalJob): {
  verifiedSkills: string[];
  requiredCount: number;
} {
  const baseSet = toLowerSet(baseCv.skills);
  const verifiedSkills: string[] = [];
  const seen = new Set<string>();
  for (const req of job.requiredSkills) {
    const clean = req.trim();
    const key = clean.toLowerCase();
    if (key.length > 0 && !seen.has(key)) {
      seen.add(key);
      if (baseSet.has(key)) verifiedSkills.push(clean);
    }
  }
  return { verifiedSkills, requiredCount: seen.size };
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

function isComparableSalaryMet(loop: ProfileLoop, job: PortalJob): boolean {
  if (job.posting) {
    const sal = job.posting.salary;
    if (!sal || sal.period !== 'year') return false;
    if (sal.currency.trim().toUpperCase() !== loop.currency.trim().toUpperCase()) return false;
    return sal.min >= loop.minSalaryUsd;
  }
  return job.salaryMinUsd > 0 && job.salaryMinUsd >= loop.minSalaryUsd;
}

function resolveSponsorshipEvidence(job: PortalJob): 'offered' | 'not_offered' | 'unknown' {
  if (job.posting) return job.posting.sponsorship;
  return job.visaFriendly ? 'offered' : 'unknown';
}

interface ScoreContext {
  loop: ProfileLoop;
  job: PortalJob;
  verifiedSkills: readonly string[];
  requiredCount: number;
  familyFit: RoleFamilyFit;
  titleAligned: boolean;
  geography: PostingGeographyEvaluation;
}

function applyScoreCaps(raw: number, ctx: ScoreContext): number {
  let score = raw;
  if (ctx.familyFit === 'mismatch') score = Math.min(score, 45);
  if (ctx.requiredCount === 0) {
    score = Math.min(score, 79);
  } else {
    const coverage = ctx.verifiedSkills.length / ctx.requiredCount;
    if (ctx.requiredCount >= 2 && ctx.verifiedSkills.length === 0) score = Math.min(score, 42);
    else if (ctx.requiredCount >= 2 && ctx.verifiedSkills.length <= 1) score = Math.min(score, 58);
    else if (coverage < 0.5) score = Math.min(score, 58);
    else if (coverage < 0.75) score = Math.min(score, 72);
    else if (ctx.requiredCount === 1 && ctx.verifiedSkills.length <= 1) score = Math.min(score, 68);
    else if (ctx.verifiedSkills.length === 2) score = Math.min(score, 79);
  }
  if (!ctx.titleAligned && ctx.verifiedSkills.length < 2) score = Math.min(score, 58);
  return Math.max(0, Math.min(100, score));
}

function computeScore(ctx: ScoreContext): number {
  const { loop, job, verifiedSkills, requiredCount, familyFit, titleAligned, geography } = ctx;
  const skillPts = requiredCount > 0 ? (verifiedSkills.length / requiredCount) * 45 : 0;
  const highlightSet = toLowerSet(loop.highlightedSkills);
  const highlightHits = verifiedSkills.filter((s) => highlightSet.has(s.toLowerCase())).length;
  const highlightPts = Math.min(10, highlightHits * 3.5);
  const familyPts = familyFit === 'exact' ? 20 : familyFit === 'adjacent' ? 14 : familyFit === 'neutral' ? 10 : -32;
  const titlePts = titleAligned && familyFit !== 'mismatch' ? 5 : 0;
  const geoPts = (geography.countryAligned ? 8 : 0) + (geography.modeAligned ? 5 : 0);
  const compPts = isComparableSalaryMet(loop, job) ? 4 : 0;
  const sponsorship = resolveSponsorshipEvidence(job);
  const visaPts = loop.visaSponsorshipNeeded && sponsorship === 'offered' ? 3 : 0;
  const stretchDelta =
    loop.stretchMode === 'stretch_pivot' ? 2 : loop.stretchMode === 'strict' && requiredCount > 0 && verifiedSkills.length < requiredCount ? -4 : 0;
  const raw = Math.round(skillPts + highlightPts + familyPts + titlePts + geoPts + compPts + visaPts + stretchDelta);
  return applyScoreCaps(raw, ctx);
}

function buildReasons(
  ctx: ScoreContext,
  loopFamily: RoleFamily,
  jobFamily: RoleFamily,
): string[] {
  const loopLabel = ROLE_FAMILY_LABELS[loopFamily];
  const jobLabel = ROLE_FAMILY_LABELS[jobFamily];
  const familyReason =
    ctx.familyFit === 'mismatch'
      ? `Role-family mismatch (${jobLabel} vs ${loopLabel} in ${ctx.loop.name})`
      : ctx.familyFit === 'exact' || ctx.titleAligned
        ? `Matches ${ctx.loop.name} Loop · Role family match`
        : ctx.familyFit === 'adjacent'
          ? `Adjacent fit for ${ctx.loop.name} Loop (${jobLabel} ↔ ${loopLabel})`
          : `Transferable fit for ${ctx.loop.name} Loop`;
  const skillNames = ctx.verifiedSkills.slice(0, 2).join(' & ');
  const skillReason =
    ctx.requiredCount > 0
      ? `${ctx.verifiedSkills.length} of ${ctx.requiredCount} verified skills${skillNames ? ` (${skillNames})` : ''}`
      : 'Limited evidence · No requirements extracted';
  const sponsorship = resolveSponsorshipEvidence(ctx.job);
  const sponsorSuffix =
    ctx.loop.visaSponsorshipNeeded && sponsorship === 'offered'
      ? ' · Sponsorship offered'
      : ctx.loop.visaSponsorshipNeeded && sponsorship === 'not_offered'
        ? ' · No sponsorship'
        : '';
  return [familyReason, skillReason, `${ctx.geography.locationLabel}${sponsorSuffix}`];
}

function buildEligibilityInput(
  loop: ProfileLoop,
  job: PortalJob,
  geography: PostingGeographyEvaluation,
  sponsorship: 'offered' | 'not_offered' | 'unknown',
  vault?: AnswerVault,
): EligibilityGateInput {
  return {
    jobText: `${job.title}. ${job.descriptionSummary}`,
    jobCountryCode: geography.countryCodes[0] ?? job.countryCode,
    visaFriendlyFlag: job.posting ? sponsorship === 'offered' : job.visaFriendly,
    sponsorshipEvidence: sponsorship,
    candidateNeedsSponsorship: loop.visaSponsorshipNeeded,
    ...(loop.visaSponsorshipNeeded ? {} : { authorizedCountries: loop.targetCountries }),
    ...(vault
      ? {
          workAuthByCountry: vault.workAuthByCountry ?? {},
          evidencedCountryCodes: job.posting?.countryCodes ?? geography.countryCodes,
          jobWorkMode: job.posting?.workMode ?? job.workMode,
        }
      : {}),
  };
}

export function scoreJobAgainstLoop(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  vault?: AnswerVault,
): LoopMatchResult {
  const { verifiedSkills, requiredCount } = collectVerifiedJobSkills(baseCv, job);
  const loopFamily = classifyLoopFamily(loop);
  const jobFamily = classifyJobFamily(job);
  const familyFit = compareRoleFamilies(loopFamily, jobFamily);
  const geography = evaluatePostingGeography(loop, job);
  const sponsorship = resolveSponsorshipEvidence(job);
  const ctx: ScoreContext = {
    loop,
    job,
    verifiedSkills,
    requiredCount,
    familyFit,
    titleAligned: hasTitleAlignment(loop, job),
    geography,
  };
  const score = computeScore(ctx);
  const reasons = buildReasons(ctx, loopFamily, jobFamily);
  const eligibility = evaluateEligibilityGate(buildEligibilityInput(loop, job, geography, sponsorship, vault));
  return {
    score,
    reasons,
    eligibility,
    geography,
    requiredCount,
    verifiedSkillCount: verifiedSkills.length,
    familyFit,
  };
}
