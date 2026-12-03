import { z } from 'zod';
import { CountryPackIdSchema } from './common';

export const DocumentKindSchema = z.enum(['resume', 'cover_note', 'referral_dm']);
export type DocumentKind = z.infer<typeof DocumentKindSchema>;

export const TailorRequestSchema = z.object({
  kind: z.enum(['resume', 'cover_note', 'referral_dm']).default('resume'),
  country_pack_override: z
    .enum(['us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena'])
    .optional(),
});
export type TailorRequest = z.infer<typeof TailorRequestSchema>;

export const TailoredBulletSchema = z.object({
  text: z.string().min(1),
  truth_node_ids: z.array(z.string().uuid()).min(1),
  addresses_jd: z.array(z.string()),
});
export type TailoredBullet = z.infer<typeof TailoredBulletSchema>;

export const TailoredExperienceSchema = z.object({
  role_truth_node_id: z.string().uuid(),
  company: z.string().min(1),
  title: z.string().min(1),
  location: z.string(),
  start_date: z.string().min(1),
  end_date: z.string().min(1),
  bullets: z.array(TailoredBulletSchema),
});
export type TailoredExperience = z.infer<typeof TailoredExperienceSchema>;

export const TailoredSkillGroupSchema = z.object({
  label: z.string().min(1),
  items: z.array(
    z.object({
      name: z.string().min(1),
      truth_node_id: z.string().uuid(),
    }),
  ),
});
export type TailoredSkillGroup = z.infer<typeof TailoredSkillGroupSchema>;

export const TailoredDraftSchema = z.object({
  country_pack: z.string().min(1),
  summary: z.object({
    text: z.string().min(1),
    truth_node_ids: z.array(z.string().uuid()).min(1),
  }),
  experience: z.array(TailoredExperienceSchema),
  skills_groups: z.array(TailoredSkillGroupSchema),
  education: z.array(
    z.object({
      truth_node_id: z.string().uuid(),
      institution: z.string().min(1),
      degree: z.string().min(1),
      dates: z.string(),
    }),
  ),
  languages: z.array(
    z.object({
      truth_node_id: z.string().uuid(),
      name: z.string().min(1),
      cefr: z.string().nullable(),
    }),
  ),
  rendercv_yaml_overrides: z.object({
    theme: z.string().min(1),
    page_size: z.enum(['us-letter', 'a4']),
    max_pages: z.number().int().min(1).max(4),
  }),
  uncovered_gaps: z.array(
    z.object({
      jd_requirement: z.string().min(1),
      severity: z.enum(['must_have', 'nice_to_have']),
    }),
  ),
});
export type TailoredDraft = z.infer<typeof TailoredDraftSchema>;

export const FactCheckViolationCategorySchema = z.enum([
  'none',
  'invented_metric',
  'invented_tool',
  'scope_inflation',
  'date_mismatch',
  'missing_citation',
  'unverified_superlative',
]);
export type FactCheckViolationCategory = z.infer<typeof FactCheckViolationCategorySchema>;

export const FactCheckResultItemSchema = z.object({
  claim_index: z.number().int().nonnegative(),
  claim_text: z.string().min(1),
  truth_node_ids: z.array(z.string().uuid()),
  supported: z.boolean(),
  unsupported_spans: z.array(z.string()),
  violation_category: FactCheckViolationCategorySchema,
  reason: z.string(),
});
export type FactCheckResultItem = z.infer<typeof FactCheckResultItemSchema>;

export const FactCheckReportSchema = z.object({
  overall_passed: z.boolean(),
  results: z.array(FactCheckResultItemSchema),
});
export type FactCheckReport = z.infer<typeof FactCheckReportSchema>;

export const GapQuestionSchema = z.object({
  jd_requirement: z.string().min(1),
  yes_no_prompt: z.string().min(1),
  followup_if_yes: z.string().min(1),
  target_node_type: z.enum([
    'achievement',
    'skill',
    'certification',
    'project',
    'language',
    'work_authorization',
  ]),
});
export type GapQuestion = z.infer<typeof GapQuestionSchema>;

export const TailoredClaimSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  document_id: z.string().uuid(),
  section_key: z.string().min(1),
  claim_index: z.number().int().nonnegative(),
  claim_text: z.string().min(1),
  truth_node_ids: z.array(z.string().uuid()).min(1),
  addresses_jd_reqs: z.array(z.string()),
  det_verified: z.boolean(),
  llm_verified: z.boolean(),
  verified: z.boolean(),
  verifier_notes: z.string().nullable(),
  created_at: z.string().datetime(),
});
export type TailoredClaim = z.infer<typeof TailoredClaimSchema>;

export const TailoredDocumentSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  job_id: z.string().uuid(),
  kind: DocumentKindSchema,
  country_pack: CountryPackIdSchema,
  pack_version: z.string().min(1),
  rendercv_yaml: z.string().nullable(),
  structured_content: TailoredDraftSchema,
  pdf_r2_key: z.string().nullable(),
  docx_r2_key: z.string().nullable(),
  page_count: z.number().int().positive().nullable(),
  last_page_fill_pct: z.number().min(0).max(100).nullable(),
  ats_parse_score: z.number().min(0).max(100).nullable(),
  country_lint_passed: z.boolean(),
  verifier_report: FactCheckReportSchema.or(z.record(z.string(), z.unknown())),
  diff_summary: z.record(z.string(), z.unknown()),
  gap_questions: z.array(GapQuestionSchema),
  needs_reverify: z.boolean(),
  export_verified: z.boolean(),
  locked: z.boolean(),
  version_num: z.number().int().positive(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type TailoredDocument = z.infer<typeof TailoredDocumentSchema>;
