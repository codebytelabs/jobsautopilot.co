import { z } from 'zod';
import { WorkModeSchema } from './common';

export const SenioritySchema = z.enum([
  'intern',
  'junior',
  'mid',
  'senior',
  'staff',
  'principal',
  'manager',
  'director',
  'executive',
]);
export type Seniority = z.infer<typeof SenioritySchema>;

export const EducationLevelSchema = z.enum([
  'high_school',
  'diploma',
  'bachelor',
  'master',
  'phd',
]);
export type EducationLevel = z.infer<typeof EducationLevelSchema>;

export const CefrLevelSchema = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
export type CefrLevel = z.infer<typeof CefrLevelSchema>;

export const SalaryPeriodSchema = z.enum(['annual', 'monthly', 'hourly', 'lpa']);
export type SalaryPeriod = z.infer<typeof SalaryPeriodSchema>;

export const EmploymentTypeSchema = z.enum([
  'full_time',
  'part_time',
  'contract',
  'internship',
]);
export type EmploymentType = z.infer<typeof EmploymentTypeSchema>;

export const JdStructSchema = z.object({
  title_family: z.string().min(1),
  seniority: SenioritySchema.nullable(),
  years_experience: z.object({
    min: z.number().nonnegative().nullable(),
    max: z.number().nonnegative().nullable(),
  }),
  must_have_skills: z.array(z.string()).max(20),
  nice_to_have_skills: z.array(z.string()).max(15),
  education: z.object({
    level: EducationLevelSchema.nullable(),
    required: z.boolean(),
  }),
  languages: z.array(
    z.object({
      name: z.string().min(1),
      cefr_min: CefrLevelSchema.nullable(),
      required: z.boolean(),
    }),
  ),
  work_authorization_text: z.string().nullable(),
  sponsorship_mentioned_positive: z.boolean(),
  sponsorship_mentioned_negative: z.boolean(),
  location: z.object({
    city: z.string().nullable(),
    country_code: z.string().length(2).nullable(),
    work_mode: z.enum(['remote', 'hybrid', 'onsite', 'unknown']),
  }),
  salary: z.object({
    min: z.number().nonnegative().nullable(),
    max: z.number().nonnegative().nullable(),
    currency: z.string().length(3).nullable(),
    period: SalaryPeriodSchema.nullable(),
  }),
  employment_type: EmploymentTypeSchema.nullable(),
  responsibilities: z.array(z.string()).max(8),
  red_flags: z.array(z.string()),
  evergreen_phrases: z.array(z.string()),
  prompt_injection_detected: z.boolean(),
  confidence: z.number().min(0).max(1),
});
export type JdStruct = z.infer<typeof JdStructSchema>;

export const SponsorConfidenceSchema = z.enum([
  'verified_sponsor',
  'historical_sponsor',
  'jd_mentioned',
  'explicitly_excluded',
  'sanctioned_employer',
  'unverified',
]);
export type SponsorConfidence = z.infer<typeof SponsorConfidenceSchema>;

export const GhostRiskLevelSchema = z.enum(['low', 'medium', 'high']);
export type GhostRiskLevel = z.infer<typeof GhostRiskLevelSchema>;

export const GhostSpecificitySchema = z.object({
  team_and_scope_specificity: z.number().min(0).max(1),
  evergreen_talent_pool_score: z.number().min(0).max(1),
  scam_indicator_score: z.number().min(0).max(1),
  evidence_quotes: z.array(
    z.object({
      signal: z.enum(['specificity', 'evergreen', 'scam']),
      quote: z.string().min(1),
    }),
  ),
});
export type GhostSpecificity = z.infer<typeof GhostSpecificitySchema>;

export const QueueItemStatusSchema = z.enum([
  'pending',
  'skipped_auto',
  'skipped_user',
  'saved',
  'approved',
  'tailoring',
  'ready_to_apply',
  'applied',
  'expired',
]);
export type QueueItemStatus = z.infer<typeof QueueItemStatusSchema>;

export const MatchGradeSchema = z.enum(['A', 'B', 'C', 'D', 'F']);
export type MatchGrade = z.infer<typeof MatchGradeSchema>;

export const ScoreDimensionSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  score: z.number().min(0),
  max_points: z.number().positive(),
  summary: z.string().min(1),
});
export type ScoreDimension = z.infer<typeof ScoreDimensionSchema>;

export const ScoreCardSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  job_id: z.string().uuid(),
  model_version: z.string().min(1),
  hard_filter_passed: z.boolean(),
  hard_filter_reasons: z.array(z.string()),
  raw_rubric_score: z.number().min(0).max(100),
  ghost_penalty_pts: z.number().int().min(0).max(20),
  total_score: z.number().min(0).max(100),
  grade: MatchGradeSchema,
  components: z.array(ScoreDimensionSchema).length(10),
  top_reasons: z.array(z.string()).max(3),
  top_gaps: z.array(z.string()).max(3),
  biggest_lever: z.string().min(1),
  ghost_risk: GhostRiskLevelSchema,
  queue_status: QueueItemStatusSchema,
  scored_at: z.string().datetime(),
});
export type ScoreCard = z.infer<typeof ScoreCardSchema>;

export const UserPreferencesSchema = z.object({
  target_roles: z.array(z.string()).max(20),
  target_countries: z.array(
    z.object({
      country: z.string().length(2),
      work_auth: z.string().min(1),
      requires_sponsorship: z.boolean(),
    }),
  ),
  target_cities: z.array(z.string()).max(30),
  work_modes: z.array(WorkModeSchema).min(1),
  career_switch_ok: z.boolean(),
  salary_floor_minor: z.number().int().nonnegative().nullable(),
  salary_target_minor: z.number().int().nonnegative().nullable(),
  salary_currency: z.string().length(3),
  salary_period: z.enum(['year', 'month', 'hour']),
  notice_period_days: z.number().int().min(0).max(365).nullable(),
  avoid_companies: z.array(z.string()),
  avoid_industries: z.array(z.string()),
  required_languages: z.array(
    z.object({
      name: z.string().min(1),
      cefr: CefrLevelSchema,
    }),
  ),
  opt_in_protected: z.object({
    photo: z.boolean(),
    dob: z.boolean(),
    nationality: z.boolean(),
    marital_status: z.boolean(),
  }),
  max_apps_per_day: z.number().int().min(1).max(30),
  max_apps_co_30d: z.number().int().min(1).max(5),
  shortcuts_enabled: z.boolean(),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;
