import type { BaseCvExperience, BaseCvProfile, PortalJob, ProfileLoop, RestitchedBulletDiff, RestitchedCvPacket, ScreeningQaItem } from '../types/autopilot';
import type { CvExperienceV2, CvProfileV2, CvSkillCategory } from '../types/cv-canonical';
import type { PageDensity } from './cv-document';
import { verifyBulletFacts, verifyBulletFactsV2 } from './fact-verifier';

export interface TailoredBulletOverlay {
  readonly highlightId: string;
  readonly experienceId: string;
  readonly experienceLabel: string;
  readonly highlightedOriginal: string;
  readonly polishedText: string;
  readonly matchedKeywords: readonly string[];
  readonly relevanceScore: number;
  readonly visible: boolean;
  readonly groundedFactLabel: string;
}

export interface TailoredExperienceOverlay {
  readonly experienceId: string;
  readonly roleTitle: string;
  readonly company: string;
  readonly periodRaw: string;
  readonly location: string;
  readonly bulletOrder: readonly string[];
  readonly bullets: readonly TailoredBulletOverlay[];
}

export interface BulletPolishEntry { readonly highlightId: string; readonly highlightedOriginal: string; readonly polishedText: string }

export interface TailoredCvOverlay {
  readonly schemaVersion: '2.0';
  readonly jobId: string;
  readonly loopId: string;
  readonly baseCvHash: string;
  readonly requestedDensity: PageDensity;
  readonly resolvedDensity: Exclude<PageDensity, 'auto'>;
  readonly tailoredHeadline: string;
  readonly tailoredSummary: string;
  readonly reorderedSkillCategories: readonly CvSkillCategory[];
  readonly reorderedSkills: readonly string[];
  readonly experiences: readonly TailoredExperienceOverlay[];
  readonly bulletPolishes: Readonly<Record<string, BulletPolishEntry>>;
  readonly screeningQa: readonly ScreeningQaItem[];
  readonly atsCompatibilityScore: number;
}

export interface RestitchV2Options { readonly loop?: ProfileLoop | undefined; readonly pageDensity?: PageDensity | undefined; readonly baseCvHash?: string | undefined }
interface RankedBullet { exp: BaseCvExperience; bullet: string; bulletIndex: number; score: number }

const JD_NOISE = new Set(['and', 'the', 'for', 'with', 'from', 'that', 'this', 'will', 'are', 'our', 'you', 'your', 'role', 'team', 'work', 'experience', 'years', 'senior', 'staff', 'lead']);

function toLowerSet(items: readonly string[]): Set<string> {
  return new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean));
}

function uniqueBaseSkills(skills: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of skills) {
    const trimmed = raw.trim();
    const key = trimmed.toLowerCase();
    if (key.length > 0 && !seen.has(key)) { seen.add(key); out.push(trimmed); }
  }
  return out;
}

function classifyVerifiedSkills(skillsInput: readonly string[], loop: ProfileLoop | undefined, job: PortalJob): { triple: string[]; jobVerified: string[]; loopVerified: string[]; reorderedSkills: string[] } {
  const baseSkills = uniqueBaseSkills(skillsInput);
  const loopSet = toLowerSet(loop?.highlightedSkills ?? []);
  const jobSet = toLowerSet(job.requiredSkills);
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
  const trimmed = text.trim().replace(/\s+/g, ' ');
  return !trimmed ? '' : /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function buildSummary(baseCv: BaseCvProfile, loop: ProfileLoop): string {
  const baseSummary = ensureSentence(baseCv.summary);
  const angle = loop.accentAngle.trim().replace(/[.!?]+$/, '').trim();
  if (!angle || baseSummary.toLowerCase().includes(angle.toLowerCase())) return baseSummary;
  const preserve = new Set(baseCv.skills);
  const firstToken = angle.split(/[\s,;/]+/)[0] ?? '';
  const phrased = firstToken && !preserve.has(firstToken) && /^[A-Z][a-z]/.test(angle)
    ? `${angle.charAt(0).toLowerCase()}${angle.slice(1)}`
    : angle;
  return `${baseSummary} Focused on ${phrased}.`;
}

function scoreBulletOverlap(bullet: string, roleTitle: string, loop: ProfileLoop, targetTokens: readonly string[]): number {
  const lower = bullet.toLowerCase();
  let score = targetTokens.reduce((acc, token) => (token && lower.includes(token) ? acc + 1 : acc), 0);
  const roleLower = roleTitle.toLowerCase();
  for (const lt of toLowerSet([...loop.name.split(/\s+/), ...loop.roleTitles.flatMap((t) => t.split(/\s+/))])) {
    if (lt.length >= 3 && roleLower.includes(lt)) score += 0.35;
  }
  return /\d/.test(bullet) ? score + 0.25 : score;
}

function normalizeBulletText(bullet: string): string {
  const cleaned = bullet.replace(/^[\s•\-*]+/, '').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  if (!cleaned) return '';
  const cap = /^[a-z]/.test(cleaned) ? `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1)}` : cleaned;
  return /[.!?]$/.test(cap) ? cap : `${cap}.`;
}

function rankAndRestitchBullets(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob, verifiedPool: readonly string[]): RestitchedBulletDiff[] {
  const targetTokens = Array.from(toLowerSet([...job.requiredSkills, ...loop.highlightedSkills]));
  const ranked: RankedBullet[] = baseCv.experiences.flatMap((exp) =>
    exp.bullets.map((bullet, bulletIndex) => ({ exp, bullet, bulletIndex, score: scoreBulletOverlap(bullet, exp.roleTitle, loop, targetTokens) })),
  );
  ranked.sort((a, b) => b.score - a.score);
  return ranked.slice(0, 3).map(({ exp, bullet, bulletIndex }) => {
    const candidate = normalizeBulletText(bullet);
    const restitchedBullet = candidate && verifyBulletFacts(candidate, [bullet]).passed ? candidate : bullet;
    const lower = bullet.toLowerCase();
    return {
      id: `${exp.id}-b${bulletIndex}`, experienceLabel: `${exp.roleTitle} · ${exp.company}`, originalBullet: bullet,
      restitchedBullet, matchedKeywords: verifiedPool.filter((s) => lower.includes(s.toLowerCase())), groundedFactLabel: `Grounded in Base CV · ${exp.company}`,
    };
  });
}

function buildScreeningQa(
  headline: string,
  accentAngle: string,
  loop: ProfileLoop | undefined,
  job: PortalJob,
  verifiedFocus: readonly string[],
  topFactLabel: string | undefined,
  workAuth = '',
): ScreeningQaItem[] {
  const skillsText = verifiedFocus.slice(0, 3).join(', ') || headline;
  const anchorText = topFactLabel ? ` (${topFactLabel})` : '';
  const focusClause = accentAngle ? ` focused on ${accentAngle}` : '';
  const currency = loop?.currency ?? 'USD';
  const salaryAnswer = loop && loop.minSalaryUsd > 0
    ? `Targeting ${currency} ${loop.minSalaryUsd.toLocaleString('en-US')}+ base aligned with the ${job.salaryLabel} range.`
    : `Open to competitive compensation aligned with the ${job.salaryLabel} range.`;
  const visaAnswer = loop
    ? loop.visaSponsorshipNeeded
      ? `Yes — requesting employer visa sponsorship for ${job.location}${job.visaFriendly ? ' (visa-friendly role)' : ''}.`
      : `No — authorized to work without employer sponsorship across ${loop.targetCountries.join(', ')}.`
    : workAuth.trim() || `Work authorization details available for ${job.location}.`;
  return [
    { id: 'qa-role-fit', question: `Why are you a strong fit for ${job.title} at ${job.company}?`, answer: `${headline}${focusClause} with verified ${skillsText} experience${anchorText}.`, needsHumanInput: false },
    { id: 'qa-salary', question: `What are your compensation expectations (${currency})?`, answer: salaryAnswer, needsHumanInput: false },
    { id: 'qa-visa', question: `Will you require visa sponsorship for ${job.location}?`, answer: visaAnswer, needsHumanInput: Boolean(loop?.visaSponsorshipNeeded && !job.visaFriendly) },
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
  return {
    tailoredHeadline: buildHeadline(baseCv, loop, headlineSkills),
    tailoredSummary: buildSummary(baseCv, loop),
    reorderedSkills,
    bulletDiffs,
    screeningQa: buildScreeningQa(baseCv.headline, loop.accentAngle, loop, job, headlineSkills, bulletDiffs[0]?.groundedFactLabel),
    atsCompatibilityScore: computeAtsScore(baseCv.experiences.length, job, triple.length, jobVerified.length),
  };
}

function fingerprintText(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
  }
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
  loopTokens: readonly string[],
  verifiedPool: readonly string[],
  allSkills: readonly string[],
): TailoredExperienceOverlay {
  const rawHighlights = exp.highlights.length > 0
    ? exp.highlights
    : (exp.subProjects ?? []).flatMap((sp, si) => sp.bullets.map((text, bi) => ({ id: `${exp.id}_sp_${si}_${bi}`, text })));
  const expRaw = [exp.roleTitle, exp.company, exp.companySummary, ...rawHighlights.map((h) => h.text)].join(' ');
  const scored = rawHighlights.map((h, origIdx) => {
    const low = h.text.toLowerCase();
    const jScore = jobTokens.reduce((n, t) => (low.includes(t) ? n + 2 : n), 0);
    const lScore = loopTokens.reduce((n, t) => (low.includes(t) ? n + 1 : n), 0);
    return { h, origIdx, score: jScore + lScore + (/\d/.test(h.text) ? 0.25 : 0) };
  });
  scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.origIdx - b.origIdx));
  const cap = expIdx === 0 ? 5 : expIdx === 1 ? 4 : 2;
  const bullets: TailoredBulletOverlay[] = scored.map(({ h, score }, rankIdx) => {
    const low = h.text.toLowerCase();
    return {
      highlightId: h.id, experienceId: exp.id, experienceLabel: `${exp.roleTitle} · ${exp.company}`,
      highlightedOriginal: h.text, polishedText: cleanBulletV2(h.text, allSkills, expRaw),
      matchedKeywords: verifiedPool.filter((s) => low.includes(s.toLowerCase())),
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
  const loopTokens = Array.from(toLowerSet(options.loop?.highlightedSkills ?? []));
  const experiences = baseCvV2.experiences.map((exp, idx) => restitchExperienceV2(exp, idx, compactTrim, jobTokens, loopTokens, focusSkills.length ? focusSkills : reorderedSkills, allSkills));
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
