import { z } from 'zod';
import { CountryPackIdSchema } from './common';

export const PaperSizeSchema = z.enum(['letter', 'a4']);
export type PaperSize = z.infer<typeof PaperSizeSchema>;

export const CountryPackLintRulesSchema = z.object({
  require_explicit_opt_in_consent_for_protected: z.boolean(),
  flag_employment_gaps_months_gt: z.number().int().positive(),
  require_cefr_for_languages: z.boolean(),
  max_bullet_words: z.number().int().positive(),
  enforce_rtl_logical_layout_when_arabic: z.boolean(),
});
export type CountryPackLintRules = z.infer<typeof CountryPackLintRulesSchema>;

export const CountryPackSchema = z.object({
  pack_id: CountryPackIdSchema,
  ruleset_version: z.string().min(1),
  validation_status: z.enum([
    'verified_schema_pending_local_recruiter_signoff',
    'verified_local_recruiter',
  ]),
  countries: z.array(z.string().length(2)).min(1),
  default_currency: z.string().length(3),
  salary_display_period: z.enum(['year', 'month', 'lpa']),
  salary_includes_allowances_note: z.boolean().default(false),
  locales: z.array(z.string().min(2)).min(1),
  rtl_supported: z.boolean(),
  rtl_font_family: z.string().optional(),
  paper_size: PaperSizeSchema,
  max_pages_junior: z.number().int().min(1).max(3),
  max_pages_senior: z.number().int().min(1).max(4),
  date_format: z.string().min(1),
  rendercv_theme: z.string().min(1),
  forbidden_fields: z.array(z.string()),
  opt_in_only_fields: z.array(z.string()),
  recommended_fields: z.array(z.string()),
  section_order: z.array(z.string()).min(1),
  lint_rules: CountryPackLintRulesSchema,
  payments: z.object({
    primary_provider: z.enum(['stripe', 'razorpay']),
    methods: z.array(z.string()).min(1),
    ppp_multiplier: z.number().positive(),
  }),
  regulatory_regime: z.object({
    primary_laws: z.array(z.string()).min(1),
    requires_transfer_risk_assessment: z.boolean(),
    requires_sdaia_sccs: z.boolean(),
    retention_default_days: z.number().int().positive(),
  }),
});
export type CountryPack = z.infer<typeof CountryPackSchema>;

export const CountryLintIssueSchema = z.object({
  code: z.string().min(1),
  field: z.string().min(1),
  message: z.string().min(1),
});
export type CountryLintIssue = z.infer<typeof CountryLintIssueSchema>;

export const CountryLintResultSchema = z.object({
  passed: z.boolean(),
  errors: z.array(CountryLintIssueSchema),
  warnings: z.array(CountryLintIssueSchema),
  auto_stripped_fields: z.array(z.string()),
});
export type CountryLintResult = z.infer<typeof CountryLintResultSchema>;
