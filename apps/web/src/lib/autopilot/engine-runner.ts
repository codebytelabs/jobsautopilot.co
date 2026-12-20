import { formatSalaryFloor } from '@ja/core/country';
import { sanitizeAndGuardPosting } from '@ja/core/jobs';
import { scoreJobAgainstLoop } from '@ja/core/scoring';
import { restitchCvForJob } from '@ja/core/tailoring';
import type {
  ActionHoldReason,
  ApplicationStage,
  AppliedApplication,
  AutopilotActivityEvent,
  AutopilotWorkspaceState,
  BaseCvProfile,
  PortalJob,
  ProfileLoop,
} from '@ja/core/types';

export interface CycleBatchResult {
  nextState: AutopilotWorkspaceState;
  summary: { autoApplied: number; heldFor1Click: number };
}

export interface CustomJobImportInput {
  url: string;
  title: string;
  company: string;
  location: string;
  loopId: string;
  description: string;
}

function resolveHoldReason(
  job: PortalJob,
  loop: ProfileLoop,
  score: number,
  state: AutopilotWorkspaceState,
): ActionHoldReason | null {
  if (job.hasCaptchaOrLoginWall && state.settings.pauseOnCaptchaOrLogin) return 'captcha_or_login';
  if (!job.directAutoApplySupported) return 'portal_1click';
  if (loop.autopilotMode === 'copilot') return 'copilot_review';
  if (loop.autopilotMode === 'dream_review' && score >= loop.dreamThreshold) return 'dream_role_hold';
  if (state.settings.holdDreamRolesForReview && loop.autopilotMode !== 'full_autopilot' && score >= state.settings.dreamRoleThreshold) {
    return 'dream_role_hold';
  }
  return null;
}

const PREPARED_NOTE = 'Prepared tailored packet & screening answers — ready for 1-click submit.';

export function buildApplicationFromJob(
  baseCv: BaseCvProfile,
  loop: ProfileLoop,
  job: PortalJob,
  via: AppliedApplication['appliedVia'],
  stage: ApplicationStage = 'needs_1click',
  holdReason?: ActionHoldReason,
  userConfirmedSubmit = false,
): AppliedApplication {
  const restitchedPacket = restitchCvForJob(baseCv, loop, job);
  const topBullet = restitchedPacket.bulletDiffs[0]?.restitchedBullet ?? baseCv.headline;
  const note = userConfirmedSubmit
    ? `Manually Submitted after your confirmation via ${via.replaceAll('_', ' ')}.`
    : holdReason
      ? `Held cleanly (${holdReason.replaceAll('_', ' ')}) for 1-click sign-off.`
      : PREPARED_NOTE;
  return {
    id: `app-${job.id}-${Date.now().toString(36)}`,
    jobId: job.id, loopId: loop.id, loopName: loop.name,
    company: job.company, roleTitle: job.title, location: job.location,
    salaryLabel: job.salaryLabel, atsProvider: job.atsProvider, matchScore: job.matchScore,
    stage, ...(holdReason ? { holdReason } : {}), appliedVia: via,
    appliedAtLabel: 'Just now', latestNote: note, restitchedPacket,
    interviewPrepPoints: [
      `Lead with: ${topBullet}`,
      loop.accentAngle.trim()
        ? `Emphasize ${loop.accentAngle.trim()} for ${job.company}.`
        : `Highlight your verified ${loop.name} outcomes for ${job.company}.`,
    ],
  };
}

function makeActivityEvent(
  job: PortalJob,
  loop: ProfileLoop,
  holdReason: ActionHoldReason | null,
  userConfirmedSubmit = false,
): AutopilotActivityEvent {
  const actionType =
    holdReason === 'captcha_or_login' || holdReason === 'portal_1click'
      ? 'paused_captcha'
      : holdReason ? 'held_dream_role' : userConfirmedSubmit ? 'auto_applied' : 'restitched';
  const summary = userConfirmedSubmit
    ? `Manually Submitted to ${job.company} after your confirmation.`
    : holdReason
      ? `Paused (${holdReason.replaceAll('_', ' ')}) at ${job.matchScore}% match.`
      : PREPARED_NOTE;
  return {
    id: `evt-${job.id}-${Date.now().toString(36)}`,
    timestampLabel: 'Just now', loopId: loop.id, loopName: loop.name, jobId: job.id,
    company: job.company, roleTitle: job.title, actionType, summary,
  };
}

function updateLoopCounters(
  loops: ProfileLoop[],
  deltas: Map<string, { applied: number; held: number; restitched: number }>,
): ProfileLoop[] {
  return loops.map((loop) => {
    const d = deltas.get(loop.id);
    if (!d) return loop;
    return {
      ...loop,
      stats: {
        ...loop.stats,
        restitchedCount: loop.stats.restitchedCount + d.restitched,
        autoAppliedCount: loop.stats.autoAppliedCount + d.applied,
        needsActionCount: Math.max(0, loop.stats.needsActionCount + d.held),
      },
    };
  });
}

function processBatchJob(state: AutopilotWorkspaceState, job: PortalJob, loop: ProfileLoop) {
  const match = scoreJobAgainstLoop(state.baseCv, loop, job);
  const scoredJob: PortalJob = { ...job, matchScore: match.score, matchReasons: match.reasons };
  const holdReason = resolveHoldReason(scoredJob, loop, match.score, state);
  const status: PortalJob['status'] = 'needs_1click';
  const app = buildApplicationFromJob(state.baseCv, loop, scoredJob, 'autopilot_24_7', 'needs_1click', holdReason ?? undefined);
  const event = makeActivityEvent(scoredJob, loop, holdReason);
  const prepared = true;
  return { job: { ...scoredJob, status }, app, event, held: holdReason !== null, prepared };
}

export function executeAutopilotBatch(state: AutopilotWorkspaceState): CycleBatchResult {
  if (!state.settings.masterAutopilotEnabled) return { nextState: state, summary: { autoApplied: 0, heldFor1Click: 0 } };
  const activeLoops = new Map(state.loops.filter((l) => l.isActive).map((l) => [l.id, l]));
  const blocked = new Set(state.settings.blockedCompanies.map((c) => c.trim().toLowerCase()));
  const batch = state.jobs.filter((j) => j.status === 'discovered' && activeLoops.has(j.matchedLoopId) && !blocked.has(j.company.toLowerCase())).slice(0, 4);
  if (batch.length === 0) return { nextState: state, summary: { autoApplied: 0, heldFor1Click: 0 } };
  const results = batch.map((j) => processBatchJob(state, j, activeLoops.get(j.matchedLoopId)!));
  const jobMap = new Map(results.map((r) => [r.job.id, r.job]));
  const deltas = new Map<string, { applied: number; held: number; restitched: number }>();
  for (const r of results) {
    const prev = deltas.get(r.job.matchedLoopId) ?? { applied: 0, held: 0, restitched: 0 };
    const appliedBump = r.prepared && !r.held ? 1 : 0;
    deltas.set(r.job.matchedLoopId, {
      applied: prev.applied + appliedBump,
      held: prev.held + (r.held ? 1 : 0),
      restitched: prev.restitched + 1,
    });
  }
  const heldFor1Click = results.filter((r) => r.held).length;
  return {
    nextState: {
      ...state,
      jobs: state.jobs.map((j) => jobMap.get(j.id) ?? j),
      applications: [...results.map((r) => r.app), ...state.applications],
      activityFeed: [...results.map((r) => r.event), ...state.activityFeed].slice(0, 30),
      loops: updateLoopCounters(state.loops, deltas),
      settings: { ...state.settings, lastCycleAtLabel: 'Just now' },
    },
    summary: {
      autoApplied: results.filter((r) => r.prepared && !r.held).length,
      heldFor1Click,
    },
  };
}

export function applySingleJob(
  state: AutopilotWorkspaceState,
  jobId: string,
  via: '1click_approved' | 'browser_companion' = '1click_approved',
): AutopilotWorkspaceState {
  const job = state.jobs.find((item) => item.id === jobId);
  const loop = job ? (state.loops.find((item) => item.id === job.matchedLoopId) ?? state.loops[0]) : undefined;
  if (!job || !loop) return state;
  const compiled = buildApplicationFromJob(
    state.baseCv,
    loop,
    { ...job, status: 'applied' },
    via,
    'auto_applied',
    undefined,
    true,
  );
  const idx = state.applications.findIndex((app) => app.jobId === jobId);
  const applications = idx >= 0 ? state.applications.map((a, i) => (i === idx ? { ...compiled, id: a.id } : a)) : [compiled, ...state.applications];
  const deltas = new Map([[loop.id, { applied: 1, held: job.status === 'needs_1click' ? -1 : 0, restitched: idx >= 0 ? 0 : 1 }]]);
  return {
    ...state,
    jobs: state.jobs.map((item) => (item.id === jobId ? { ...item, status: 'applied' } : item)),
    applications,
    activityFeed: [makeActivityEvent(job, loop, null, true), ...state.activityFeed].slice(0, 30),
    loops: updateLoopCounters(state.loops, deltas),
  };
}

const KNOWN_JD_SKILLS: readonly string[] = [
  'Rust', 'Blockchain', 'Solidity', 'Web3', 'Smart Contracts', 'Ethereum',
  'Go', 'Golang', 'Python', 'TypeScript', 'JavaScript', 'React', 'Next.js', 'Node.js',
  'Java', 'C++', 'C#', 'Ruby', 'Swift', 'Kotlin', 'Scala',
  'Kubernetes', 'Docker', 'Terraform', 'Ansible', 'Helm', 'AWS', 'GCP', 'Azure',
  'PostgreSQL', 'Postgres', 'MySQL', 'MongoDB', 'Redis', 'Kafka', 'RabbitMQ', 'DynamoDB', 'Elasticsearch',
  'gRPC', 'GraphQL', 'REST', 'Microservices', 'Distributed Systems', 'Linux', 'SQL',
  'CI/CD', 'GitHub Actions', 'Prometheus', 'Grafana', 'Datadog', 'OpenTelemetry',
  'Nginx', 'Envoy', 'Istio', 'Networking', 'BGP', 'DNS', 'TCP/IP', 'eBPF',
  'Security', 'IAM', 'OAuth', 'SSO', 'Snowflake', 'BigQuery', 'Databricks', 'Spark', 'Airflow',
  'PyTorch', 'TensorFlow', 'LLM', 'RAG',
];

const LOCATION_COUNTRY_MAP: readonly (readonly [RegExp, string])[] = [
  [/\b(singapore|sg)\b/i, 'SG'],
  [/\b(united kingdom|uk|london|manchester|edinburgh|cambridge)\b/i, 'GB'],
  [/\b(germany|deutschland|berlin|munich|hamburg|frankfurt)\b/i, 'DE'],
  [/\b(japan|tokyo|osaka)\b/i, 'JP'],
  [/\b(australia|sydney|melbourne|brisbane)\b/i, 'AU'],
  [/\b(india|bengaluru|bangalore|hyderabad|mumbai|pune|delhi)\b/i, 'IN'],
  [/\b(united states|usa|us|new york|san francisco|seattle|austin|boston|chicago)\b/i, 'US'],
  [/\b(canada|toronto|vancouver|montreal)\b/i, 'CA'],
  [/\b(netherlands|amsterdam|rotterdam)\b/i, 'NL'],
  [/\b(france|paris|lyon)\b/i, 'FR'],
  [/\b(ireland|dublin)\b/i, 'IE'],
  [/\b(uae|dubai|abu dhabi)\b/i, 'AE'],
  [/\b(switzerland|zurich|geneva)\b/i, 'CH'],
];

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
    return isTech ? re.test(cleaned) : /\b(golang|go\s+(?:services?|backend|api|apis|systems|microservices|runtime|developer|engineer)|python[,\s/]+go)\b/i.test(cleaned);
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
  for (const candidate of [...KNOWN_JD_SKILLS, ...baseSkills]) {
    const clean = candidate.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key) || !matchesSkillToken(haystack, clean)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out.slice(0, 12);
}

function inferCountryCode(location: string, loop: ProfileLoop): string {
  for (const [pattern, code] of LOCATION_COUNTRY_MAP) {
    if (pattern.test(location)) return code;
  }
  return loop.targetCountries.find((c) => c !== 'WORLDWIDE_REMOTE') ?? 'WW';
}

function normalizeUrlForDedupe(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${path}`;
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, '');
  }
}

export function findDuplicatePortalJob(jobs: readonly PortalJob[], input: CustomJobImportInput): PortalJob | undefined {
  const urlKey = normalizeUrlForDedupe(input.url);
  const companyKey = sanitizeAndGuardPosting(input.company, 'text').cleanedText.trim().toLowerCase();
  const titleKey = sanitizeAndGuardPosting(input.title, 'text').cleanedText.trim().toLowerCase();
  return jobs.find((job) => {
    if (urlKey && normalizeUrlForDedupe(job.sourceUrl) === urlKey) return true;
    return Boolean(companyKey && titleKey && job.company.trim().toLowerCase() === companyKey && job.title.trim().toLowerCase() === titleKey);
  });
}

function sanitizeImportText(raw: string, mode: 'text' | 'html' = 'text'): string {
  return sanitizeAndGuardPosting(raw, mode).cleanedText.replace(/\s+/g, ' ').trim();
}

export function buildImportedPortalJob(state: AutopilotWorkspaceState, input: CustomJobImportInput): PortalJob {
  const loop = state.loops.find((item) => item.id === input.loopId) ?? state.loops.find((item) => item.isActive) ?? state.loops[0]!;
  const safeTitle = sanitizeImportText(input.title);
  const safeCompany = sanitizeImportText(input.company);
  const safeLocation = sanitizeImportText(input.location) || 'Remote';
  const safeDesc = sanitizeImportText(input.description, /<[^>]+>/.test(input.description) ? 'html' : 'text');
  const extracted = extractRequiredSkillsFromJd(safeTitle, safeDesc, state.baseCv.skills);
  const safeUrl = input.url.trim();
  const isWorkday = safeUrl.toLowerCase().includes('workday');
  const draft: PortalJob = {
    id: `job-custom-${Date.now().toString(36)}`,
    title: safeTitle, company: safeCompany, location: safeLocation,
    countryCode: inferCountryCode(safeLocation, loop),
    workMode: safeLocation.toLowerCase().includes('hybrid') ? 'hybrid' : safeLocation.toLowerCase().includes('onsite') || safeLocation.toLowerCase().includes('on-site') ? 'onsite' : 'remote',
    salaryLabel: formatSalaryFloor(loop.minSalaryUsd, loop.currency), salaryMinUsd: loop.minSalaryUsd,
    atsProvider: safeUrl ? (isWorkday ? 'Workday' : 'Greenhouse') : 'Direct',
    directAutoApplySupported: Boolean(safeUrl) && !isWorkday, hasCaptchaOrLoginWall: isWorkday,
    visaFriendly: loop.visaSponsorshipNeeded, verifiedActive: true, postedAgo: 'Just now',
    matchedLoopId: loop.id, matchScore: 0, matchReasons: [],
    requiredSkills: extracted.length > 0 ? extracted : loop.highlightedSkills.slice(0, 4),
    descriptionSummary: safeDesc || `Imported role at ${safeCompany}.`,
    sourceUrl: safeUrl, status: 'discovered',
  };
  const match = scoreJobAgainstLoop(state.baseCv, loop, draft);
  return { ...draft, matchScore: match.score, matchReasons: match.reasons };
}
