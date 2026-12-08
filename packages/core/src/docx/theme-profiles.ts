import { z } from 'zod';
import type { CanonicalCvDocument } from '../tailoring/cv-document';
import { CountryPackIdSchema } from '../types/common';
import { CvVisualThemeSchema, type CvVisualTheme } from '../types/studio-v3';

export interface DocxThemeProfile {
  readonly id: CvVisualTheme;
  readonly fontFamily: string;
  readonly marginTwips: number;
  readonly nameSizeHp: number;
  readonly nameColor: string;
  readonly nameCentered: boolean;
  readonly contactSizeHp: number;
  readonly contactMutedColor: string;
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
  readonly companyFirst: boolean;
  readonly compactEntryHeader: boolean;
  readonly dateItalic: boolean;
}

const BASE_THEME: Omit<DocxThemeProfile, 'id'> = {
  fontFamily: 'Times New Roman',
  marginTwips: 792,
  nameSizeHp: 44,
  nameColor: '111827',
  nameCentered: true,
  contactSizeHp: 19,
  contactMutedColor: '374151',
  linkColor: '1D4ED8',
  headerAccentRule: false,
  sectionSizeHp: 21,
  sectionColor: '111827',
  sectionCentered: false,
  ruleColor: '111827',
  ruleSizeEighthPt: 6,
  entrySizeHp: 21,
  subtitleSizeHp: 19,
  bodySizeHp: 20,
  bodyColor: '111827',
  lineSpacingTwips: 276,
  companyFirst: false,
  compactEntryHeader: false,
  dateItalic: true,
};

export const DOCX_THEME_PROFILES: Record<CvVisualTheme, DocxThemeProfile> = {
  classic_engineering: { id: 'classic_engineering', ...BASE_THEME },
  engineering_ats: {
    ...BASE_THEME,
    id: 'engineering_ats',
    fontFamily: 'Georgia',
    nameSizeHp: 40,
    nameColor: '0F172A',
    contactSizeHp: 18,
    contactMutedColor: '334155',
    linkColor: '1E40AF',
    sectionColor: '0F172A',
    ruleColor: '1F2937',
    ruleSizeEighthPt: 4,
    entrySizeHp: 20,
    lineSpacingTwips: 264,
    compactEntryHeader: true,
    dateItalic: false,
  },
  harvard_finance: {
    ...BASE_THEME,
    id: 'harvard_finance',
    fontFamily: 'Garamond',
    marginTwips: 864,
    nameSizeHp: 42,
    linkColor: '111827',
    sectionCentered: true,
    ruleColor: '374151',
    ruleSizeEighthPt: 4,
    companyFirst: true,
    dateItalic: false,
  },
  modern_minimal: {
    ...BASE_THEME,
    id: 'modern_minimal',
    fontFamily: 'Source Sans 3',
    marginTwips: 936,
    nameSizeHp: 42,
    nameColor: '0F172A',
    nameCentered: false,
    contactMutedColor: '475569',
    linkColor: '2563EB',
    headerAccentRule: true,
    sectionColor: '2563EB',
    ruleColor: 'CBD5E1',
    bodyColor: '1E293B',
    lineSpacingTwips: 288,
    dateItalic: false,
  },
  executive_international: {
    ...BASE_THEME,
    id: 'executive_international',
    fontFamily: 'Calibri',
    marginTwips: 936,
    nameSizeHp: 44,
    nameColor: '1B365D',
    nameCentered: false,
    contactMutedColor: '334155',
    linkColor: '1B365D',
    sectionColor: '1B365D',
    ruleColor: '1B365D',
    ruleSizeEighthPt: 8,
    bodyColor: '0F172A',
    dateItalic: false,
  },
};

const optString = z.string().trim().optional().transform((v) => (v && v.length > 0 ? v : undefined));

export const DocxContactSchema = z.object({
  full_name: z.string().min(1),
  email: optString,
  phone: optString,
  location: z.string().min(1),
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
  theme: CvVisualThemeSchema.optional(),
  paper_size: z.enum(['letter', 'A4', 'a4']).optional(),
  skills_position: z.enum(['top', 'bottom']).optional(),
  rtl: z.boolean().optional(),
  refereesText: optString,
  contact: DocxContactSchema,
  sections: z.array(DocxSectionSchema).min(1),
});
export type DocxResumePayload = z.infer<typeof DocxResumePayloadSchema>;

export function resolveDocxThemeProfile(theme?: CvVisualTheme): DocxThemeProfile {
  return DOCX_THEME_PROFILES[theme ?? 'classic_engineering'];
}

export function resolveDocxFont(
  profile: DocxThemeProfile,
  layout: { readonly rtl: boolean; readonly font_family: string },
): string {
  return layout.rtl ? layout.font_family : profile.fontFamily;
}

export function usableContentWidth(pageWidthTwips: number, profile: DocxThemeProfile): number {
  return pageWidthTwips - profile.marginTwips * 2;
}

export function normalizeDocxInput(input: unknown, themeOverride?: CvVisualTheme): DocxResumePayload {
  const raw = isCanonicalDocument(input) ? canonicalToPayload(input) : DocxResumePayloadSchema.parse(input);
  return themeOverride ? { ...raw, theme: themeOverride } : raw;
}

function isCanonicalDocument(input: unknown): input is CanonicalCvDocument {
  return typeof input === 'object' && input !== null && 'archetype' in input && 'experiences' in input && 'countryPack' in input;
}

function canonicalToPayload(doc: CanonicalCvDocument): DocxResumePayload {
  const sections: DocxSection[] = [];
  const summaryParas = [...doc.complianceItems, ...(doc.summary ? [doc.summary] : [])];
  if (summaryParas.length > 0) sections.push({ key: 'summary', heading: doc.summaryHeading, paragraphs: summaryParas, entries: [] });
  sections.push({
    key: 'skills',
    heading: 'Core Technical Skills',
    paragraphs: doc.skillGroups.map((g) => `${g.category}: ${g.skills.join(', ')}`),
    skillGroups: doc.skillGroups.map((g) => ({ category: g.category, skills: [...g.skills] })),
    entries: [],
  });
  sections.push({
    key: 'experience',
    heading: 'Experience',
    paragraphs: [],
    entries: doc.experiences.map((exp) => ({
      title: exp.roleTitle,
      company: exp.company,
      location: exp.location || undefined,
      period: exp.period || undefined,
      subtitle: exp.location ? `${exp.company} · ${exp.location}` : exp.company,
      meta: exp.period,
      paragraphs: [],
      bullets: [...exp.bullets],
    })),
  });
  if (doc.education) sections.push({ key: 'education', heading: 'Education', paragraphs: [doc.education], entries: [] });
  if (doc.refereesText) sections.push({ key: 'referees', heading: 'Referees', paragraphs: [doc.refereesText], entries: [] });
  return DocxResumePayloadSchema.parse({
    country_pack: doc.countryPack,
    theme: doc.theme,
    paper_size: doc.paperSize,
    skills_position: doc.skillsPosition,
    rtl: doc.rtl,
    contact: { ...doc.contact, full_name: doc.contact.fullName },
    sections,
  });
}
