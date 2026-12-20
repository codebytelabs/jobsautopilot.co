import { z } from 'zod';
import { resolveVisualTheme } from '../tailoring/cv-document';
import { CountryPackIdSchema } from '../types/common';
import { CvVisualThemeSchema, type CvVisualTheme } from '../types/studio-v3';
export { canonicalToPayload, normalizeDocxInput } from './payload-adapter';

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
