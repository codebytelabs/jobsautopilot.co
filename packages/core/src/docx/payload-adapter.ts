import { buildCanonicalCvDocument, resolveVisualTheme, type CanonicalCvDocument } from '../tailoring/cv-document';
import type { BaseCvProfile } from '../types/autopilot';
import type { CvVisualTheme } from '../types/studio-v3';
import { DocxResumePayloadSchema, type DocxResumePayload, type DocxSection } from './theme-profiles';

function isCanonicalDocument(input: unknown): input is CanonicalCvDocument {
  return typeof input === 'object' && input !== null && 'archetype' in input && 'experiences' in input && 'countryPack' in input;
}

function isBaseCvLike(input: unknown): input is Partial<BaseCvProfile> & { readonly fullName: string } {
  return typeof input === 'object' && input !== null && 'fullName' in input && !('contact' in input) && !('sections' in input);
}

function coerceBaseCvProfile(raw: Partial<BaseCvProfile> & { readonly fullName: string }): BaseCvProfile {
  return {
    fullName: raw.fullName,
    headline: raw.headline ?? '',
    location: raw.location ?? '',
    ...(raw.email ? { email: raw.email } : {}),
    ...(raw.phone ? { phone: raw.phone } : {}),
    ...(raw.linkedinUrl ? { linkedinUrl: raw.linkedinUrl } : {}),
    ...(raw.githubUrl ? { githubUrl: raw.githubUrl } : {}),
    ...(raw.portfolioUrl ? { portfolioUrl: raw.portfolioUrl } : {}),
    summary: raw.summary ?? '',
    skills: raw.skills ?? [],
    education: raw.education ?? '',
    languages: raw.languages ?? [],
    experiences: (raw.experiences ?? []).map((e, i) => ({
      id: e.id || `exp-${i + 1}`, roleTitle: e.roleTitle, company: e.company,
      location: e.location ?? '', period: e.period ?? '', bullets: e.bullets ?? [],
    })),
    sourceFileName: raw.sourceFileName ?? 'resume.pdf',
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    ...(raw.v2 ? { v2: raw.v2 } : {}),
  };
}

export function normalizeDocxInput(input: unknown, themeOverride?: CvVisualTheme | string): DocxResumePayload {
  const raw = isCanonicalDocument(input)
    ? canonicalToPayload(input)
    : isBaseCvLike(input)
      ? canonicalToPayload(buildCanonicalCvDocument({ baseCv: coerceBaseCvProfile(input), ...(themeOverride ? { theme: themeOverride } : {}) }))
      : DocxResumePayloadSchema.parse(input);
  return themeOverride ? { ...raw, theme: resolveVisualTheme(themeOverride) } : raw;
}

function buildEducationSection(doc: CanonicalCvDocument): DocxSection | null {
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

function buildRichEntrySections(doc: CanonicalCvDocument): DocxSection[] {
  const sections: DocxSection[] = [];
  if (doc.certifications?.length) {
    sections.push({
      key: 'certifications', heading: 'Certifications', paragraphs: [],
      entries: doc.certifications.map((c) => ({
        title: c.name, ...(c.issuer ? { subtitle: c.issuer } : {}), ...(c.date ? { meta: c.date } : {}),
        ...(c.url ? { url: c.url } : {}), paragraphs: c.credentialId ? [`Credential ID: ${c.credentialId}`] : [], bullets: [],
      })),
    });
  }
  if (doc.projects?.length) {
    sections.push({
      key: 'projects', heading: 'Projects', paragraphs: [],
      entries: doc.projects.map((p) => ({
        title: p.name, ...(p.role ? { subtitle: p.role } : {}), ...(p.date ? { meta: p.date } : {}),
        ...(p.url ? { url: p.url } : {}), paragraphs: [], bullets: [...p.highlights],
      })),
    });
  }
  if (doc.awards?.length) {
    sections.push({
      key: 'awards', heading: 'Awards', paragraphs: [],
      entries: doc.awards.map((a) => ({
        title: a.title, ...(a.issuer ? { subtitle: a.issuer } : {}), ...(a.date ? { meta: a.date } : {}),
        paragraphs: a.summary ? [a.summary] : [], bullets: [],
      })),
    });
  }
  return sections;
}

function appendTrailingSections(doc: CanonicalCvDocument, sections: DocxSection[]): void {
  sections.push(...buildRichEntrySections(doc));
  if (doc.publications?.length) {
    sections.push({
      key: 'publications', heading: 'Publications', paragraphs: [],
      entries: doc.publications.map((p) => ({
        title: p.title,
        ...([p.authors, p.venue].filter(Boolean).length ? { subtitle: [p.authors, p.venue].filter(Boolean).join(' · ') } : {}),
        ...(p.date ? { meta: p.date } : {}), ...(p.url ? { url: p.url } : {}), paragraphs: [], bullets: [],
      })),
    });
  }
  if (doc.languages.length > 0) {
    sections.push({ key: 'languages', heading: 'Languages', paragraphs: [doc.languages.join(' · ')], entries: [] });
  }
  for (const custom of doc.customSections ?? []) {
    if (!custom.items.length) continue;
    sections.push({
      key: custom.id, heading: custom.title,
      paragraphs: custom.items.map((i) => (i.heading ? `**${i.heading}**: ${i.text}` : i.text)), entries: [],
    });
  }
}

function buildSkillsAndExpSections(doc: CanonicalCvDocument): DocxSection[] {
  const out: DocxSection[] = [];
  const skillGroups = doc.skillGroups.length > 0 ? doc.skillGroups : doc.skills.length > 0 ? [{ category: 'Skills', skills: doc.skills }] : [];
  if (skillGroups.length > 0) {
    out.push({
      key: 'skills', heading: doc.theme === 'harvard_finance' ? 'Skills' : 'Core Technical Skills',
      paragraphs: skillGroups.map((g) => `${g.category}: ${g.skills.join(', ')}`),
      skillGroups: skillGroups.map((g) => ({ category: g.category, skills: [...g.skills] })), entries: [],
    });
  }
  if (doc.experiences.length > 0) {
    out.push({
      key: 'experience', heading: doc.theme === 'harvard_finance' ? 'Work Experience' : 'Experience', paragraphs: [],
      entries: doc.experiences.map((exp) => ({
        title: exp.roleTitle, company: exp.company, ...(exp.location ? { location: exp.location } : {}),
        ...(exp.period ? { period: exp.period } : {}), subtitle: exp.location ? `${exp.company} · ${exp.location}` : exp.company,
        meta: exp.period, paragraphs: [], bullets: [...exp.bullets],
      })),
    });
  }
  return out;
}

export function canonicalToPayload(doc: CanonicalCvDocument): DocxResumePayload {
  const sections: DocxSection[] = [];
  const summaryParas = doc.summary ? [doc.summary] : [];
  if (summaryParas.length > 0) sections.push({ key: 'summary', heading: doc.summaryHeading, paragraphs: summaryParas, entries: [] });
  sections.push(...buildSkillsAndExpSections(doc));
  const edu = buildEducationSection(doc);
  if (edu) sections.push(edu);
  appendTrailingSections(doc, sections);
  if (doc.refereesText) sections.push({ key: 'referees', heading: 'Referees', paragraphs: [doc.refereesText], entries: [] });
  if (sections.length === 0) sections.push({ key: 'summary', heading: doc.summaryHeading, paragraphs: [doc.contact.headline || doc.contact.fullName], entries: [] });
  return DocxResumePayloadSchema.parse({
    country_pack: doc.countryPack, theme: doc.theme, paper_size: doc.paperSize,
    skills_position: doc.skillsPosition, rtl: doc.rtl,
    contact: { ...doc.contact, full_name: doc.contact.fullName }, sections,
  });
}
