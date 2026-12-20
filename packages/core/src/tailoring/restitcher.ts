import type { BaseCvExperience, BaseCvProfile, PortalJob, ProfileLoop, RestitchedBulletDiff, RestitchedCvPacket, ScreeningQaItem } from '../types/autopilot';
import type { CvExperienceV2, CvProfileV2, CvSkillCategory } from '../types/cv-canonical';
import type { AnswerVault } from '../types/studio-v3';
import type { PageDensity } from './cv-document';
import { countBaseCvStructuralIssues } from './ats-verifier';
import { verifyBulletFacts, verifyBulletFactsV2 } from './fact-verifier';
import {
  buildHeadline, buildSummary, classifyVerifiedSkills, computeAtsScore, ensureSentence,
  fingerprintText, hasWordMatch, JD_NOISE, normalizeBulletText, scoreBulletOverlap,
  toLowerSet, uniqueBaseSkills, verifyAccentAngle,
} from './restitcher-helpers';
import { buildScreeningAnswers } from './screening-answers';

export { verifyAccentAngle };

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
export interface RestitchOptions { readonly vault?: AnswerVault | undefined; readonly selectedCountryCode?: string | undefined }
export interface RestitchV2Options {
  readonly loop?: ProfileLoop | undefined; readonly pageDensity?: PageDensity | undefined; readonly baseCvHash?: string | undefined;
  readonly vault?: AnswerVault | undefined; readonly selectedCountryCode?: string | undefined;
}
interface RankedBullet { exp: BaseCvExperience; bullet: string; bulletIndex: number; score: number }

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

export function restitchCvForJob(baseCv: BaseCvProfile, loop: ProfileLoop, job: PortalJob, options: RestitchOptions = {}): RestitchedCvPacket {
  const { triple, jobVerified, loopVerified, reorderedSkills } = classifyVerifiedSkills(baseCv.skills, loop, job);
  const headlineSkills = triple.length > 0 ? triple : jobVerified.length > 0 ? jobVerified : loopVerified;
  const verifiedPool = uniqueBaseSkills([...triple, ...jobVerified, ...loopVerified]);
  const bulletDiffs = rankAndRestitchBullets(baseCv, loop, job, verifiedPool);
  const safeAngle = verifyAccentAngle(loop.accentAngle, baseCv) ? loop.accentAngle.trim() : '';
  return {
    tailoredHeadline: buildHeadline(baseCv, loop, headlineSkills), tailoredSummary: buildSummary(baseCv, loop, verifiedPool),
    reorderedSkills, bulletDiffs,
    screeningQa: buildScreeningAnswers({
      baseCv, loop, job, vault: options.vault, selectedCountryCode: options.selectedCountryCode,
      headline: baseCv.headline, accentAngle: safeAngle, verifiedFocus: headlineSkills, topFactLabel: bulletDiffs[0]?.groundedFactLabel,
    }),
    atsCompatibilityScore: computeAtsScore(
      baseCv.experiences.length, job, triple.length, jobVerified.length,
      countBaseCvStructuralIssues(baseCv, options.vault?.linkedinUrl),
    ),
  };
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
  exp: CvExperienceV2, expIdx: number, compactTrim: boolean, jobTokens: readonly string[],
  loopSkillTokens: readonly string[], loopTitleTokens: readonly string[], verifiedPool: readonly string[], allSkills: readonly string[],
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
  }).sort((a, b) => (b.score !== a.score ? b.score - a.score : a.origIdx - b.origIdx));
  const cap = expIdx === 0 ? 5 : expIdx === 1 ? 4 : 2;
  const bullets: TailoredBulletOverlay[] = scored.map(({ h, score }, rankIdx) => ({
    highlightId: h.id, experienceId: exp.id, experienceLabel: `${exp.roleTitle} · ${exp.company}`,
    highlightedOriginal: h.text, polishedText: cleanBulletV2(h.text, allSkills, expRaw),
    matchedKeywords: verifiedPool.filter((s) => hasWordMatch(h.text.toLowerCase(), s.toLowerCase())),
    relevanceScore: score, visible: !compactTrim || rankIdx < cap, groundedFactLabel: `Grounded in Base CV · ${exp.company}`,
  }));
  return { experienceId: exp.id, roleTitle: exp.roleTitle, company: exp.company, periodRaw: exp.periodRaw, location: exp.location, bulletOrder: bullets.map((b) => b.highlightId), bullets };
}

function countV2StructuralIssues(baseCvV2: CvProfileV2, linkedinUrl?: string): number {
  const loc = baseCvV2.identity.location;
  return countBaseCvStructuralIssues({
    fullName: baseCvV2.identity.fullName,
    location: loc.raw || loc.city || loc.country,
    experiences: baseCvV2.experiences.map((e) => ({
      period: e.periodRaw,
      bullets: e.highlights.length > 0 ? e.highlights.map((h) => h.text) : (e.subProjects ?? []).flatMap((sp) => sp.bullets),
    })),
  }, linkedinUrl);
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
    screeningQa: buildScreeningAnswers({
      baseCv: { headline: tailoredHeadline, skills: allSkills }, loop: options.loop, job,
      vault: options.vault, selectedCountryCode: options.selectedCountryCode,
      headline: tailoredHeadline, accentAngle: '', verifiedFocus: focusSkills, topFactLabel: topBullet?.groundedFactLabel,
    }),
    atsCompatibilityScore: computeAtsScore(baseCvV2.experiences.length, job, triple.length, jobVerified.length, countV2StructuralIssues(baseCvV2, options.vault?.linkedinUrl)),
  };
}

export function overlayToRestitchedPacket(overlay: TailoredCvOverlay): RestitchedCvPacket {
  const visible = overlay.experiences.flatMap((e) => e.bullets).filter((b) => b.visible);
  const sorted = [...visible].sort((a, b) => b.relevanceScore - a.relevanceScore);
  return {
    tailoredHeadline: overlay.tailoredHeadline, tailoredSummary: overlay.tailoredSummary, reorderedSkills: [...overlay.reorderedSkills],
    bulletDiffs: sorted.map((b) => ({
      id: b.highlightId, experienceLabel: b.experienceLabel, originalBullet: b.highlightedOriginal,
      restitchedBullet: b.polishedText, matchedKeywords: [...b.matchedKeywords], groundedFactLabel: b.groundedFactLabel,
    })),
    screeningQa: [...overlay.screeningQa], atsCompatibilityScore: overlay.atsCompatibilityScore,
  };
}
