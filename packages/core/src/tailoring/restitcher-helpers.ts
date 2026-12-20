import type { BaseCvProfile, PortalJob, ProfileLoop } from '../types/autopilot';

export const JD_NOISE = new Set([
  'and', 'the', 'for', 'with', 'from', 'that', 'this', 'will', 'are', 'our',
  'you', 'your', 'role', 'team', 'work', 'experience', 'years', 'senior', 'staff', 'lead',
]);

const ACCENT_STOPWORDS = new Set([
  'and', 'for', 'with', 'of', 'the', 'in', 'to', 'on', 'at', 'by', 'as', 'or', 'a', 'an',
  'role', 'roles', 'systems', 'system', 'leveraging', 'focus', 'focused',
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

function hasExactToken(haystackLower: string, tokenLower: string): boolean {
  if (!tokenLower) return false;
  const escaped = tokenLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`).test(haystackLower);
}

/** Returns true only when every non-stopword technical/domain token and metric claim in accentAngle exists in baseCv. */
export function verifyAccentAngle(rawAngle: string, baseCv: BaseCvProfile): boolean {
  const angle = rawAngle.trim().replace(/[.!?]+$/, '').trim();
  if (!angle || /\bleveraging\b/i.test(angle) || /^(?:senior|staff|principal|lead|junior|associate|chief|head of|vp of)\s+/i.test(angle)) return false;
  const corpus = buildVerificationCorpus(baseCv);
  const lower = angle.toLowerCase();
  if (Array.from(lower.matchAll(/\bsub-(\d+(?:\.\d+)?)\s*ms\b/g)).some((sub) => !hasLatencyWithinBound(corpus, Number(sub[1])))) return false;
  const noSub = lower.replace(/\bsub-\d+(?:\.\d+)?\s*ms\b/g, ' ');
  if (Array.from(noSub.matchAll(/\b(zero-loss|zero-downtime|p\d\d|\d+(?:\.\d+)?%|\d+(?:\.\d+)?x|\d+(?:\.\d+)?\s*ms)\b/g)).some((c) => !hasExactToken(corpus, c[1]!))) return false;
  const tokens = (angle.match(/\.?[A-Za-z][A-Za-z0-9+#.-]*/g) ?? []).map((t) => t.replace(/[.,;:]+$/, '')).filter(Boolean);
  const meaningful = tokens.filter((tok) => !/^sub-\d/i.test(tok) && !ACCENT_STOPWORDS.has(tok.toLowerCase()));
  return meaningful.length > 0 && meaningful.every((tok) => hasExactToken(corpus, tok.toLowerCase()));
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
  const uniqueRequiredCount = toLowerSet(job.requiredSkills).size;
  if (uniqueRequiredCount === 0) {
    return Math.min(75, 58 + Math.min(17, Math.max(0, expCount) * 4));
  }
  const matched = Math.min(uniqueRequiredCount, Math.max(0, jobVerifiedCount));
  const coverage = matched / uniqueRequiredCount;
  const structurePoints = Math.min(28, 20 + Math.max(0, expCount) * 2);
  const raw = Math.round(structurePoints + coverage * 62 + Math.min(10, Math.max(0, tripleCount) * 3));
  if (coverage < 0.5) return Math.max(0, Math.min(68, raw));
  if (coverage < 1) return Math.max(0, Math.min(78, raw));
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
