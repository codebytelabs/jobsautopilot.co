import { sanitizeAndGuardPosting } from '@ja/core/jobs';
import { scoreJobAgainstLoop } from '@ja/core/scoring';
import type { AutopilotWorkspaceState, PortalJob, PostingEvidence, ProfileLoop } from '@ja/core/types';
import {
  computePostingKey,
  extractCountryCodes,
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
  for (const candidate of [...KNOWN_JD_SKILLS, ...baseSkills]) {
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

function detectExplicitWorkMode(location: string, override?: PostingEvidence['workMode']): PostingEvidence['workMode'] {
  if (override) return override;
  const lower = location.toLowerCase();
  if (lower.includes('hybrid')) return 'hybrid';
  if (lower.includes('onsite') || lower.includes('on-site')) return 'onsite';
  if (lower.includes('remote')) return 'remote';
  return 'unknown';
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
  return {
    sourceKind: input.isOfficial ? 'official_ats' : 'pasted',
    postingKey: computePostingKey({ url: input.safeUrl, company: input.safeCompany, title: input.safeTitle, location: input.safeLocation, text: input.safeDesc }),
    applyUrl: input.applyUrl ?? (input.safeUrl.startsWith('https://') ? input.safeUrl : null),
    checkedAt: input.isOfficial ? (input.checkedAt ?? new Date().toISOString()) : null,
    publication: input.isOfficial ? 'listed' : 'unknown',
    workMode: input.workMode,
    countryCodes: extractCountryCodes(input.safeLocation),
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
  const safeDesc = sanitizeImportText(input.description, /<[^>]+>/.test(input.description) ? 'html' : 'text');
  const extracted = extractRequiredSkillsFromJd(safeTitle, safeDesc, state.baseCv.skills);
  const safeUrl = input.url.trim();
  const isOfficial = input.sourceKind === 'official_ats' && safeUrl.startsWith('https://');
  const workMode = detectExplicitWorkMode(safeLocation, input.workMode);
  const salary = input.salary ?? null;
  const posting = buildPostingEvidence({ safeUrl, safeCompany, safeTitle, safeLocation, safeDesc, isOfficial, workMode, salary, applyUrl: input.applyUrl, checkedAt: input.checkedAt });
  const draft: PortalJob = {
    id: `job-custom-${Date.now().toString(36)}`,
    title: safeTitle, company: safeCompany, location: safeLocation || 'Location not specified',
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
  const match = scoreJobAgainstLoop(state.baseCv, loop, draft);
  return { ...draft, matchScore: match.score, matchReasons: match.reasons };
}
