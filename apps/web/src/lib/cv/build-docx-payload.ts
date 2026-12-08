import type { DocxResumePayload, DocxSection } from '@ja/core/server/docx';
import { type CanonicalArchetypeId } from '@ja/core/country';
import {
  ARCHETYPE_COUNTRY_PACK,
  buildCanonicalCvDocument,
  resolveVisualTheme,
  type CanonicalCvDocument,
  type PageDensity,
} from '@ja/core/tailoring';
import type { AppliedApplication, BaseCvProfile, CountryPackId } from '@ja/core/types';
import { DEFAULT_ANSWER_VAULT, type AnswerVault, type CvVisualTheme } from '@ja/core/types';

export type TailoredDocxOptions = {
  readonly countryPack?: CountryPackId;
  readonly archetype?: CanonicalArchetypeId;
  readonly theme?: CvVisualTheme | string;
  readonly pageDensity?: PageDensity;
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
    ...(opts.pageDensity ? { pageDensity: opts.pageDensity } : {}),
    vault: opts.vault ?? DEFAULT_ANSWER_VAULT,
    countryPack: opts.countryPack ?? ARCHETYPE_COUNTRY_PACK[archetype] ?? inferPack(app.location),
  });
}

function buildEducationDocxSection(doc: CanonicalCvDocument): DocxSection | null {
  if (!doc.educationEntries?.length) {
    return doc.education ? { key: 'education', heading: 'Education', paragraphs: [doc.education], entries: [] } : null;
  }
  return {
    key: 'education', heading: 'Education', paragraphs: [],
    entries: doc.educationEntries.map((edu) => {
      const deg = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in ');
      const dates = edu.period || [edu.startDate, edu.endDate].filter(Boolean).join(' – ');
      return {
        title: deg || edu.institution, company: edu.institution,
        ...(edu.location ? { location: edu.location, subtitle: `${edu.institution} · ${edu.location}` } : { subtitle: edu.institution }),
        ...(dates ? { period: dates, meta: dates } : {}),
        paragraphs: [],
        bullets: [...(edu.gpa ? [`GPA: ${edu.gpa}`] : []), ...(edu.highlights ?? [])],
      };
    }),
  };
}

function buildExtraDocxSections(doc: CanonicalCvDocument): DocxSection[] {
  const out: DocxSection[] = [];
  if (doc.certifications?.length) {
    out.push({
      key: 'certifications', heading: 'Certifications', paragraphs: [],
      entries: doc.certifications.map((c) => ({
        title: c.name, ...(c.issuer ? { subtitle: c.issuer } : {}), ...(c.date ? { meta: c.date } : {}),
        ...(c.url ? { url: c.url } : {}), paragraphs: c.credentialId ? [`Credential ID: ${c.credentialId}`] : [], bullets: [],
      })),
    });
  }
  if (doc.projects?.length) {
    out.push({
      key: 'projects', heading: 'Projects', paragraphs: [],
      entries: doc.projects.map((p) => ({
        title: p.name, ...(p.role ? { subtitle: p.role } : {}), ...(p.date ? { meta: p.date } : {}),
        ...(p.url ? { url: p.url } : {}), paragraphs: [], bullets: [...p.highlights],
      })),
    });
  }
  if (doc.awards?.length) {
    out.push({
      key: 'awards', heading: 'Awards', paragraphs: [],
      entries: doc.awards.map((a) => ({
        title: a.title, ...(a.issuer ? { subtitle: a.issuer } : {}), ...(a.date ? { meta: a.date } : {}),
        paragraphs: a.summary ? [a.summary] : [], bullets: [],
      })),
    });
  }
  return out;
}

function buildTrailingDocxSections(doc: CanonicalCvDocument): DocxSection[] {
  const out = buildExtraDocxSections(doc);
  if (doc.publications?.length) {
    out.push({
      key: 'publications', heading: 'Publications', paragraphs: [],
      entries: doc.publications.map((p) => ({
        title: p.title, ...([p.authors, p.venue].filter(Boolean).length ? { subtitle: [p.authors, p.venue].filter(Boolean).join(' · ') } : {}),
        ...(p.date ? { meta: p.date } : {}), ...(p.url ? { url: p.url } : {}), paragraphs: [], bullets: [],
      })),
    });
  }
  if (doc.languages.length > 0) {
    out.push({ key: 'languages', heading: 'Languages', paragraphs: [doc.languages.join(' · ')], entries: [] });
  }
  for (const custom of doc.customSections ?? []) {
    if (custom.items.length > 0) {
      out.push({
        key: custom.id, heading: custom.title,
        paragraphs: custom.items.map((i) => (i.heading ? `**${i.heading}**: ${i.text}` : i.text)), entries: [],
      });
    }
  }
  if (doc.refereesText) out.push({ key: 'referees', heading: 'Referees', paragraphs: [doc.refereesText], entries: [] });
  return out;
}

function canonicalToDocxPayload(doc: CanonicalCvDocument): DocxResumePayload {
  const sections: DocxSection[] = [];
  const summaryParas = [...doc.complianceItems, ...(doc.summary ? [doc.summary] : [])];
  if (summaryParas.length > 0) sections.push({ key: 'summary', heading: doc.summaryHeading, paragraphs: summaryParas, entries: [] });
  const groups = doc.skillGroups.length > 0 ? doc.skillGroups : doc.skills.length > 0 ? [{ category: 'Skills', skills: doc.skills }] : [];
  if (groups.length > 0) {
    sections.push({
      key: 'skills', heading: doc.theme === 'harvard_finance' ? 'Skills' : 'Core Technical Skills',
      paragraphs: groups.map((g) => `${g.category}: ${g.skills.join(', ')}`),
      skillGroups: groups.map((g) => ({ category: g.category, skills: [...g.skills] })), entries: [],
    });
  }
  sections.push({
    key: 'experience', heading: doc.theme === 'harvard_finance' ? 'Work Experience' : 'Experience', paragraphs: [],
    entries: doc.experiences.map((exp) => ({
      title: exp.roleTitle, company: exp.company, ...(exp.location ? { location: exp.location } : {}),
      ...(exp.period ? { period: exp.period } : {}), subtitle: exp.location ? `${exp.company} · ${exp.location}` : exp.company,
      meta: exp.period, paragraphs: [], bullets: [...exp.bullets],
    })),
  });
  const edu = buildEducationDocxSection(doc);
  if (edu) sections.push(edu);
  sections.push(...buildTrailingDocxSections(doc));
  return {
    country_pack: doc.countryPack, theme: resolveVisualTheme(doc.theme), paper_size: doc.paperSize,
    skills_position: doc.skillsPosition, rtl: doc.rtl,
    ...(doc.refereesText ? { refereesText: doc.refereesText } : {}),
    contact: { ...doc.contact, full_name: doc.contact.fullName },
    sections,
  };
}

export function buildTailoredDocxPayload(
  app: AppliedApplication,
  baseCv: BaseCvProfile,
  countryPackOrOptions?: CountryPackId | TailoredDocxOptions,
): DocxResumePayload {
  const doc = buildTailoredCvDocument(app, baseCv, countryPackOrOptions);
  return canonicalToDocxPayload(doc);
}

export function buildSampleDocxPayload(archetype: CanonicalArchetypeId): DocxResumePayload {
  const vault = { ...DEFAULT_ANSWER_VAULT, workAuthorizationSummary: 'Authorized to work', noticePeriodLabel: '30 days' };
  const baseCv: BaseCvProfile = {
    fullName: 'Alex Rivera', headline: 'Staff Platform Engineer', location: 'Austin, TX',
    email: 'alex.rivera@example.com', phone: '+1 (415) 555-0194',
    linkedinUrl: 'linkedin.com/in/alexrivera', githubUrl: 'github.com/alexrivera',
    summary: 'Platform engineer shipping reliable distributed systems.',
    skills: ['Go', 'TypeScript', 'PostgreSQL', 'Kubernetes'],
    education: 'B.S. Computer Science, UT Austin', languages: ['English'],
    experiences: [{
      id: 'exp-1', roleTitle: 'Staff Engineer', company: 'CloudCore', period: '2022 — Present', location: 'Austin, TX',
      bullets: ['Scaled Go services to 42% higher throughput with $140M annual GMV support.'],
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
