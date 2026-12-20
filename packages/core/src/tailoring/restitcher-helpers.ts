import type { BaseCvProfile, PortalJob, ProfileLoop } from '../types/autopilot';

export const JD_NOISE = new Set([
  'and', 'the', 'for', 'with', 'from', 'that', 'this', 'will', 'are', 'our',
  'you', 'your', 'role', 'team', 'work', 'experience', 'years', 'senior', 'staff', 'lead',
]);

const GENERIC_ACRONYMS = new Set([
  'APIS', 'SDKS', 'CLIS', 'SLAS', 'SLOS', 'KPIS', 'URLS', 'HTTP', 'JSON',
  'REST', 'YAML', 'HTML', 'CSS', 'XML', 'CSV', 'PDF', 'SAAS', 'B2B', 'B2C',
]);

const KNOWN_TECH_TERMS = new Set([
  'kafka', 'redis', 'grpc', 'rust', 'go', 'golang', 'python', 'typescript', 'javascript',
  'java', 'kotlin', 'scala', 'elixir', 'ruby', 'php', 'csharp', 'swift', 'react', 'nextjs',
  'nodejs', 'angular', 'vue', 'django', 'flask', 'fastapi', 'spring', 'kubernetes', 'k8s',
  'docker', 'terraform', 'ansible', 'helm', 'aws', 'gcp', 'azure', 'cloudflare', 'datadog',
  'prometheus', 'grafana', 'postgres', 'postgresql', 'mysql', 'mongodb', 'elasticsearch',
  'clickhouse', 'snowflake', 'bigquery', 'dbt', 'airflow', 'spark', 'flink', 'rabbitmq',
  'sqs', 'nats', 'graphql', 'rag', 'llm', 'pgvector', 'pinecone', 'pytorch', 'tensorflow',
  'stripe', 'blockchain', 'solidity', 'web3', 'openai', 'anthropic', 'nginx', 'envoy',
  'istio', 'cilium', 'ebpf', 'linux',
]);

export function toLowerSet(items: readonly string[]): Set<string> {
  return new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean));
}

export function uniqueBaseSkills(skills: readonly string[]): string[] {
  const seen = new Set<string>();
  return skills
    .map((s) => s.trim())
    .filter((s) => {
      const k = s.toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}

export interface ClassifiedSkills {
  readonly triple: string[];
  readonly jobVerified: string[];
  readonly loopVerified: string[];
  readonly reorderedSkills: string[];
}

export function classifyVerifiedSkills(
  skillsInput: readonly string[],
  loop: ProfileLoop | undefined,
  job: PortalJob,
): ClassifiedSkills {
  const baseSkills = uniqueBaseSkills(skillsInput);
  const [loopSet, jobSet] = [toLowerSet(loop?.highlightedSkills ?? []), toLowerSet(job.requiredSkills)];
  const triple = baseSkills.filter((s) => loopSet.has(s.toLowerCase()) && jobSet.has(s.toLowerCase()));
  const jobVerified = baseSkills.filter((s) => jobSet.has(s.toLowerCase()));
  const loopVerified = baseSkills.filter((s) => loopSet.has(s.toLowerCase()));
  return {
    triple,
    jobVerified,
    loopVerified,
    reorderedSkills: uniqueBaseSkills([...triple, ...jobVerified, ...loopVerified, ...baseSkills]),
  };
}

export function buildHeadline(baseCv: BaseCvProfile, loop: ProfileLoop, topSkills: readonly string[]): string {
  const focus = topSkills.slice(0, 3);
  if (focus.length > 0) return `${loop.name} · ${focus.join(' · ')}`;
  return loop.name === baseCv.headline ? loop.name : `${loop.name} · ${baseCv.headline}`;
}

export function ensureSentence(text: string): string {
  const t = text.trim().replace(/\s+/g, ' ');
  return !t ? '' : /[.!?]$/.test(t) ? t : `${t}.`;
}

export function hasWordMatch(haystackLower: string, tokenLower: string): boolean {
  if (!tokenLower) return false;
  if (tokenLower.length > 3) return haystackLower.includes(tokenLower);
  return new RegExp(`(^|[^a-z0-9])${tokenLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^a-z0-9])`).test(haystackLower);
}

function buildVerificationCorpus(baseCv: BaseCvProfile): string {
  return [
    baseCv.headline,
    baseCv.summary,
    baseCv.skills.join(' '),
    ...baseCv.experiences.flatMap((e) => [e.roleTitle, e.company, ...e.bullets]),
  ].join(' ').toLowerCase();
}

function hasLatencyWithinBound(corpus: string, maxMs: number): boolean {
  return Array.from(corpus.matchAll(/(\d+(?:\.\d+)?)\s*ms\b/g)).some((m) => Number(m[1]) <= maxMs);
}

/** Returns true only when accentAngle contains no unverified tech, metric, or ungrammatical role claims. */
export function verifyAccentAngle(rawAngle: string, baseCv: BaseCvProfile): boolean {
  const angle = rawAngle.trim().replace(/[.!?]+$/, '').trim();
  if (!angle || /\bleveraging\b/i.test(angle) || /^(?:senior|staff|principal|lead|junior|associate|chief|head of|vp of)\s+/i.test(angle)) return false;
  const corpus = buildVerificationCorpus(baseCv);
  const lower = angle.toLowerCase();
  if (corpus.includes(lower)) return true;
  if (Array.from(lower.matchAll(/\bsub-(\d+(?:\.\d+)?)\s*ms\b/g)).some((sub) => !hasLatencyWithinBound(corpus, Number(sub[1])))) return false;
  const noSub = lower.replace(/\bsub-\d+(?:\.\d+)?\s*ms\b/g, ' ');
  if (Array.from(noSub.matchAll(/\b(zero-loss|zero-downtime|p\d\d|\d+(?:\.\d+)?%|\d+(?:\.\d+)?x|\d+(?:\.\d+)?\s*ms)\b/g)).some((c) => !hasWordMatch(corpus, c[1]!))) return false;
  const tokens = angle.match(/[A-Za-z][A-Za-z0-9+#.-]*/g) ?? [];
  return tokens.every((tok, i) => {
    const tl = tok.toLowerCase();
    if (GENERIC_ACRONYMS.has(tok.toUpperCase()) || /^sub-\d/i.test(tok)) return true;
    if (KNOWN_TECH_TERMS.has(tl) && !hasWordMatch(corpus, tl)) return false;
    return !(i > 0 && /^[A-Z]/.test(tok) && !/^[A-Z]{2,}s?$/.test(tok) && !hasWordMatch(corpus, tl));
  });
}

export function buildSummary(baseCv: BaseCvProfile, loop: ProfileLoop, verifiedSkills: readonly string[]): string {
  const baseSummary = ensureSentence(baseCv.summary);
  const angle = loop.accentAngle.trim().replace(/[.!?]+$/, '').trim();
  if (angle && !baseSummary.toLowerCase().includes(angle.toLowerCase()) && verifyAccentAngle(angle, baseCv)) {
    const first = angle.split(/[\s,;/]+/)[0] ?? '';
    const phrased = first && !new Set(baseCv.skills).has(first) && /^[A-Z][a-z]/.test(angle) ? `${angle.charAt(0).toLowerCase()}${angle.slice(1)}` : angle;
    return baseSummary ? `${baseSummary} Focused on ${phrased}.` : `Focused on ${phrased}.`;
  }
  const extra = verifiedSkills.filter((s) => s.trim() && !hasWordMatch(baseSummary.toLowerCase(), s.trim().toLowerCase())).slice(0, 3);
  if (baseSummary) return extra.length > 0 ? `${baseSummary} Verified experience includes ${extra.join(', ')}.` : baseSummary;
  const head = baseCv.headline.trim() || baseCv.experiences[0]?.roleTitle.trim() || '';
  return !head ? '' : extra.length > 0 ? `${head} with verified experience in ${extra.join(', ')}.` : ensureSentence(head);
}

export function scoreBulletOverlap(
  bullet: string,
  roleTitle: string,
  loop: ProfileLoop,
  jobTokens: readonly string[],
  loopSkillTokens: readonly string[],
): number {
  const [lower, roleLower] = [bullet.toLowerCase(), roleTitle.toLowerCase()];
  let score = loopSkillTokens.reduce((acc, t) => (hasWordMatch(lower, t) ? acc + 2 : acc), 0)
    + jobTokens.reduce((acc, t) => (hasWordMatch(lower, t) ? acc + 1.5 : acc), 0);
  const titleWords = Array.from(toLowerSet([...loop.name.split(/\s+/), ...loop.roleTitles.flatMap((t) => t.split(/\s+/))])).filter((t) => t.length >= 3 && !JD_NOISE.has(t));
  for (const lt of titleWords) score += (hasWordMatch(roleLower, lt) ? 0.6 : 0) + (hasWordMatch(lower, lt) ? 0.5 : 0);
  return /\d/.test(bullet) ? score + 0.25 : score;
}

export function normalizeBulletText(bullet: string): string {
  const cleaned = bullet.replace(/^[\s•\-*]+/, '').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  if (!cleaned) return '';
  const cap = /^[a-z]/.test(cleaned) ? `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1)}` : cleaned;
  return /[.!?]$/.test(cap) ? cap : `${cap}.`;
}

export function computeAtsScore(
  expCount: number,
  job: PortalJob,
  tripleCount: number,
  jobVerifiedCount: number,
): number {
  if (job.requiredSkills.length === 0) return Math.min(100, 82 + Math.min(18, expCount * 4));
  const raw = Math.round(45 + (jobVerifiedCount / job.requiredSkills.length) * 40 + Math.min(15, tripleCount * 5));
  return Math.max(0, Math.min(100, raw));
}

export function fingerprintText(text: string): string {
  let [h1, h2] = [0x811c9dc5, 0x9e3779b9];
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}
