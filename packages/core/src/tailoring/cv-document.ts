import { CV_ARCHETYPES, resolveCvArchetype, type CanonicalArchetypeId, type CvArchetypePolicy } from '../country/archetype-resolver';
import type { BaseCvProfile, RestitchedCvPacket } from '../types/autopilot';
import type { CountryPackId } from '../types/common';
import type { CvProfileV2 } from '../types/cv-canonical';
import { CvVisualThemeSchema, DEFAULT_ANSWER_VAULT, type AnswerVault, type CvArchetypeId, type CvVisualTheme } from '../types/studio-v3';
import { categorizeSkills, type SkillCategoryGroup } from './skill-categorizer';

export type PageDensity = 'auto' | '1_page_compact' | '2_page_balanced' | 'full_unabridged';

const VISUAL_THEME_ALIASES: Record<string, CvVisualTheme> = {
  harvard_classic: 'harvard_finance',
  minimalist_clean: 'modern_minimal',
  sb2nov: 'classic_engineering',
  engineeringresumes: 'engineering_ats',
  classic: 'executive_international',
  ats_single: 'harvard_finance',
};

/** Resolves canonical CvVisualTheme IDs and V8 template aliases (e.g. harvard_classic, minimalist_clean). */
export function resolveVisualTheme(input?: string): CvVisualTheme {
  const clean = input?.trim().toLowerCase();
  if (!clean) return 'classic_engineering';
  const alias = VISUAL_THEME_ALIASES[clean];
  if (alias) return alias;
  const parsed = CvVisualThemeSchema.safeParse(clean);
  return parsed.success ? parsed.data : 'classic_engineering';
}

export interface CanonicalCvContact {
  readonly fullName: string; readonly headline: string; readonly location: string;
  readonly email?: string; readonly phone?: string; readonly linkedinUrl?: string; readonly githubUrl?: string; readonly portfolioUrl?: string;
}
export interface CanonicalCvExperience {
  readonly id: string; readonly roleTitle: string; readonly company: string; readonly location: string;
  readonly period: string; readonly startDate?: string; readonly endDate?: string; readonly bullets: readonly string[];
}
export interface CanonicalCvEducation {
  readonly id: string; readonly institution: string; readonly degree: string; readonly fieldOfStudy?: string | undefined;
  readonly location?: string | undefined; readonly startDate?: string | undefined; readonly endDate?: string | undefined;
  readonly period?: string | undefined; readonly gpa?: string | undefined; readonly highlights?: readonly string[] | undefined;
}
export interface CanonicalCvCertification {
  readonly id: string; readonly name: string; readonly issuer?: string | undefined; readonly date?: string | undefined;
  readonly credentialId?: string | undefined; readonly url?: string | undefined;
}
export interface CanonicalCvProject {
  readonly id: string; readonly name: string; readonly role?: string | undefined; readonly date?: string | undefined;
  readonly url?: string | undefined; readonly highlights: readonly string[];
}
export interface CanonicalCvAward {
  readonly id: string; readonly title: string; readonly issuer?: string | undefined; readonly date?: string | undefined; readonly summary?: string | undefined;
}
export interface CanonicalCvPublication {
  readonly id: string; readonly title: string; readonly venue?: string | undefined; readonly date?: string | undefined;
  readonly authors?: string | undefined; readonly url?: string | undefined;
}
export interface CanonicalCvCustomSectionItem {
  readonly id: string; readonly heading?: string | undefined; readonly subheading?: string | undefined; readonly date?: string | undefined; readonly text: string;
}
export interface CanonicalCvCustomSection { readonly id: string; readonly title: string; readonly items: readonly CanonicalCvCustomSectionItem[] }

export interface CanonicalCvDocument {
  readonly archetype: CanonicalArchetypeId;
  readonly policy: CvArchetypePolicy;
  readonly theme: CvVisualTheme;
  readonly paperSize: 'letter' | 'A4';
  readonly pageDensity?: PageDensity | undefined;
  readonly countryPack: CountryPackId;
  readonly rtl: boolean;
  readonly contact: CanonicalCvContact;
  readonly complianceItems: readonly string[];
  readonly showPhotoSlot: boolean;
  readonly summaryHeading: string;
  readonly summary?: string | undefined;
  readonly skillsPosition: 'top' | 'bottom';
  readonly skills: readonly string[];
  readonly skillGroups: readonly SkillCategoryGroup[];
  readonly experiences: readonly CanonicalCvExperience[];
  readonly education: string;
  readonly educationEntries?: readonly CanonicalCvEducation[] | undefined;
  readonly certifications?: readonly CanonicalCvCertification[] | undefined;
  readonly projects?: readonly CanonicalCvProject[] | undefined;
  readonly awards?: readonly CanonicalCvAward[] | undefined;
  readonly publications?: readonly CanonicalCvPublication[] | undefined;
  readonly customSections?: readonly CanonicalCvCustomSection[] | undefined;
  readonly languages: readonly string[];
  readonly refereesText?: string | undefined;
}

export interface BuildCanonicalCvInput {
  readonly baseCv: BaseCvProfile;
  readonly packet?: RestitchedCvPacket;
  readonly archetype?: CvArchetypeId;
  readonly theme?: CvVisualTheme | string;
  readonly pageDensity?: PageDensity;
  readonly vault?: AnswerVault;
  readonly countryPack?: CountryPackId;
}

export const ARCHETYPE_COUNTRY_PACK: Record<CanonicalArchetypeId, CountryPackId> = {
  americas_letter: 'us',
  uk_commonwealth_a4: 'uk',
  eu_dach_a4: 'de_dach',
  eu_nordic_benelux_a4: 'nl_eu',
  mena_gcc_a4: 'gulf_mena',
  apac_metrics_a4: 'sg_apac',
  oceania_a4: 'au',
  global_universal_a4: 'au',
};

function optTrim(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

const escRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const normalizeContactKey = (token: string): string => token.trim().replace(/^mailto:/i, '').replace(/\/+$/, '').toLowerCase();

export function dedupeContactParts(parts: readonly (string | undefined)[]): string[] {
  const seen = new Set<string>();
  return parts.flatMap((p) => (p ? p.split(/\s*[|·•]\s*/) : [])).map((s) => s.trim()).filter((clean) => {
    const key = normalizeContactKey(clean);
    if (!clean || !key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function stripEmbeddedToken(text: string, token?: string | undefined): string {
  const cleanToken = token?.trim();
  if (!cleanToken) return text.trim();
  return text.replace(new RegExp(`(?:mailto:)?${escRe(cleanToken)}`, 'gi'), '')
    .replace(/\s*,\s*,+\s*/g, ', ').replace(/^[\s,|·•]+|[\s,|·•]+$/g, '').trim();
}

function pickUniqueUrl(raw: string | undefined, seen: Set<string>): string | undefined {
  for (const seg of raw?.split(/\s*[|·•]\s*/) ?? []) {
    const clean = seg.trim();
    const key = normalizeContactKey(clean);
    if (clean && key && !seen.has(key)) { seen.add(key); return clean; }
  }
  return undefined;
}

export function cleanLocationField(raw: string, tokensToStrip: ReadonlyArray<string | undefined>): string {
  const segments = raw.split(/\s*[|·•]\s*/).map((seg) => tokensToStrip.reduce<string>((cur, tok) => stripEmbeddedToken(cur, tok), seg.trim()));
  return dedupeContactParts(segments).join(' | ');
}

const COMPLIANCE_FORMATTERS: Record<string, (vault: AnswerVault) => string | undefined> = {
  workRights: (v) => optTrim(v.workAuthorizationSummary) && `Work rights: ${v.workAuthorizationSummary.trim()}`,
  noticePeriod: (v) => optTrim(v.noticePeriodLabel) && `Notice period: ${v.noticePeriodLabel.trim()}`,
  cefrLanguages: (v) => optTrim(v.cefrLanguagesSummary) && `Languages: ${v.cefrLanguagesSummary.trim()}`,
  nationalityOptional: (v) => optTrim(v.optionalNationality) && `Nationality: ${v.optionalNationality.trim()}`,
  visaStatus: (v) => (v.requireSponsorshipDefault ? 'Visa: Sponsorship required' : undefined),
};

function buildComplianceItems(policy: CvArchetypePolicy, vault: AnswerVault): string[] {
  return policy.complianceStripFields.map((field) => COMPLIANCE_FORMATTERS[field]?.(vault)).filter((item): item is string => Boolean(item));
}

function buildContact(baseCv: BaseCvProfile, headline: string, vault: AnswerVault): CanonicalCvContact {
  const email = optTrim(baseCv.email)?.replace(/^mailto:/i, '');
  const phone = optTrim(baseCv.phone);
  const seen = new Set<string>([email, phone].filter((v): v is string => Boolean(v)).map(normalizeContactKey));
  const linkedinUrl = pickUniqueUrl(optTrim(baseCv.linkedinUrl) ?? optTrim(vault.linkedinUrl), seen);
  const githubUrl = pickUniqueUrl(optTrim(baseCv.githubUrl) ?? optTrim(vault.githubUrl), seen);
  const portfolioUrl = pickUniqueUrl(optTrim(baseCv.portfolioUrl) ?? optTrim(vault.portfolioUrl), seen);
  const location = cleanLocationField(baseCv.location, [email, phone, linkedinUrl, githubUrl, portfolioUrl]);
  return {
    fullName: baseCv.fullName.trim(), headline: headline.trim(), location,
    ...(email ? { email } : {}), ...(phone ? { phone } : {}),
    ...(linkedinUrl ? { linkedinUrl } : {}), ...(githubUrl ? { githubUrl } : {}), ...(portfolioUrl ? { portfolioUrl } : {}),
  };
}

function resolvePolicy(baseCv: BaseCvProfile, archetype?: CvArchetypeId): CvArchetypePolicy {
  if (!archetype) return CV_ARCHETYPES.global_universal_a4;
  return archetype === 'auto' ? resolveCvArchetype(baseCv.location) : CV_ARCHETYPES[archetype];
}

function buildEduDateCandidates(startDate: string, endDate: string): string[] {
  const [s, e] = [startDate.trim(), endDate.trim()];
  if (!s && !e) return [];
  if (!s || !e) return [escRe(s || e)];
  const out = [`${escRe(s)}\\s*(?:[-–—]|to)\\s*${escRe(e)}`];
  const [sy, ey] = [s.match(/\b(19|20)\d{2}\b/)?.[0], e.match(/\b(19|20)\d{2}\b/)?.[0]];
  if (sy && ey && (sy !== s || ey !== e)) out.push(`${sy}\\s*(?:[-–—]|to)\\s*${ey}`);
  return out;
}

function stripEmbeddedEduDates(value: string, startDate: string, endDate: string): string {
  const clean = value.trim();
  const candidates = buildEduDateCandidates(startDate, endDate);
  if (!clean || candidates.length === 0) return clean;
  const dateGroup = `(?:${candidates.join('|')})`;
  const segRe = new RegExp(`^\\(?${dateGroup}\\)?$`, 'i');
  const pipeClean = clean.split(/\s*\|\s*/).filter((seg) => !segRe.test(seg.trim())).join(' | ');
  return pipeClean.replace(new RegExp(`(?:\\s*[|·•,;—–-]\\s*|\\s+)\\(?${dateGroup}\\)?\\s*$`, 'i'), '').trim();
}

function mapV2Education(v2?: CvProfileV2): CanonicalCvEducation[] | undefined {
  if (!v2 || v2.education.length === 0) return undefined;
  return v2.education.map((edu) => {
    const period = [edu.startDate.trim(), edu.endDate.trim()].filter(Boolean).join(' – ');
    return {
      id: edu.id,
      institution: stripEmbeddedEduDates(edu.institution, edu.startDate, edu.endDate),
      degree: stripEmbeddedEduDates(edu.degree, edu.startDate, edu.endDate),
      ...(optTrim(edu.fieldOfStudy) ? { fieldOfStudy: edu.fieldOfStudy.trim() } : {}),
      ...(optTrim(edu.location) ? { location: edu.location.trim() } : {}),
      ...(optTrim(edu.startDate) ? { startDate: edu.startDate.trim() } : {}),
      ...(optTrim(edu.endDate) ? { endDate: edu.endDate.trim() } : {}),
      ...(period ? { period } : {}),
      ...(optTrim(edu.gpa) ? { gpa: edu.gpa?.trim() } : {}),
      ...(edu.highlights.length > 0 ? { highlights: edu.highlights.map((h) => h.trim()).filter(Boolean) } : {}),
    };
  });
}

function mapV2OptionalSections(v2?: CvProfileV2): Pick<
  CanonicalCvDocument,
  'educationEntries' | 'certifications' | 'projects' | 'awards' | 'publications' | 'customSections'
> {
  if (!v2) return {};
  const educationEntries = mapV2Education(v2);
  return {
    ...(educationEntries ? { educationEntries } : {}),
    ...(v2.certifications.length > 0 ? { certifications: v2.certifications.map((c) => ({ ...c })) } : {}),
    ...(v2.projects.length > 0 ? { projects: v2.projects.map((p) => ({ ...p, highlights: [...p.highlights] })) } : {}),
    ...(v2.awards.length > 0 ? { awards: v2.awards.map((a) => ({ ...a })) } : {}),
    ...(v2.publications.length > 0 ? { publications: v2.publications.map((p) => ({ ...p })) } : {}),
    ...(v2.customSections.length > 0
      ? { customSections: v2.customSections.map((s) => ({ id: s.id, title: s.title, items: s.items.map((i) => ({ ...i })) })) }
      : {}),
  };
}

function resolveSkillGroups(baseCv: BaseCvProfile, skills: readonly string[], hasReordered: boolean): SkillCategoryGroup[] {
  if (!hasReordered && baseCv.v2 && baseCv.v2.skillCategories.length > 0) {
    return baseCv.v2.skillCategories
      .map((c) => ({ category: c.category.trim(), skills: c.items.map((s) => s.trim()).filter(Boolean) }))
      .filter((g) => g.skills.length > 0);
  }
  return categorizeSkills(skills);
}

function orderBulletsForExperience(
  expId: string,
  bullets: readonly string[],
  rankMap: ReadonlyMap<string, number>,
  rewrites: ReadonlyMap<string, string>,
): string[] {
  if (rankMap.size === 0 || bullets.length <= 1) return bullets.map((b) => rewrites.get(b) ?? b);
  return bullets
    .map((text, idx) => ({
      text, idx,
      rank: rankMap.get(`${expId}-b${idx}`) ?? rankMap.get(text) ?? Number.MAX_SAFE_INTEGER,
    }))
    .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx))
    .map(({ text }) => rewrites.get(text) ?? text);
}

/** Builds the single canonical CV document IR honoring all regional archetype policies. */
export function buildCanonicalCvDocument(input: BuildCanonicalCvInput): CanonicalCvDocument {
  const policy = resolvePolicy(input.baseCv, input.archetype);
  const vault = input.vault ?? DEFAULT_ANSWER_VAULT;
  const diffs = input.packet?.bulletDiffs ?? [];
  const rewrites = new Map(diffs.map((d) => [d.originalBullet, d.restitchedBullet]));
  const rankMap = new Map<string, number>();
  diffs.forEach((d, idx) => { rankMap.set(d.id, idx); if (!rankMap.has(d.originalBullet)) rankMap.set(d.originalBullet, idx); });
  const hasReordered = Boolean(input.packet?.reorderedSkills.length);
  const skills = hasReordered ? input.packet!.reorderedSkills : input.baseCv.skills;
  const headline = optTrim(input.packet?.tailoredHeadline) ?? input.baseCv.headline;
  const summary = policy.showSummary ? optTrim(input.packet?.tailoredSummary) ?? optTrim(input.baseCv.summary) : undefined;
  const v2ExpById = new Map((input.baseCv.v2?.experiences ?? []).map((e) => [e.id, e]));
  return {
    archetype: policy.id, policy, theme: resolveVisualTheme(input.theme), paperSize: policy.paperSize,
    ...(input.pageDensity ? { pageDensity: input.pageDensity } : {}),
    countryPack: input.countryPack ?? ARCHETYPE_COUNTRY_PACK[policy.id], rtl: policy.id === 'mena_gcc_a4',
    contact: buildContact(input.baseCv, headline, vault), complianceItems: buildComplianceItems(policy, vault),
    showPhotoSlot: policy.allowPhoto && vault.showPhotoPlaceholder, summaryHeading: policy.summaryHeading,
    ...(summary ? { summary } : {}), skillsPosition: policy.skillsPosition,
    skills: [...skills], skillGroups: resolveSkillGroups(input.baseCv, skills, hasReordered),
    experiences: input.baseCv.experiences.map((e, idx) => {
      const v2Exp = v2ExpById.get(e.id) ?? input.baseCv.v2?.experiences[idx];
      return {
        id: e.id, roleTitle: e.roleTitle.trim(), company: e.company.trim(),
        location: e.location.trim(), period: e.period.trim(),
        ...(optTrim(v2Exp?.startDate) ? { startDate: v2Exp!.startDate.trim() } : {}),
        ...(optTrim(v2Exp?.endDate) ? { endDate: v2Exp!.endDate.trim() } : {}),
        bullets: orderBulletsForExperience(e.id, e.bullets, rankMap, rewrites),
      };
    }),
    education: input.baseCv.education.trim(), languages: [...input.baseCv.languages],
    ...mapV2OptionalSections(input.baseCv.v2),
    ...(policy.showReferees ? { refereesText: 'Available upon request.' } : {}),
  };
}
