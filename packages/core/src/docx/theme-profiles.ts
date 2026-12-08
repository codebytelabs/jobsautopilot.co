import { z } from 'zod';
import { buildCanonicalCvDocument, resolveVisualTheme, type CanonicalCvDocument } from '../tailoring/cv-document';
import type { BaseCvProfile } from '../types/autopilot';
import { CountryPackIdSchema } from '../types/common';
import { CvVisualThemeSchema, type CvVisualTheme } from '../types/studio-v3';

export interface DocxThemeProfile {
  readonly id: CvVisualTheme;
  readonly fontFamily: string;
  readonly marginTwips: number;
  readonly marginTopTwips: number;
  readonly marginBottomTwips: number;
  readonly marginLeftTwips: number;
  readonly marginRightTwips: number;
  readonly nameSizeHp: number;
  readonly uppercaseName: boolean;
  readonly nameColor: string;
  readonly nameCentered: boolean;
  readonly contactSizeHp: number;
  readonly contactMutedColor: string;
  readonly contactSeparator: string;
  readonly linkColor: string;
  readonly headerAccentRule: boolean;
  readonly sectionSizeHp: number;
  readonly sectionColor: string;
  readonly sectionCentered: boolean;
  readonly ruleColor: string;
  readonly ruleSizeEighthPt: number;
  readonly entrySizeHp: number;
  readonly subtitleSizeHp: number;
  readonly bodySizeHp: number;
  readonly bodyColor: string;
  readonly lineSpacingTwips: number;
  readonly bulletSpacingAfterTwips: number;
  readonly companyFirst: boolean;
  readonly uppercaseCompany: boolean;
  readonly roleItalic: boolean;
  readonly compactEntryHeader: boolean;
  readonly dateItalic: boolean;
}

const BASE_THEME: Omit<DocxThemeProfile, 'id'> = {
  fontFamily: 'Times New Roman',
  marginTwips: 792, marginTopTwips: 792, marginBottomTwips: 792, marginLeftTwips: 792, marginRightTwips: 792,
  nameSizeHp: 44, uppercaseName: false, nameColor: '111827', nameCentered: true,
  contactSizeHp: 19, contactMutedColor: '374151', contactSeparator: ' \u00b7 ', linkColor: '1D4ED8', headerAccentRule: false,
  sectionSizeHp: 21, sectionColor: '111827', sectionCentered: false, ruleColor: '111827', ruleSizeEighthPt: 6,
  entrySizeHp: 21, subtitleSizeHp: 19, bodySizeHp: 20, bodyColor: '111827', lineSpacingTwips: 276, bulletSpacingAfterTwips: 40,
  companyFirst: false, uppercaseCompany: false, roleItalic: true, compactEntryHeader: false, dateItalic: true,
};

export const DOCX_THEME_PROFILES: Record<CvVisualTheme, DocxThemeProfile> = {
  classic_engineering: { id: 'classic_engineering', ...BASE_THEME },
  engineering_ats: {
    ...BASE_THEME, id: 'engineering_ats', fontFamily: 'Georgia',
    nameSizeHp: 40, nameColor: '0F172A', contactSizeHp: 18, contactMutedColor: '334155', contactSeparator: ' | ',
    linkColor: '1E40AF', sectionColor: '0F172A', ruleColor: '1F2937', ruleSizeEighthPt: 4,
    entrySizeHp: 20, lineSpacingTwips: 264, compactEntryHeader: true, dateItalic: false,
  },
  harvard_finance: {
    ...BASE_THEME, id: 'harvard_finance', fontFamily: 'Garamond',
    marginTwips: 879, marginTopTwips: 765, marginBottomTwips: 805, marginLeftTwips: 879, marginRightTwips: 879,
    nameSizeHp: 32, uppercaseName: true, nameColor: '404040', contactMutedColor: '404040', contactSeparator: ' | ',
    linkColor: '404040', sectionSizeHp: 22, sectionColor: '404040', ruleColor: '404040',
    bodySizeHp: 21, bodyColor: '000000', companyFirst: true, uppercaseCompany: true, roleItalic: false, dateItalic: false,
  },
  modern_minimal: {
    ...BASE_THEME, id: 'modern_minimal', fontFamily: 'Times New Roman',
    marginTwips: 879, marginTopTwips: 765, marginBottomTwips: 805, marginLeftTwips: 879, marginRightTwips: 879,
    nameSizeHp: 28, nameColor: '000000', contactMutedColor: '000000', contactSeparator: ' | ', linkColor: '000000',
    sectionSizeHp: 22, sectionColor: '000000', ruleColor: '000000', ruleSizeEighthPt: 4,
    bodySizeHp: 21, bodyColor: '000000', lineSpacingTwips: 360, bulletSpacingAfterTwips: 80,
    companyFirst: true, roleItalic: true, dateItalic: false,
  },
  executive_international: {
    ...BASE_THEME, id: 'executive_international', fontFamily: 'Calibri',
    marginTwips: 936, marginTopTwips: 936, marginBottomTwips: 936, marginLeftTwips: 936, marginRightTwips: 936,
    nameColor: '1B365D', nameCentered: false, contactMutedColor: '334155', linkColor: '1B365D',
    sectionColor: '1B365D', ruleColor: '1B365D', ruleSizeEighthPt: 8, bodyColor: '0F172A', dateItalic: false,
  },
};

const optString = z.string().trim().optional().transform((v) => (v && v.length > 0 ? v : undefined));
const themeInputSchema = z.preprocess(
  (v) => (typeof v === 'string' && v.trim().length > 0 ? resolveVisualTheme(v) : v),
  CvVisualThemeSchema.optional(),
);

export const DocxContactSchema = z.object({
  full_name: z.string().min(1),
  email: optString,
  phone: optString,
  location: z.string().default(''),
  headline: optString,
  linkedinUrl: optString,
  githubUrl: optString,
  portfolioUrl: optString,
});
export type DocxContact = z.infer<typeof DocxContactSchema>;

export const DocxEntrySchema = z.object({
  title: z.string().min(1),
  subtitle: optString,
  meta: optString,
  company: optString,
  location: optString,
  period: optString,
  url: optString,
  paragraphs: z.array(z.string().min(1)).default([]),
  bullets: z.array(z.string().min(1)).default([]),
});
export type DocxEntry = z.infer<typeof DocxEntrySchema>;

export const DocxSkillGroupSchema = z.object({
  category: z.string().min(1),
  skills: z.array(z.string().min(1)).min(1),
});
export type DocxSkillGroup = z.infer<typeof DocxSkillGroupSchema>;

export const DocxSectionSchema = z.object({
  key: z.string().min(1),
  heading: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).default([]),
  entries: z.array(DocxEntrySchema).default([]),
  skillGroups: z.array(DocxSkillGroupSchema).optional(),
});
export type DocxSection = z.infer<typeof DocxSectionSchema>;

export const DocxResumePayloadSchema = z.object({
  country_pack: CountryPackIdSchema,
  theme: themeInputSchema,
  paper_size: z.enum(['letter', 'A4', 'a4']).optional(),
  skills_position: z.enum(['top', 'bottom']).optional(),
  rtl: z.boolean().optional(),
  refereesText: optString,
  contact: DocxContactSchema,
  sections: z.array(DocxSectionSchema).min(1),
});
export type DocxResumePayload = z.infer<typeof DocxResumePayloadSchema>;

export function resolveDocxThemeProfile(theme?: CvVisualTheme | string): DocxThemeProfile {
  return DOCX_THEME_PROFILES[resolveVisualTheme(theme)];
}

export function resolveDocxFont(
  profile: DocxThemeProfile,
  layout: { readonly rtl: boolean; readonly font_family: string },
): string {
  return layout.rtl ? layout.font_family : profile.fontFamily;
}

export function usableContentWidth(pageWidthTwips: number, profile: DocxThemeProfile): number {
  return pageWidthTwips - profile.marginLeftTwips - profile.marginRightTwips;
}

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
  const summaryParas = [...doc.complianceItems, ...(doc.summary ? [doc.summary] : [])];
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
