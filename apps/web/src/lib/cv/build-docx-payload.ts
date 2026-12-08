import type { DocxResumePayload, DocxSection } from '@ja/core/server/docx';
import { type CanonicalArchetypeId } from '@ja/core/country';
import {
  ARCHETYPE_COUNTRY_PACK,
  buildCanonicalCvDocument,
  type CanonicalCvDocument,
} from '@ja/core/tailoring';
import type { AppliedApplication, BaseCvProfile, CountryPackId } from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT, type AnswerVault, type CvVisualTheme } from '@ja/core/types';

export type TailoredDocxOptions = {
  readonly countryPack?: CountryPackId;
  readonly archetype?: CanonicalArchetypeId;
  readonly theme?: CvVisualTheme;
  readonly vault?: AnswerVault;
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

function resolveTailoredDocxOptions(countryPackOrOptions?: CountryPackId | TailoredDocxOptions): TailoredDocxOptions {
  return typeof countryPackOrOptions === 'string' ? { countryPack: countryPackOrOptions } : (countryPackOrOptions ?? {});
}

export function buildTailoredCvDocument(
  app: AppliedApplication,
  baseCv: BaseCvProfile,
  countryPackOrOptions?: CountryPackId | TailoredDocxOptions,
): CanonicalCvDocument {
  const opts = resolveTailoredDocxOptions(countryPackOrOptions);
  const archetype = opts.archetype ?? 'global_universal_a4';
  return buildCanonicalCvDocument({
    baseCv,
    packet: app.restitchedPacket,
    archetype,
    theme: opts.theme ?? 'classic_engineering',
    vault: opts.vault ?? DEFAULT_ANSWER_VAULT,
    countryPack: opts.countryPack ?? ARCHETYPE_COUNTRY_PACK[archetype] ?? inferPack(app.location),
  });
}

function buildDocxSectionsFromDocument(doc: CanonicalCvDocument): DocxSection[] {
  const sections: DocxSection[] = [];
  const summaryParas = [...doc.complianceItems, ...(doc.summary ? [doc.summary] : [])];
  if (summaryParas.length > 0) {
    sections.push({ key: 'summary', heading: doc.summaryHeading, paragraphs: summaryParas, entries: [] });
  }
  const skillsSection: DocxSection = {
    key: 'skills',
    heading: 'Core Technical Skills',
    paragraphs: doc.skillGroups.map((g) => `${g.category}: ${g.skills.join(', ')}`),
    entries: [],
  };
  const expSection: DocxSection = {
    key: 'experience',
    heading: 'Experience',
    paragraphs: [],
    entries: doc.experiences.map((exp) => ({
      title: exp.roleTitle,
      subtitle: exp.location ? `${exp.company} · ${exp.location}` : exp.company,
      meta: exp.period,
      paragraphs: [],
      bullets: [...exp.bullets],
    })),
  };
  if (doc.skillsPosition === 'top') sections.push(skillsSection, expSection);
  else sections.push(expSection, skillsSection);
  sections.push({ key: 'education', heading: 'Education', paragraphs: [doc.education], entries: [] });
  if (doc.refereesText) {
    sections.push({ key: 'referees', heading: 'Referees', paragraphs: [doc.refereesText], entries: [] });
  }
  return sections;
}

export function buildTailoredDocxPayload(
  app: AppliedApplication,
  baseCv: BaseCvProfile,
  countryPackOrOptions?: CountryPackId | TailoredDocxOptions,
): DocxResumePayload {
  const doc = buildTailoredCvDocument(app, baseCv, countryPackOrOptions);
  const locationParts = [
    doc.contact.location,
    doc.contact.linkedinUrl,
    doc.contact.githubUrl,
    doc.contact.portfolioUrl,
  ].filter(Boolean);
  return {
    country_pack: doc.countryPack,
    contact: {
      full_name: doc.contact.fullName,
      email: doc.contact.email ?? '',
      phone: doc.contact.phone ?? '',
      location: locationParts.join(' · '),
    },
    sections: buildDocxSectionsFromDocument(doc),
  };
}

export function buildSampleDocxPayload(archetype: CanonicalArchetypeId): DocxResumePayload {
  const vault = { ...DEFAULT_ANSWER_VAULT, workAuthorizationSummary: 'Authorized to work', noticePeriodLabel: '30 days' };
  const baseCv: BaseCvProfile = {
    fullName: 'Alex Rivera',
    headline: 'Staff Platform Engineer',
    location: 'Austin, TX',
    email: 'alex.rivera@example.com',
    phone: '+1 (415) 555-0194',
    linkedinUrl: 'linkedin.com/in/alexrivera',
    githubUrl: 'github.com/alexrivera',
    summary: 'Platform engineer shipping reliable distributed systems.',
    skills: ['Go', 'TypeScript', 'PostgreSQL', 'Kubernetes'],
    education: 'B.S. Computer Science, UT Austin',
    languages: ['English'],
    experiences: [{
      id: 'exp-1', roleTitle: 'Staff Engineer', company: 'CloudCore', period: '2022 — Present', location: 'Austin, TX',
      bullets: ['Scaled Go services to 42% more traffic with $140M annual GMV support.'],
    }],
    sourceFileName: 'sample.pdf',
    updatedAt: '2025-01-01T00:00:00.000Z',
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
