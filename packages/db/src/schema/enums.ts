import { customType, pgEnum } from 'drizzle-orm/pg-core';

export const citext = customType<{ data: string }>({
  dataType: () => 'citext',
});

export const tsvector = customType<{ data: string }>({
  dataType: () => 'tsvector',
});

export const truthNodeTypeEnum = pgEnum('truth_node_type', [
  'employment',
  'achievement',
  'skill',
  'education',
  'certification',
  'project',
  'language',
  'award',
  'work_authorization',
  'preference',
  'contact',
]);

export const truthNodeStatusEnum = pgEnum('truth_node_status', [
  'extracted',
  'confirmed',
  'edited',
  'rejected',
]);

export const truthNodeSourceEnum = pgEnum('truth_node_source', [
  'resume_upload',
  'interview',
  'manual_edit',
  'gap_answer',
  'linkedin_export',
]);

export const workModeTypeEnum = pgEnum('work_mode_type', [
  'remote',
  'hybrid',
  'onsite',
  'any',
  'unknown',
]);

export const sponsorConfidenceTypeEnum = pgEnum('sponsor_confidence_type', [
  'verified_sponsor',
  'historical_sponsor',
  'jd_mentioned',
  'explicitly_excluded',
  'sanctioned_employer',
  'unverified',
]);

export const ghostRiskLevelEnum = pgEnum('ghost_risk_level', ['low', 'medium', 'high']);

export const queueItemStatusEnum = pgEnum('queue_item_status', [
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

export const applyTierTypeEnum = pgEnum('apply_tier_type', ['T0', 'T1', 'T2', 'T3']);

export const applicationStatusTypeEnum = pgEnum('application_status_type', [
  'approved',
  'applied',
  'screening',
  'assessment',
  'interview',
  'offer',
  'hired',
  'declined',
  'rejected',
  'ghosted',
  'withdrawn',
]);

export const planTierTypeEnum = pgEnum('plan_tier_type', [
  'aim_free',
  'starter_monthly',
  'sprint_30d',
  'pass_90d',
  'pro_monthly',
  'career_radar_mo',
  'career_radar_yr',
  'cohort_seat',
]);

export const COUNTRY_PACK_IDS = [
  'us',
  'uk',
  'de_dach',
  'nl_eu',
  'sg_apac',
  'au',
  'in',
  'gulf_mena',
] as const;
