import type { DocxResumePayload, DocxSection } from '@ja/core/server/docx';
import {
  CV_ARCHETYPES,
  type CanonicalArchetypeId,
} from '@ja/core/country';
import type {
  AppliedApplication,
  BaseCvProfile,
  CountryPackId,
} from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT, type AnswerVault } from '@ja/core/types';

const ARCHETYPE_PACK: Record<CanonicalArchetypeId, CountryPackId> = {
  americas_letter: 'us',
  uk_commonwealth_a4: 'uk',
  eu_dach_a4: 'de_dach',
  eu_nordic_benelux_a4: 'nl_eu',
  mena_gcc_a4: 'gulf_mena',
  apac_metrics_a4: 'sg_apac',
  oceania_a4: 'au',
  global_universal_a4: 'us',
};

function inferPack(location: string): CountryPackId {
  const l = location.toLowerCase();
  if (l.includes('uk') || l.includes('london')) return 'uk';
  if (l.includes('berlin') || l.includes('germany') || l.includes('munich')) return 'de_dach';
  if (l.includes('amsterdam') || l.includes('netherlands') || l.includes('paris')) return 'nl_eu';
  if (l.includes('singapore')) return 'sg_apac';
  if (l.includes('sydney') || l.includes('melbourne') || l.includes('australia')) return 'au';
  if (l.includes('india') || l.includes('bengaluru')) return 'in';
  if (l.includes('dubai') || l.includes('uae')) return 'gulf_mena';
  return 'us';
}

function buildExperienceEntries(baseCv: BaseCvProfile, rewrites: Map<string, string>): DocxSection['entries'] {
  return baseCv.experiences.map((exp) => ({
    title: `${exp.roleTitle} — ${exp.company}`,
    subtitle: exp.location,
    meta: exp.period,
    paragraphs: [],
    bullets: exp.bullets.map((b) => rewrites.get(b) ?? b),
  }));
}

function buildVaultHeaderParagraphs(
  vault: AnswerVault,
  archetype: CanonicalArchetypeId,
): string[] {
  const policy = CV_ARCHETYPES[archetype];
  const rows: string[] = [];
  if (policy.complianceStripFields.includes('workRights') && vault.workAuthorizationSummary) {
    rows.push(`Work rights: ${vault.workAuthorizationSummary}`);
  }
  if (vault.noticePeriodLabel) rows.push(`Notice period: ${vault.noticePeriodLabel}`);
  if (policy.complianceStripFields.includes('cefrLanguages') && vault.cefrLanguagesSummary) {
    rows.push(`Languages: ${vault.cefrLanguagesSummary}`);
  }
  if (vault.compensationExpectation) rows.push(`Compensation: ${vault.compensationExpectation}`);
  const links = [vault.linkedinUrl, vault.githubUrl, vault.portfolioUrl].filter(Boolean);
  if (links.length) rows.push(links.join(' · '));
  if (vault.optionalNationality) rows.push(`Nationality: ${vault.optionalNationality}`);
  return rows;
}

export type TailoredDocxOptions = {
  readonly countryPack?: CountryPackId;
  readonly archetype?: CanonicalArchetypeId;
  readonly vault?: AnswerVault;
};

function resolveTailoredDocxOptions(countryPackOrOptions?: CountryPackId | TailoredDocxOptions): TailoredDocxOptions {
  return typeof countryPackOrOptions === 'string' ? { countryPack: countryPackOrOptions } : (countryPackOrOptions ?? {});
}

function buildTailoredDocxSections(
  app: AppliedApplication,
  baseCv: BaseCvProfile,
  archetype: CanonicalArchetypeId,
  vault: AnswerVault,
): DocxSection[] {
  const packet = app.restitchedPacket;
  const rewrites = new Map(packet.bulletDiffs.map((d) => [d.originalBullet, d.restitchedBullet]));
  const policy = CV_ARCHETYPES[archetype];
  const headerParas = buildVaultHeaderParagraphs(vault, archetype);
  return [
    {
      key: 'summary',
      heading: policy.summaryHeading,
      paragraphs: [packet.tailoredHeadline, ...headerParas, packet.tailoredSummary].filter(Boolean),
      entries: [],
    },
    {
      key: 'skills',
      heading: 'Core Technical Skills',
      paragraphs: [packet.reorderedSkills.join(' · ')],
      entries: [],
    },
    { key: 'experience', heading: 'Experience', paragraphs: [], entries: buildExperienceEntries(baseCv, rewrites) },
    { key: 'education', heading: 'Education', paragraphs: [baseCv.education], entries: [] },
  ];
}

export function buildTailoredDocxPayload(
  app: AppliedApplication,
  baseCv: BaseCvProfile,
  countryPackOrOptions?: CountryPackId | TailoredDocxOptions,
): DocxResumePayload {
  const opts = resolveTailoredDocxOptions(countryPackOrOptions);
  const archetype = opts.archetype ?? 'global_universal_a4';
  const vault = opts.vault ?? DEFAULT_ANSWER_VAULT;
  return {
    country_pack: opts.countryPack ?? ARCHETYPE_PACK[archetype] ?? inferPack(app.location),
    contact: {
      full_name: baseCv.fullName,
      email: 'candidate@jobsautopilot.co',
      phone: '+1 (000) 000-0000',
      location: baseCv.location,
    },
    sections: buildTailoredDocxSections(app, baseCv, archetype, vault),
  };
}

export function buildSampleDocxPayload(archetype: CanonicalArchetypeId): DocxResumePayload {
  const vault = { ...DEFAULT_ANSWER_VAULT, workAuthorizationSummary: 'Authorized to work', noticePeriodLabel: '30 days' };
  const baseCv: BaseCvProfile = {
    fullName: 'Alex Rivera', headline: 'Staff Platform Engineer', location: 'Austin, TX',
    summary: 'Platform engineer shipping reliable distributed systems.', skills: ['Go', 'Kubernetes'],
    education: 'B.S. Computer Science, UT Austin', languages: ['English'],
    experiences: [{
      id: 'exp-1', roleTitle: 'Staff Engineer', company: 'CloudCore', period: '2022 — Present', location: 'Austin, TX',
      bullets: ['Scaled Go services to 42% more traffic with $140M annual GMV support.'],
    }],
    sourceFileName: 'sample.pdf', updatedAt: '2025-01-01T00:00:00.000Z',
  };
  const packet = {
    tailoredHeadline: baseCv.headline, tailoredSummary: baseCv.summary, reorderedSkills: baseCv.skills,
    bulletDiffs: [], screeningQa: [], atsCompatibilityScore: 95,
  };
  const app: AppliedApplication = {
    id: 'app-sample', jobId: 'job-sample', loopId: 'loop-sample', loopName: 'Platform', company: 'CloudCore',
    roleTitle: 'Staff Engineer', location: 'Austin, TX', salaryLabel: '$200k', atsProvider: 'Greenhouse', matchScore: 90,
    stage: 'needs_1click', appliedVia: 'browser_companion', appliedAtLabel: 'Today', latestNote: 'Sample template',
    restitchedPacket: packet, interviewPrepPoints: ['Discuss platform scaling.'],
  };
  return buildTailoredDocxPayload(app, baseCv, { archetype, vault });
}