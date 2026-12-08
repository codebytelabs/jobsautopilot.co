import { CV_ARCHETYPES, resolveCvArchetype, type CanonicalArchetypeId, type CvArchetypePolicy } from '../country/archetype-resolver';
import type { BaseCvProfile, RestitchedCvPacket } from '../types/autopilot';
import type { CountryPackId } from '../types/common';
import { DEFAULT_ANSWER_VAULT, type AnswerVault, type CvArchetypeId, type CvVisualTheme } from '../types/studio-v3';
import { categorizeSkills, type SkillCategoryGroup } from './skill-categorizer';

export interface CanonicalCvContact {
  readonly fullName: string;
  readonly headline: string;
  readonly location: string;
  readonly email?: string;
  readonly phone?: string;
  readonly linkedinUrl?: string;
  readonly githubUrl?: string;
  readonly portfolioUrl?: string;
}

export interface CanonicalCvExperience {
  readonly id: string;
  readonly roleTitle: string;
  readonly company: string;
  readonly location: string;
  readonly period: string;
  readonly bullets: readonly string[];
}

export interface CanonicalCvDocument {
  readonly archetype: CanonicalArchetypeId;
  readonly policy: CvArchetypePolicy;
  readonly theme: CvVisualTheme;
  readonly paperSize: 'letter' | 'A4';
  readonly countryPack: CountryPackId;
  readonly rtl: boolean;
  readonly contact: CanonicalCvContact;
  readonly complianceItems: readonly string[];
  readonly showPhotoSlot: boolean;
  readonly summaryHeading: string;
  readonly summary?: string;
  readonly skillsPosition: 'top' | 'bottom';
  readonly skills: readonly string[];
  readonly skillGroups: readonly SkillCategoryGroup[];
  readonly experiences: readonly CanonicalCvExperience[];
  readonly education: string;
  readonly languages: readonly string[];
  readonly refereesText?: string;
}

export interface BuildCanonicalCvInput {
  readonly baseCv: BaseCvProfile;
  readonly packet?: RestitchedCvPacket;
  readonly archetype?: CvArchetypeId;
  readonly theme?: CvVisualTheme;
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
const COMPLIANCE_FORMATTERS: Record<string, (vault: AnswerVault) => string | undefined> = {
  workRights: (v) => optTrim(v.workAuthorizationSummary) && `Work rights: ${v.workAuthorizationSummary.trim()}`,
  noticePeriod: (v) => optTrim(v.noticePeriodLabel) && `Notice period: ${v.noticePeriodLabel.trim()}`,
  cefrLanguages: (v) => optTrim(v.cefrLanguagesSummary) && `Languages: ${v.cefrLanguagesSummary.trim()}`,
  nationalityOptional: (v) => optTrim(v.optionalNationality) && `Nationality: ${v.optionalNationality.trim()}`,
  visaStatus: (v) => (v.requireSponsorshipDefault ? 'Visa: Sponsorship required' : undefined),
};

function buildComplianceItems(policy: CvArchetypePolicy, vault: AnswerVault): string[] {
  return policy.complianceStripFields
    .map((field) => COMPLIANCE_FORMATTERS[field]?.(vault))
    .filter((item): item is string => Boolean(item));
}

function buildContact(baseCv: BaseCvProfile, headline: string, vault: AnswerVault): CanonicalCvContact {
  const email = optTrim(baseCv.email);
  const phone = optTrim(baseCv.phone);
  const linkedinUrl = optTrim(baseCv.linkedinUrl) ?? optTrim(vault.linkedinUrl);
  const githubUrl = optTrim(baseCv.githubUrl) ?? optTrim(vault.githubUrl);
  const portfolioUrl = optTrim(baseCv.portfolioUrl) ?? optTrim(vault.portfolioUrl);
  return {
    fullName: baseCv.fullName.trim(),
    headline: headline.trim(),
    location: baseCv.location.trim(),
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(linkedinUrl ? { linkedinUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(portfolioUrl ? { portfolioUrl } : {}),
  };
}

function resolvePolicy(baseCv: BaseCvProfile, archetype?: CvArchetypeId): CvArchetypePolicy {
  if (!archetype) return CV_ARCHETYPES.global_universal_a4;
  return archetype === 'auto' ? resolveCvArchetype(baseCv.location) : CV_ARCHETYPES[archetype];
}

/** Builds the single canonical CV document IR honoring all regional archetype policies. */
export function buildCanonicalCvDocument(input: BuildCanonicalCvInput): CanonicalCvDocument {
  const policy = resolvePolicy(input.baseCv, input.archetype);
  const vault = input.vault ?? DEFAULT_ANSWER_VAULT;
  const rewrites = new Map((input.packet?.bulletDiffs ?? []).map((d) => [d.originalBullet, d.restitchedBullet]));
  const skills = input.packet?.reorderedSkills.length ? input.packet.reorderedSkills : input.baseCv.skills;
  const headline = optTrim(input.packet?.tailoredHeadline) ?? input.baseCv.headline;
  const summary = policy.showSummary ? optTrim(input.packet?.tailoredSummary) ?? optTrim(input.baseCv.summary) : undefined;
  return {
    archetype: policy.id, policy, theme: input.theme ?? 'classic_engineering', paperSize: policy.paperSize,
    countryPack: input.countryPack ?? ARCHETYPE_COUNTRY_PACK[policy.id], rtl: policy.id === 'mena_gcc_a4',
    contact: buildContact(input.baseCv, headline, vault), complianceItems: buildComplianceItems(policy, vault),
    showPhotoSlot: policy.allowPhoto && vault.showPhotoPlaceholder, summaryHeading: policy.summaryHeading,
    ...(summary ? { summary } : {}), skillsPosition: policy.skillsPosition,
    skills: [...skills], skillGroups: categorizeSkills(skills),
    experiences: input.baseCv.experiences.map((e) => ({
      id: e.id, roleTitle: e.roleTitle.trim(), company: e.company.trim(),
      location: e.location.trim(), period: e.period.trim(), bullets: e.bullets.map((b) => rewrites.get(b) ?? b),
    })),
    education: input.baseCv.education.trim(), languages: [...input.baseCv.languages],
    ...(policy.showReferees ? { refereesText: 'Available upon request.' } : {}),
  };
}
