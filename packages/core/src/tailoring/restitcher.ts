import type { BaseCvExperience, BaseCvProfile, PortalJob, ProfileLoop, RestitchedBulletDiff, RestitchedCvPacket, ScreeningQaItem } from '../types/autopilot';
import type { CvExperienceV2, CvProfileV2, CvSkillCategory } from '../types/cv-canonical';
import type { PageDensity } from './cv-document';
import { verifyBulletFacts, verifyBulletFactsV2 } from './fact-verifier';

export interface TailoredBulletOverlay {
  readonly highlightId: string; readonly experienceId: string; readonly experienceLabel: string;
  readonly highlightedOriginal: string; readonly polishedText: string; readonly matchedKeywords: readonly string[];
  readonly relevanceScore: number; readonly visible: boolean; readonly groundedFactLabel: string;
}
export interface TailoredExperienceOverlay {
  readonly experienceId: string; readonly roleTitle: string; readonly company: string; readonly periodRaw: string;
  readonly location: string; readonly bulletOrder: readonly string[]; readonly bullets: readonly TailoredBulletOverlay[];
}
export interface BulletPolishEntry { readonly highlightId: string; readonly highlightedOriginal: string; readonly polishedText: string }
export interface TailoredCvOverlay {
  readonly schemaVersion: '2.0'; readonly jobId: string; readonly loopId: string; readonly baseCvHash: string;
  readonly requestedDensity: PageDensity; readonly resolvedDensity: Exclude<PageDensity, 'auto'>;
  readonly tailoredHeadline: string; readonly tailoredSummary: string;
  readonly reorderedSkillCategories: readonly CvSkillCategory[]; readonly reorderedSkills: readonly string[];
  readonly experiences: readonly TailoredExperienceOverlay[]; readonly bulletPolishes: Readonly<Record<string, BulletPolishEntry>>;
  readonly screeningQa: readonly ScreeningQaItem[]; readonly atsCompatibilityScore: number;
}

export interface RestitchV2Options { readonly loop?: ProfileLoop | undefined; readonly pageDensity?: PageDensity | undefined; readonly baseCvHash?: string | undefined }
interface RankedBullet { exp: BaseCvExperience; bullet: string; bulletIndex: number; score: number }

const JD_NOISE = new Set(['and', 'the', 'for', 'with', 'from', 'that', 'this', 'will', 'are', 'our', 'you', 'your', 'role', 'team', 'work', 'experience', 'years', 'senior', 'staff', 'lead']);

function toLowerSet(items: readonly string[]): Set<string> { return new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean)); }
function uniqueBaseSkills(skills: readonly string[]): string[] {
  const seen = new Set<string>();
  return skills.map((s) => s.trim()).filter((s) => { const k = s.toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; });
}
function classifyVerifiedSkills(skillsInput: readonly string[], loop: ProfileLoop | undefined, job: PortalJob) {
  const baseSkills = uniqueBaseSkills(skillsInput);
  const [loopSet, jobSet] = [toLowerSet(loop?.highlightedSkills ?? []), toLowerSet(job.requiredSkills)];
  const triple = baseSkills.filter((s) => loopSet.has(s.toLowerCase()) && jobSet.has(s.toLowerCase()));
  const jobVerified = baseSkills.filter((s) => jobSet.has(s.toLowerCase()));
  const loopVerified = baseSkills.filter((s) => loopSet.has(s.toLowerCase()));
  return { triple, jobVerified, loopVerified, reorderedSkills: uniqueBaseSkills([...triple, ...jobVerified, ...loopVerified, ...baseSkills]) };
}
function buildHeadline(baseCv: BaseCvProfile, loop: ProfileLoop, topSkills: readonly string[]): string {
  const focus = topSkills.slice(0, 3);
  if (focus.length > 0) return `${loop.name} · ${focus.join(' · ')}`;
  return loop.name === baseCv.headline ? loop.name : `${loop.name} · ${baseCv.headline}`;
}
function ensureSentence(text: string): string {
  const t = text.trim().replace(/\s+/g, ' ');
  return !t ? '' : /[.!?]$/.test(t) ? t : `${t}.`;
}
const GENERIC_ACRONYMS = new Set(['APIS', 'SDKS', 'CLIS', 'SLAS', 'SLOS', 'KPIS', 'URLS', 'HTTP', 'JSON', 'REST', 'YAML', 'HTML', 'CSS', 'XML', 'CSV', 'PDF', 'SAAS', 'B2B', 'B2C']);
const KNOWN_TECH_TERMS = new Set(['kafka', 'redis', 'grpc', 'rust', 'go', 'golang', 'python', 'typescript', 'javascript', 'java', 'kotlin', 'scala', 'elixir', 'ruby', 'php', 'csharp', 'swift', 'react', 'nextjs', 'nodejs', 'angular', 'vue', 'django', 'flask', 'fastapi', 'spring', 'kubernetes', 'k8s', 'docker', 'terraform', 'ansible', 'helm', 'aws', 'gcp', 'azure', 'cloudflare', 'datadog', 'prometheus', 'grafana', 'postgres', 'postgresql', 'mysql', 'mongodb', 'elasticsearch', 'clickhouse', 'snowflake', 'bigquery', 'dbt', 'airflow', 'spark', 'flink', 'rabbitmq', 'sqs', 'nats', 'graphql', 'rag', 'llm', 'pgvector', 'pinecone', 'pytorch', 'tensorflow', 'stripe', 'blockchain', 'solidity', 'web3', 'openai', 'anthropic', 'nginx', 'envoy', 'istio', 'cilium', 'ebpf', 'linux']);
function hasWordMatch(haystackLower: string, tokenLower: string): boolean {
  if (!tokenLower) return false;
  if (tokenLower.length > 3) return haystackLower.includes(tokenLower);
  return new RegExp(`(^|[^a-z0-9])${tokenLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^a-z0-9])`).test(haystackLower);
}
function buildVerificationCorpus(baseCv: BaseCvProfile): string {
  return [baseCv.headline, baseCv.summary, baseCv.skills.join(' '), ...baseCv.experiences.flatMap((e) => [e.roleTitle, e.company, ...e.bullets])].join(' ').toLowerCase();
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
function buildSummary(baseCv: BaseCvProfile, loop: ProfileLoop, verifiedSkills: readonly string[]): string {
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

function scoreBulletOverlap(bullet: string, roleTitle: string, loop: ProfileLoop, jobTokens: readonly string[], loopSkillTokens: readonly string[]): number {
  const [lower, roleLower] = [bullet.toLowerCase(), roleTitle.toLowerCase()];
  let score = loopSkillTokens.reduce((acc, t) => (hasWordMatch(lower, t) ? acc + 2 : acc), 0)
    + jobTokens.reduce((acc, t) => (hasWordMatch(lower, t) ? acc + 1.5 : acc), 0);
  const titleWords = Array.from(toLowerSet([...loop.name.split(/\s+/), ...loop.roleTitles.flatMap((t) => t.split(/\s+/))])).filter((t) => t.length >= 3 && !JD_NOISE.has(t));
  for (const lt of titleWords) score += (hasWordMatch(roleLower, lt) ? 0.6 : 0) + (hasWordMatch(lower, lt) ? 0.5 : 0);
  return /\d/.test(bullet) ? score + 0.25 : score;
}
function normalizeBulletText(bullet: string): string {
  const cleaned = bullet.replace(/^[\s•\-*]+/, '').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  if (!cleaned) return '';
  const cap = /^[a-z]/.test(cleaned) ? `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1)}` : cleaned;
  return /[.!?]$/.test(cap) ? cap : `${cap}.`;
}
function rankAndRestitchBullets(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob, verifiedPool: readonly string[]): RestitchedBulletDiff[] {
  const [loopSkillTokens, jobTokens] = [Array.from(toLowerSet(loop.highlightedSkills)), Array.from(toLowerSet(job.requiredSkills))];
  const ranked: RankedBullet[] = baseCv.experiences.flatMap((exp) => exp.bullets.map((bullet, bulletIndex) => ({
    exp, bullet, bulletIndex, score: scoreBulletOverlap(bullet, exp.roleTitle, loop, jobTokens, loopSkillTokens),
  }))).sort((a, b) => (b.score !== a.score ? b.score - a.score : a.bulletIndex - b.bulletIndex));
  return ranked.map(({ exp, bullet, bulletIndex }) => {
    const candidate = normalizeBulletText(bullet);
    return {
      id: `${exp.id}-b${bulletIndex}`, experienceLabel: `${exp.roleTitle} · ${exp.company}`, originalBullet: bullet,
      restitchedBullet: candidate && verifyBulletFacts(candidate, [bullet]).passed ? candidate : bullet,
      matchedKeywords: verifiedPool.filter((s) => hasWordMatch(bullet.toLowerCase(), s.toLowerCase())), groundedFactLabel: `Grounded in Base CV · ${exp.company}`,
    };
  });
}
function buildCompensationQa(loop: ProfileLoop | undefined, job: PortalJob): ScreeningQaItem {
  const currency = loop?.currency ?? 'USD';
  const hasComp = Boolean(loop && loop.minSalaryUsd > 0);
  const answer = hasComp ? `Targeting ${currency} ${loop!.minSalaryUsd.toLocaleString('en-US')}+ base aligned with the ${job.salaryLabel} range.` : 'Not set — add your compensation expectation in Answer Vault.';
  return { id: 'qa-salary', question: `What are your compensation expectations (${currency})?`, answer, needsHumanInput: !hasComp };
}
function buildVisaQa(loop: ProfileLoop | undefined, job: PortalJob, workAuth: string): ScreeningQaItem {
  const cleanAuth = workAuth.trim();
  const question = `Will you require visa sponsorship for ${job.location}?`;
  if (loop?.visaSponsorshipNeeded) {
    return { id: 'qa-visa', question, answer: `${cleanAuth ? `Yes — ${cleanAuth}. Requesting` : 'Yes — requesting'} employer visa sponsorship for ${job.location}${job.visaFriendly ? ' (visa-friendly role)' : ''}.`, needsHumanInput: !job.visaFriendly };
  }
  if (cleanAuth) return { id: 'qa-visa', question, answer: `No — ${cleanAuth}${loop && loop.targetCountries.length > 0 ? ` (targeting ${loop.targetCountries.join(', ')})` : ''}.`, needsHumanInput: false };
  return { id: 'qa-visa', question, answer: 'Not set — add your work authorization in Answer Vault.', needsHumanInput: true };
}
function buildScreeningQa(headline: string, accentAngle: string, loop: ProfileLoop | undefined, job: PortalJob, verifiedFocus: readonly string[], topFactLabel: string | undefined, workAuth = ''): ScreeningQaItem[] {
  const skillsText = verifiedFocus.slice(0, 3).join(', ') || headline;
  return [
    { id: 'qa-role-fit', question: `Why are you a strong fit for ${job.title} at ${job.company}?`, answer: `${headline}${accentAngle ? ` focused on ${accentAngle}` : ''} with verified ${skillsText} experience${topFactLabel ? ` (${topFactLabel})` : ''}.`, needsHumanInput: false },
    buildCompensationQa(loop, job),
    buildVisaQa(loop, job, workAuth),
  ];
}

function computeAtsScore(expCount: number, job: PortalJob, tripleCount: number, jobVerifiedCount: number): number {
  if (job.requiredSkills.length === 0) return Math.min(100, 82 + Math.min(18, expCount * 4));
  const raw = Math.round(45 + (jobVerifiedCount / job.requiredSkills.length) * 40 + Math.min(15, tripleCount * 5));
  return Math.max(0, Math.min(100, raw));
}

export function restitchCvForJob(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob): RestitchedCvPacket {
  const { triple, jobVerified, loopVerified, reorderedSkills } = classifyVerifiedSkills(baseCv.skills, loop, job);
  const headlineSkills = triple.length > 0 ? triple : jobVerified.length > 0 ? jobVerified : loopVerified;
  const verifiedPool = uniqueBaseSkills([...triple, ...jobVerified, ...loopVerified]);
  const bulletDiffs = rankAndRestitchBullets(baseCv, loop, job, verifiedPool);
  const safeAngle = verifyAccentAngle(loop.accentAngle, baseCv) ? loop.accentAngle.trim() : '';
  return {
    tailoredHeadline: buildHeadline(baseCv, loop, headlineSkills), tailoredSummary: buildSummary(baseCv, loop, verifiedPool), reorderedSkills, bulletDiffs,
    screeningQa: buildScreeningQa(baseCv.headline, safeAngle, loop, job, headlineSkills, bulletDiffs[0]?.groundedFactLabel, baseCv.v2?.identity.workAuthorization ?? ''),
    atsCompatibilityScore: computeAtsScore(baseCv.experiences.length, job, triple.length, jobVerified.length),
  };
}
function fingerprintText(text: string): string {
  let [h1, h2] = [0x811c9dc5, 0x9e3779b9];
  for (let i = 0; i < text.length; i += 1) { const c = text.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193); h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b); }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function resolvePageDensityV2(baseCvV2: CvProfileV2, requested?: PageDensity): Exclude<PageDensity, 'auto'> {
  if (requested && requested !== 'auto') return requested;
  if (baseCvV2.experiences.length >= 4) return '2_page_balanced';
  const years: number[] = [];
  const currentYear = new Date().getUTCFullYear();
  for (const exp of baseCvV2.experiences) {
    const raw = `${exp.startDate} ${exp.endDate} ${exp.periodRaw}`;
    for (const m of raw.matchAll(/\b(?:19|20)\d{2}\b/g)) years.push(Number(m[0]));
    if (exp.isCurrent || /\b(present|current|now|ongoing|heute|actuel)\b/i.test(raw)) years.push(currentYear);
  }
  if (years.length >= 2 && Math.max(...years) - Math.min(...years) >= 7) return '2_page_balanced';
  if (years.length < 2 && /\b([7-9]|\d{2,})\+?\s*years?\b/i.test(baseCvV2.summary)) return '2_page_balanced';
  return '1_page_compact';
}

function buildV2Headline(baseCvV2: CvProfileV2, focusSkills: readonly string[]): string {
  const baseHeadline = baseCvV2.identity.headline.trim() || baseCvV2.experiences[0]?.roleTitle.trim() || 'Experienced Professional';
  const lower = baseHeadline.toLowerCase();
  const extra = focusSkills.filter((s) => !lower.includes(s.toLowerCase())).slice(0, 3);
  return extra.length > 0 ? `${baseHeadline} · ${extra.join(' · ')}` : baseHeadline;
}

function buildV2Summary(baseCvV2: CvProfileV2, matchedSkills: readonly string[]): string {
  const baseSummary = ensureSentence(baseCvV2.summary);
  if (!baseSummary) {
    const head = baseCvV2.identity.headline.trim() || baseCvV2.experiences[0]?.roleTitle.trim() || 'Experienced Professional';
    const company = baseCvV2.experiences[0]?.company.trim();
    const skillText = matchedSkills.slice(0, 4).join(', ');
    return `${head}${company ? ` with background at ${company}` : ''}${skillText ? ` across ${skillText}` : ''}.`;
  }
  const lower = baseSummary.toLowerCase();
  const missing = matchedSkills.filter((s) => !lower.includes(s.toLowerCase())).slice(0, 3);
  return missing.length > 0 ? `${baseSummary} Core strengths include ${missing.join(', ')}.` : baseSummary;
}

function reorderV2SkillCategories(categories: readonly CvSkillCategory[], prioritySkills: readonly string[]): CvSkillCategory[] {
  const rankMap = new Map(prioritySkills.map((s, idx) => [s.toLowerCase(), idx]));
  return categories
    .map((cat, origIdx) => {
      const items = [...uniqueBaseSkills(cat.items)].sort((a, b) => (rankMap.get(a.toLowerCase()) ?? 9999) - (rankMap.get(b.toLowerCase()) ?? 9999));
      const hits = items.filter((s) => (rankMap.get(s.toLowerCase()) ?? 9999) < prioritySkills.length).length;
      return { cat: { ...cat, items }, hits, origIdx };
    })
    .sort((a, b) => (b.hits !== a.hits ? b.hits - a.hits : a.origIdx - b.origIdx))
    .map((x) => x.cat);
}

function cleanBulletV2(text: string, allowedSkills: readonly string[], expRaw: string): string {
  const candidate = normalizeBulletText(text);
  return candidate && verifyBulletFactsV2(text, candidate, allowedSkills, expRaw).passed ? candidate : text;
}

function restitchExperienceV2(
  exp: CvExperienceV2,
  expIdx: number,
  compactTrim: boolean,
  jobTokens: readonly string[],
  loopSkillTokens: readonly string[],
  loopTitleTokens: readonly string[],
  verifiedPool: readonly string[],
  allSkills: readonly string[],
): TailoredExperienceOverlay {
  const rawHighlights = exp.highlights.length > 0
    ? exp.highlights
    : (exp.subProjects ?? []).flatMap((sp, si) => sp.bullets.map((text, bi) => ({ id: `${exp.id}_sp_${si}_${bi}`, text })));
  const expRaw = [exp.roleTitle, exp.company, exp.companySummary, ...rawHighlights.map((h) => h.text)].join(' ');
  const roleLow = exp.roleTitle.toLowerCase();
  const roleBonus = loopTitleTokens.reduce((n, t) => (hasWordMatch(roleLow, t) ? n + 0.6 : n), 0);
  const scored = rawHighlights.map((h, origIdx) => {
    const low = h.text.toLowerCase();
    const lScore = loopSkillTokens.reduce((n, t) => (hasWordMatch(low, t) ? n + 2 : n), 0);
    const jScore = jobTokens.reduce((n, t) => (hasWordMatch(low, t) ? n + 1.5 : n), 0);
    const tScore = loopTitleTokens.reduce((n, t) => (hasWordMatch(low, t) ? n + 0.5 : n), 0);
    return { h, origIdx, score: lScore + jScore + tScore + roleBonus + (/\d/.test(h.text) ? 0.25 : 0) };
  });
  scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.origIdx - b.origIdx));
  const cap = expIdx === 0 ? 5 : expIdx === 1 ? 4 : 2;
  const bullets: TailoredBulletOverlay[] = scored.map(({ h, score }, rankIdx) => {
    const low = h.text.toLowerCase();
    return {
      highlightId: h.id, experienceId: exp.id, experienceLabel: `${exp.roleTitle} · ${exp.company}`,
      highlightedOriginal: h.text, polishedText: cleanBulletV2(h.text, allSkills, expRaw),
      matchedKeywords: verifiedPool.filter((s) => hasWordMatch(low, s.toLowerCase())),
      relevanceScore: score, visible: !compactTrim || rankIdx < cap, groundedFactLabel: `Grounded in Base CV · ${exp.company}`,
    };
  });
  return {
    experienceId: exp.id, roleTitle: exp.roleTitle, company: exp.company, periodRaw: exp.periodRaw,
    location: exp.location, bulletOrder: bullets.map((b) => b.highlightId), bullets,
  };
}

export function restitchCvForJobV2(baseCvV2: CvProfileV2, job: PortalJob, options: RestitchV2Options = {}): TailoredCvOverlay {
  const allSkills = uniqueBaseSkills(baseCvV2.skillCategories.flatMap((c) => c.items));
  const { triple, jobVerified, loopVerified, reorderedSkills } = classifyVerifiedSkills(allSkills, options.loop, job);
  const focusSkills = uniqueBaseSkills([...triple, ...jobVerified, ...loopVerified]);
  const resolvedDensity = resolvePageDensityV2(baseCvV2, options.pageDensity);
  const totalBullets = baseCvV2.experiences.reduce((n, e) => n + (e.highlights.length || (e.subProjects?.reduce((m, s) => m + s.bullets.length, 0) ?? 0)), 0);
  const compactTrim = resolvedDensity === '1_page_compact' && totalBullets > 14;
  const jdWords = `${job.title} ${job.descriptionSummary}`.toLowerCase().match(/[a-z0-9+#.-]{3,}/g) ?? [];
  const jobTokens = Array.from(toLowerSet([...job.requiredSkills, ...jdWords.filter((w) => !JD_NOISE.has(w))]));
  const loopSkillTokens = Array.from(toLowerSet(options.loop?.highlightedSkills ?? []));
  const loopTitleTokens = options.loop
    ? Array.from(toLowerSet([...options.loop.name.split(/\s+/), ...options.loop.roleTitles.flatMap((t) => t.split(/\s+/))])).filter((t) => t.length >= 3 && !JD_NOISE.has(t))
    : [];
  const experiences = baseCvV2.experiences.map((exp, idx) =>
    restitchExperienceV2(exp, idx, compactTrim, jobTokens, loopSkillTokens, loopTitleTokens, focusSkills.length ? focusSkills : reorderedSkills, allSkills));
  const bulletPolishes: Record<string, BulletPolishEntry> = {};
  for (const exp of experiences) {
    for (const b of exp.bullets) bulletPolishes[b.highlightId] = { highlightId: b.highlightId, highlightedOriginal: b.highlightedOriginal, polishedText: b.polishedText };
  }
  const tailoredHeadline = buildV2Headline(baseCvV2, focusSkills.length > 0 ? focusSkills : reorderedSkills);
  const tailoredSummary = buildV2Summary(baseCvV2, focusSkills.length > 0 ? focusSkills : reorderedSkills);
  const topBullet = experiences.flatMap((e) => e.bullets).find((b) => b.visible);
  return {
    schemaVersion: '2.0', jobId: job.id, loopId: options.loop?.id ?? job.matchedLoopId,
    baseCvHash: options.baseCvHash ?? fingerprintText(JSON.stringify(baseCvV2)),
    requestedDensity: options.pageDensity ?? 'auto', resolvedDensity, tailoredHeadline, tailoredSummary,
    reorderedSkillCategories: reorderV2SkillCategories(baseCvV2.skillCategories, focusSkills), reorderedSkills,
    experiences, bulletPolishes,
    screeningQa: buildScreeningQa(tailoredHeadline, '', options.loop, job, focusSkills, topBullet?.groundedFactLabel, baseCvV2.identity.workAuthorization),
    atsCompatibilityScore: computeAtsScore(baseCvV2.experiences.length, job, triple.length, jobVerified.length),
  };
}

export function overlayToRestitchedPacket(overlay: TailoredCvOverlay): RestitchedCvPacket {
  const visible = overlay.experiences.flatMap((e) => e.bullets).filter((b) => b.visible);
  const sorted = [...visible].sort((a, b) => b.relevanceScore - a.relevanceScore);
  return {
    tailoredHeadline: overlay.tailoredHeadline,
    tailoredSummary: overlay.tailoredSummary,
    reorderedSkills: [...overlay.reorderedSkills],
    bulletDiffs: sorted.map((b) => ({
      id: b.highlightId, experienceLabel: b.experienceLabel, originalBullet: b.highlightedOriginal,
      restitchedBullet: b.polishedText, matchedKeywords: [...b.matchedKeywords], groundedFactLabel: b.groundedFactLabel,
    })),
    screeningQa: [...overlay.screeningQa],
    atsCompatibilityScore: overlay.atsCompatibilityScore,
  };
}
