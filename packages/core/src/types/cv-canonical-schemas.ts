import { z } from 'zod';

export const CvLocationSchema = z.object({ city: z.string(), region: z.string(), country: z.string(), raw: z.string() });
export type CvLocation = z.infer<typeof CvLocationSchema>;

export const CvContactLinkKindSchema = z.enum(['linkedin', 'github', 'portfolio', 'scholar', 'x', 'other']);
export type CvContactLinkKind = z.infer<typeof CvContactLinkKindSchema>;

export const CvContactLinkSchema = z.object({ id: z.string().min(1), label: z.string(), kind: CvContactLinkKindSchema, url: z.string() });
export type CvContactLink = z.infer<typeof CvContactLinkSchema>;

export const CvSkillCategorySchema = z.object({ id: z.string().min(1), category: z.string().min(1), items: z.array(z.string()) });
export type CvSkillCategory = z.infer<typeof CvSkillCategorySchema>;

export const CvExperienceHighlightSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  category: z.string().optional(),
  sourceBlockId: z.string().optional(),
});
export type CvExperienceHighlight = z.infer<typeof CvExperienceHighlightSchema>;

export const CvExperienceSubProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().optional(),
  period: z.string().optional(),
  bullets: z.array(z.string().min(1)),
});
export type CvExperienceSubProject = z.infer<typeof CvExperienceSubProjectSchema>;

export const CvExperienceV2Schema = z.object({
  id: z.string().min(1),
  roleTitle: z.string(),
  company: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  isCurrent: z.boolean(),
  periodRaw: z.string(),
  location: z.string(),
  employmentType: z.string(),
  companySummary: z.string(),
  highlights: z.array(CvExperienceHighlightSchema),
  subProjects: z.array(CvExperienceSubProjectSchema).optional(),
});
export type CvExperienceV2 = z.infer<typeof CvExperienceV2Schema>;

export const CvEducationV2Schema = z.object({
  id: z.string().min(1),
  institution: z.string(),
  degree: z.string(),
  fieldOfStudy: z.string(),
  location: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  gpa: z.string().optional(),
  highlights: z.array(z.string()),
});
export type CvEducationV2 = z.infer<typeof CvEducationV2Schema>;

export const CvCertificationV2Schema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  issuer: z.string().optional(),
  date: z.string().optional(),
  credentialId: z.string().optional(),
  url: z.string().optional(),
});
export type CvCertificationV2 = z.infer<typeof CvCertificationV2Schema>;

export const CvProjectV2Schema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().optional(),
  date: z.string().optional(),
  url: z.string().optional(),
  highlights: z.array(z.string()),
});
export type CvProjectV2 = z.infer<typeof CvProjectV2Schema>;

export const CvAwardV2Schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  issuer: z.string().optional(),
  date: z.string().optional(),
  summary: z.string().optional(),
});
export type CvAwardV2 = z.infer<typeof CvAwardV2Schema>;

export const CvLanguageV2Schema = z.object({ id: z.string().min(1), name: z.string().min(1), proficiency: z.string().optional() });
export type CvLanguageV2 = z.infer<typeof CvLanguageV2Schema>;

export const CvPublicationV2Schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  venue: z.string().optional(),
  date: z.string().optional(),
  authors: z.string().optional(),
  url: z.string().optional(),
});
export type CvPublicationV2 = z.infer<typeof CvPublicationV2Schema>;

export const CvCustomSectionV2Schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  items: z.array(
    z.object({ id: z.string().min(1), heading: z.string().optional(), subheading: z.string().optional(), date: z.string().optional(), text: z.string() }),
  ),
});
export type CvCustomSectionV2 = z.infer<typeof CvCustomSectionV2Schema>;

export const CvExtractionTierSchema = z.enum(['tier1', 'tier2', 'manual']);
export type CvExtractionTier = z.infer<typeof CvExtractionTierSchema>;

export const CvExtractionAuditSchema = z.object({
  sourceFileName: z.string(),
  tierUsed: CvExtractionTierSchema,
  rawWordCount: z.number().int().nonnegative(),
  mappedWordCount: z.number().int().nonnegative(),
  coverageRatio: z.number().min(0).max(1),
  unmappedBlocks: z.array(z.object({ id: z.string().min(1), text: z.string(), guessedSection: z.string().optional() })),
  warnings: z.array(z.string()),
});
export type CvExtractionAudit = z.infer<typeof CvExtractionAuditSchema>;

export const CvProfileV2Schema = z.object({
  schemaVersion: z.literal('2.0'),
  identity: z.object({ fullName: z.string(), headline: z.string(), location: CvLocationSchema, workAuthorization: z.string() }),
  contact: z.object({ email: z.string(), phone: z.string(), links: z.array(CvContactLinkSchema) }),
  summary: z.string(),
  skillCategories: z.array(CvSkillCategorySchema),
  experiences: z.array(CvExperienceV2Schema),
  education: z.array(CvEducationV2Schema),
  certifications: z.array(CvCertificationV2Schema),
  projects: z.array(CvProjectV2Schema),
  awards: z.array(CvAwardV2Schema),
  languages: z.array(CvLanguageV2Schema),
  publications: z.array(CvPublicationV2Schema),
  customSections: z.array(CvCustomSectionV2Schema),
  extractionAudit: CvExtractionAuditSchema,
});
export type CvProfileV2 = z.infer<typeof CvProfileV2Schema>;
export type CvIdentity = CvProfileV2['identity'];
export type CvContact = CvProfileV2['contact'];
export type CvCustomSectionItemV2 = CvCustomSectionV2['items'][number];
export type CvUnmappedBlock = CvExtractionAudit['unmappedBlocks'][number];
