import { searchGlobalLocations } from '../country/global-atlas';
import type { BaseCvProfile, OpenEndedIntent, ProfileLoop, WorkArrangement } from '../types/autopilot';

interface RoleFamilySpec {
  readonly id: string;
  readonly name: string;
  readonly roleTitles: readonly string[];
  readonly matchKeys: readonly string[];
  readonly keywords: readonly string[];
  readonly accentAngle: string;
}

const ROLE_FAMILIES: readonly RoleFamilySpec[] = [
  { id: 'suggested-backend-distributed', name: 'Backend & Distributed Systems', roleTitles: ['Senior Backend Engineer', 'Distributed Systems Engineer', 'Staff Backend Engineer'], matchKeys: ['backend', 'distributed'], keywords: ['go', 'golang', 'java', 'rust', 'c++', 'kafka', 'grpc', 'postgresql', 'redis', 'microservices', 'sql', 'api', 'backend', 'distributed'], accentAngle: 'High-throughput APIs, distributed systems, and reliable data pipelines' },
  { id: 'suggested-ai-ml-platform', name: 'AI & ML Platform Engineer', roleTitles: ['AI Platform Engineer', 'LLM Systems Engineer', 'Applied AI Engineer'], matchKeys: ['ai', 'ml', 'llm', 'rag'], keywords: ['python', 'rag', 'llm', 'evals', 'pytorch', 'tensorflow', 'pgvector', 'agent', 'inference', 'ai', 'ml', 'embeddings'], accentAngle: 'Production AI orchestration, retrieval pipelines, and evaluation harnesses' },
  { id: 'suggested-fullstack-product', name: 'Full-Stack & Product Engineer', roleTitles: ['Senior Full-Stack Engineer', 'Product Engineer', 'Founding Engineer'], matchKeys: ['full-stack', 'fullstack', 'product engineer', 'founding'], keywords: ['typescript', 'react', 'next.js', 'nextjs', 'node.js', 'graphql', 'postgresql', 'stripe', 'product', 'full-stack', 'fullstack'], accentAngle: 'End-to-end product execution across web interfaces, APIs, and billing' },
  { id: 'suggested-cloud-sre-devops', name: 'Cloud & SRE Platform Engineer', roleTitles: ['Site Reliability Engineer', 'Cloud Infrastructure Engineer', 'DevOps Platform Engineer'], matchKeys: ['sre', 'reliability', 'devops', 'cloud', 'infrastructure'], keywords: ['kubernetes', 'k8s', 'docker', 'terraform', 'aws', 'gcp', 'azure', 'ci/cd', 'prometheus', 'linux', 'sre', 'devops', 'failover'], accentAngle: 'Multi-region reliability, infrastructure automation, and cloud efficiency' },
  { id: 'suggested-data-engineering', name: 'Data & Pipeline Engineer', roleTitles: ['Senior Data Engineer', 'Streaming Data Engineer', 'Analytics Platform Engineer'], matchKeys: ['data engineer', 'analytics', 'streaming data'], keywords: ['python', 'sql', 'spark', 'kafka', 'dbt', 'airflow', 'snowflake', 'bigquery', 'etl', 'warehouse', 'data', 'pipeline'], accentAngle: 'Streaming ingestion, warehouse modeling, and high-volume data pipelines' },
  { id: 'suggested-frontend-design', name: 'Frontend & Design Systems Engineer', roleTitles: ['Senior Frontend Engineer', 'Design Systems Engineer', 'UI Platform Engineer'], matchKeys: ['frontend', 'design system', 'ui platform'], keywords: ['typescript', 'react', 'next.js', 'css', 'tailwind', 'accessibility', 'a11y', 'figma', 'storybook', 'frontend', 'ui'], accentAngle: 'Accessible design systems, responsive web UIs, and client performance' },
  { id: 'suggested-security-platform', name: 'Security & Platform Trust Engineer', roleTitles: ['Platform Security Engineer', 'Application Security Engineer', 'Identity & Auth Engineer'], matchKeys: ['security', 'appsec', 'identity', 'auth'], keywords: ['security', 'oauth', 'oidc', 'iam', 'rls', 'tls', 'auth', 'compliance', 'appsec', 'cryptography', 'hardened'], accentAngle: 'Identity isolation, application hardening, and zero-trust platform controls' },
  { id: 'suggested-technical-lead', name: 'Staff & Technical Lead', roleTitles: ['Staff Software Engineer', 'Principal Engineer', 'Technical Lead'], matchKeys: ['technical lead', 'principal', 'engineering lead', 'staff software'], keywords: ['staff', 'principal', 'lead', 'architected', 'mentored', 'multi-region', 'roadmap', 'ownership', 'cross-functional'], accentAngle: 'Cross-team technical architecture, mentorship, and execution leadership' },
];

const ISO_EXACT_UPPER = new Set([
  'US', 'UK', 'GB', 'DE', 'NL', 'SG', 'AU', 'CA', 'JP', 'IN', 'FR', 'CH',
  'SE', 'PL', 'NZ', 'IE', 'KR', 'BR', 'MX', 'SA', 'AE', 'UAE', 'USA', 'EG', 'NG', 'KE', 'ZA',
]);
function dedupeStrings(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    const key = trimmed.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function hasToken(haystack: string, token: string): boolean {
  const clean = token.trim().toLowerCase();
  if (!clean) return false;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i').test(haystack);
}

function extractExcludedTerms(prompt: string): string[] {
  const out: string[] = [];
  const clauses = [
    ...prompt.matchAll(/\b(?:avoid|without|excluding|exclude)\s+([^.;!\n]+)/gi),
    ...prompt.matchAll(/\bno\s+(?!(?:employer\s+)?(?:visa\s+)?sponsorship\b|remote\b|hybrid\b|on-?site\b)([^.;!\n]+)/gi),
  ];
  for (const match of clauses) {
    for (const part of (match[1] ?? '').split(/,|\/|;|\band\b|\bor\b/i)) {
      const clean = part.trim().toLowerCase();
      if (clean.length >= 2 && clean.split(/\s+/).length <= 3) out.push(clean);
    }
  }
  return dedupeStrings(out);
}

function extractVisaPreference(prompt: string): boolean | undefined {
  if (/\b(?:no|without|don'?t\s+need|not\s+need(?:ing)?)\s+(?:employer\s+)?(?:visa\s+)?sponsorship\b|\bauthorized\s+to\s+work\b/i.test(prompt)) return false;
  if (/\b(?:need|require|seeking|want|must\s+sponsor)\s+(?:employer\s+)?(?:visa\s+)?sponsorship\b|\bvisa\s+sponsorship\b|\bsponsorship\s+(?:needed|required)\b/i.test(prompt)) return true;
  return undefined;
}

function extractRemotePreference(prompt: string): WorkArrangement | undefined {
  if (/\bon-?site\s+only\b/i.test(prompt)) return 'onsite';
  if (/\bhybrid\s+only\b/i.test(prompt)) return 'hybrid';
  if (/\bremote\b/i.test(prompt) && !/\b(?:no|avoid)\s+remote\b/i.test(prompt)) return 'remote';
  if (/\bhybrid\b/i.test(prompt) && !/\b(?:no|avoid)\s+hybrid\b/i.test(prompt)) return 'hybrid';
  if (/\bon-?site\b/i.test(prompt) && !/\b(?:no|avoid)\s+on-?site\b/i.test(prompt)) return 'onsite';
  return undefined;
}

function resolveAtlasCandidate(candidate: string, strictShort: boolean): string | null {
  const clean = candidate.trim().replace(/[.,;:]+$/g, '');
  if (!clean || (strictShort && clean.length < 3 && !ISO_EXACT_UPPER.has(clean))) return null;
  const norm = clean.toLowerCase();
  const top = searchGlobalLocations(clean)[0];
  if (!top) return null;
  const labelLower = top.label.toLowerCase();
  const terms = (top.searchTerms ?? '').toLowerCase();
  const ok = top.code.toLowerCase() === norm || labelLower === norm || labelLower.startsWith(`${norm},`)
    || hasToken(terms, norm) || (top.kind === 'macro' && labelLower.includes(norm));
  return ok ? top.code : null;
}

function takeLocationPhrase(words: readonly string[], index: number): { code: string; size: number } | null {
  const max = Math.min(3, words.length - index);
  for (let size = max; size >= 1; size -= 1) {
    const phrase = words.slice(index, index + size).join(' ');
    const code = resolveAtlasCandidate(phrase, size === 1);
    if (code) return { code, size };
  }
  return null;
}

function extractLocations(prompt: string): string[] {
  const positive = prompt.replace(/\b(?:avoid|without|excluding|exclude|no)\s+[^.;!\n]+/gi, ' ');
  const words = positive.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'.-]*/g) ?? [];
  const found: string[] = [];
  let index = 0;
  while (index < words.length) {
    const phrase = takeLocationPhrase(words, index);
    if (!phrase) {
      index += 1;
      continue;
    }
    found.push(phrase.code);
    index += phrase.size;
  }
  return dedupeStrings(found);
}

function extractRolesAndSkills(prompt: string, baseCv: BaseCvProfile, excluded: readonly string[]): {
  parsedRoles: string[];
  parsedSkills: string[];
} {
  const lower = prompt.toLowerCase();
  const excludedSet = new Set(excluded.map((e) => e.toLowerCase()));
  const roleMatches: string[] = [];
  for (const family of ROLE_FAMILIES) {
    if (family.roleTitles.some((t) => hasToken(lower, t)) || family.matchKeys.some((k) => hasToken(lower, k))) {
      roleMatches.push(family.roleTitles[0] ?? family.name);
    }
  }
  for (const m of prompt.matchAll(/\b((?:staff|senior|principal|lead|applied|founding)\s+[A-Za-z/-]+\s+(?:engineer|developer|architect|lead))\b/gi)) {
    roleMatches.push(m[1] ?? '');
  }
  const skillPool = dedupeStrings([...baseCv.skills, ...ROLE_FAMILIES.flatMap((f) => f.keywords)]);
  const parsedSkills = skillPool.filter((skill) => !excludedSet.has(skill.toLowerCase()) && hasToken(lower, skill));
  return { parsedRoles: dedupeStrings(roleMatches), parsedSkills: dedupeStrings(parsedSkills) };
}

export function parseOpenEndedIntent(rawPrompt: string, baseCv: BaseCvProfile): OpenEndedIntent {
  const trimmed = rawPrompt.trim();
  const excludedTerms = extractExcludedTerms(trimmed);
  const { parsedRoles, parsedSkills } = extractRolesAndSkills(trimmed, baseCv, excludedTerms);
  return {
    rawPrompt: trimmed,
    parsedRoles,
    parsedLocations: extractLocations(trimmed),
    parsedSkills,
    excludedTerms,
    visaRequired: extractVisaPreference(trimmed),
    remotePreference: extractRemotePreference(trimmed),
  };
}

function isFamilyActive(family: RoleFamilySpec, activeLoops: readonly ProfileLoop[]): boolean {
  const famTitles = new Set(family.roleTitles.map((t) => t.toLowerCase()));
  const famName = family.name.toLowerCase();
  return activeLoops.some((loop) => {
    const loopTexts = [loop.name.toLowerCase(), ...loop.roleTitles.map((t) => t.toLowerCase())];
    return loop.id === family.id || loop.name.toLowerCase() === famName
      || loopTexts.some((t) => famTitles.has(t))
      || family.matchKeys.some((key) => loopTexts.some((t) => hasToken(t, key)));
  });
}

function scoreFamily(family: RoleFamilySpec, baseCv: BaseCvProfile, intent?: OpenEndedIntent): {
  score: number;
  matchedSkills: string[];
} {
  const cvCorpus = [baseCv.headline, baseCv.summary, ...baseCv.skills, ...baseCv.experiences.flatMap((e) => [e.roleTitle, ...e.bullets])].join(' ').toLowerCase();
  const matchedSkills = baseCv.skills.filter((s) => family.keywords.some((k) => s.toLowerCase() === k || s.toLowerCase().includes(k)));
  let score = matchedSkills.length * 3 + family.keywords.filter((k) => hasToken(cvCorpus, k)).length;
  if (intent) {
    const intentText = [...intent.parsedRoles, ...intent.parsedSkills, intent.rawPrompt].join(' ').toLowerCase();
    if (family.matchKeys.some((k) => hasToken(intentText, k))) score += 5;
    if (intent.excludedTerms.some((ex) => family.name.toLowerCase().includes(ex))) score -= 20;
  }
  return { score, matchedSkills };
}

function toSuggestedLoop(
  family: RoleFamilySpec,
  baseCv: BaseCvProfile,
  activeLoops: readonly ProfileLoop[],
  matchedSkills: readonly string[],
  intent?: OpenEndedIntent,
): ProfileLoop {
  const fallback = activeLoops[0];
  const targetCountries = intent?.parsedLocations.length ? intent.parsedLocations.slice(0, 4)
    : fallback?.targetCountries.length ? [...fallback.targetCountries] : ['WORLDWIDE_REMOTE'];
  const workModes: WorkArrangement[] = intent?.remotePreference ? [intent.remotePreference]
    : fallback?.workModes.length ? [...fallback.workModes] : ['remote', 'hybrid'];
  const highlightedSkills = dedupeStrings([...matchedSkills, ...baseCv.skills]).slice(0, 5);
  return {
    id: family.id,
    name: family.name,
    roleTitles: [...family.roleTitles],
    targetCountries,
    workModes,
    minSalaryUsd: fallback?.minSalaryUsd ?? 140000,
    currency: fallback?.currency ?? 'USD',
    stretchMode: 'smart_restitch',
    autopilotMode: fallback?.autopilotMode ?? 'dream_review',
    dreamThreshold: fallback?.dreamThreshold ?? 90,
    dailyLimit: Math.min(10, fallback?.dailyLimit ?? 8),
    visaSponsorshipNeeded: intent?.visaRequired ?? fallback?.visaSponsorshipNeeded ?? false,
    isActive: false,
    highlightedSkills: highlightedSkills.length > 0 ? highlightedSkills : [baseCv.headline],
    accentAngle: family.accentAngle,
    isSuggested: true,
    stats: { matchedCount: Math.max(3, matchedSkills.length * 2), restitchedCount: 0, autoAppliedCount: 0, needsActionCount: 0, repliesCount: 0 },
  };
}

export function expandAdjacentJobProfiles(
  baseCv: BaseCvProfile,
  activeLoops: readonly ProfileLoop[],
  intent?: OpenEndedIntent,
): ProfileLoop[] {
  return ROLE_FAMILIES
    .filter((family) => !isFamilyActive(family, activeLoops))
    .map((family) => ({ family, ...scoreFamily(family, baseCv, intent) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ family, matchedSkills }) => toSuggestedLoop(family, baseCv, activeLoops, matchedSkills, intent));
}
