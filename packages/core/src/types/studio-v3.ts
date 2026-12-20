import { z } from 'zod';

export const CvArchetypeIdSchema = z.enum([
  'auto',
  'americas_letter',
  'uk_commonwealth_a4',
  'eu_dach_a4',
  'eu_nordic_benelux_a4',
  'mena_gcc_a4',
  'apac_metrics_a4',
  'oceania_a4',
  'global_universal_a4',
]);
export type CvArchetypeId = z.infer<typeof CvArchetypeIdSchema>;

export const CvVisualThemeSchema = z.enum([
  'classic_engineering',
  'engineering_ats',
  'harvard_finance',
  'modern_minimal',
  'executive_international',
]);
export type CvVisualTheme = z.infer<typeof CvVisualThemeSchema>;

export const CV_VISUAL_THEME_ALIASES = [
  'harvard_classic',
  'minimalist_clean',
  'sb2nov',
  'engineeringresumes',
  'classic',
  'ats_single',
] as const;
export type CvVisualThemeAlias = (typeof CV_VISUAL_THEME_ALIASES)[number];

export const CvVisualThemeInputSchema = z.union([
  CvVisualThemeSchema,
  z.enum(CV_VISUAL_THEME_ALIASES),
]);
export type CvVisualThemeInput = z.infer<typeof CvVisualThemeInputSchema>;

export const OpenEndedIntentSchema = z.object({
  rawPrompt: z.string(),
  parsedRoles: z.array(z.string()),
  parsedLocations: z.array(z.string()),
  parsedSkills: z.array(z.string()),
  excludedTerms: z.array(z.string()),
  visaRequired: z.boolean().optional(),
  remotePreference: z.enum(['remote', 'hybrid', 'onsite']).optional(),
});
export type OpenEndedIntent = z.infer<typeof OpenEndedIntentSchema>;

export const CountryWorkAuthAttestationSchema = z.object({
  authorizedNow: z.boolean().nullable(),
  needsSponsorship: z.boolean().nullable(),
  attestedAt: z.string().min(1),
});
export type CountryWorkAuthAttestation = z.infer<typeof CountryWorkAuthAttestationSchema>;

export const CompensationPeriodSchema = z.enum(['hour', 'month', 'year']);
export type CompensationPeriod = z.infer<typeof CompensationPeriodSchema>;

export const AnswerVaultSchema = z.object({
  workAuthorizationSummary: z.string(),
  requireSponsorshipDefault: z.boolean(),
  noticePeriodLabel: z.string(),
  compensationExpectation: z.string(),
  compensationCurrency: z.string().trim().regex(/^[A-Z]{3}$/).optional(),
  compensationPeriod: CompensationPeriodSchema.optional(),
  workAuthByCountry: z.record(z.string().regex(/^[A-Z]{2}$/), CountryWorkAuthAttestationSchema).optional(),
  linkedinUrl: z.string(),
  githubUrl: z.string(),
  portfolioUrl: z.string(),
  cefrLanguagesSummary: z.string(),
  optionalNationality: z.string(),
  showPhotoPlaceholder: z.boolean(),
  customAnswers: z.record(z.string(), z.string()),
});
export type AnswerVault = z.infer<typeof AnswerVaultSchema>;

export const DEFAULT_ANSWER_VAULT: AnswerVault = {
  workAuthorizationSummary: '',
  requireSponsorshipDefault: false,
  noticePeriodLabel: '',
  compensationExpectation: '',
  linkedinUrl: '',
  githubUrl: '',
  portfolioUrl: '',
  cefrLanguagesSummary: '',
  optionalNationality: '',
  showPhotoPlaceholder: false,
  customAnswers: {},
};

export const CoverNoteDraftSchema = z.object({
  subjectLine: z.string().min(1),
  coverLetterBody: z.string().min(1),
  recruiterColdNote: z.string().min(1),
  groundedFactsUsed: z.array(z.string()),
});
export type CoverNoteDraft = z.infer<typeof CoverNoteDraftSchema>;
