import type { TruthEvidenceKind, UserPreferences } from '@ja/core/types';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  char,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
  vector,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import {
  truthNodeSourceEnum,
  truthNodeStatusEnum,
  truthNodeTypeEnum,
  workModeTypeEnum,
} from './enums';

export type ParseTierUsed =
  'fast_pdfplumber' | 'fast_unpdf' | 'fast_mammoth' | 'docling_ocr' | 'manual_edit';

export type ConsentPurpose =
  | 'core_ai_scoring_and_tailoring'
  | 'cross_border_llm_processing'
  | 'inbound_email_tracking'
  | 'crowdsourced_ghost_telemetry'
  | 'coach_profile_access'
  | 'product_improvement_non_training'
  | 'protected_attribute_cv_inclusion';

export const profiles = pgTable(
  'profiles',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    jsonResume: jsonb('json_resume').$type<Record<string, unknown>>().notNull().default({}),
    sourceCvR2Key: text('source_cv_r2_key'),
    parseTierUsed: text('parse_tier_used').$type<ParseTierUsed>(),
    parseVersion: text('parse_version').notNull().default('v2.0'),
    compositeEmbedding: vector('composite_embedding', { dimensions: 1536 }),
    profileVersion: integer('profile_version').notNull().default(1),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_profiles_embedding').using('hnsw', t.compositeEmbedding.op('vector_cosine_ops')),
    check(
      'chk_profiles_parse_tier',
      sql`${t.parseTierUsed} IS NULL OR ${t.parseTierUsed} IN ('fast_pdfplumber', 'fast_unpdf', 'fast_mammoth', 'docling_ocr', 'manual_edit')`,
    ),
  ],
);

export const truthNodes = pgTable(
  'truth_nodes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    nodeType: truthNodeTypeEnum('node_type').notNull(),
    parentNodeId: uuid('parent_node_id'),
    canonicalText: text('canonical_text').notNull(),
    structuredData: jsonb('structured_data').$type<Record<string, unknown>>().notNull().default({}),
    status: truthNodeStatusEnum('status').notNull().default('extracted'),
    source: truthNodeSourceEnum('source').notNull(),
    extractionConf: numeric('extraction_conf', { precision: 4, scale: 3, mode: 'number' }),
    embedding: vector('embedding', { dimensions: 1536 }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'fk_truth_nodes_parent',
      columns: [t.parentNodeId],
      foreignColumns: [t.id],
    }).onDelete('cascade'),
    index('idx_truth_nodes_user_status_type').on(t.userId, t.status, t.nodeType),
    index('idx_truth_nodes_parent')
      .on(t.parentNodeId)
      .where(sql`${t.parentNodeId} IS NOT NULL`),
    index('idx_truth_nodes_embedding').using('hnsw', t.embedding.op('vector_cosine_ops')),
    check('chk_truth_nodes_text', sql`length(trim(${t.canonicalText})) > 0`),
    check(
      'chk_truth_nodes_conf',
      sql`${t.extractionConf} IS NULL OR ${t.extractionConf} BETWEEN 0 AND 1`,
    ),
  ],
);

export const truthEvidence = pgTable(
  'truth_evidence',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    truthNodeId: uuid('truth_node_id')
      .notNull()
      .references(() => truthNodes.id, { onDelete: 'cascade' }),
    evidenceKind: text('evidence_kind').$type<TruthEvidenceKind>().notNull(),
    evidenceRef: text('evidence_ref').notNull(),
    sha256Digest: char('sha256_digest', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_truth_evidence_node').on(t.truthNodeId),
    check(
      'chk_truth_evidence_kind',
      sql`${t.evidenceKind} IN ('resume_span', 'credential_url', 'certificate_pdf', 'github_repo', 'portfolio_url', 'interview_transcript')`,
    ),
  ],
);

export const userPreferences = pgTable(
  'user_preferences',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    targetRoles: text('target_roles')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    targetCountries: jsonb('target_countries')
      .$type<UserPreferences['target_countries']>()
      .notNull()
      .default([]),
    targetCities: text('target_cities')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    workModes: workModeTypeEnum('work_modes')
      .array()
      .notNull()
      .default(sql`ARRAY['remote', 'hybrid']::work_mode_type[]`),
    careerSwitchOk: boolean('career_switch_ok').notNull().default(false),
    salaryFloorMinor: bigint('salary_floor_minor', { mode: 'number' }),
    salaryTargetMinor: bigint('salary_target_minor', { mode: 'number' }),
    salaryCurrency: char('salary_currency', { length: 3 }).default('SGD'),
    salaryPeriod: text('salary_period').$type<UserPreferences['salary_period']>().default('month'),
    noticePeriodDays: smallint('notice_period_days'),
    avoidCompanies: text('avoid_companies')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    avoidIndustries: text('avoid_industries')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    requiredLanguages: jsonb('required_languages')
      .$type<UserPreferences['required_languages']>()
      .notNull()
      .default([]),
    optInProtected: jsonb('opt_in_protected')
      .$type<UserPreferences['opt_in_protected']>()
      .notNull()
      .default({ photo: false, dob: false, nationality: false, marital_status: false }),
    maxAppsPerDay: smallint('max_apps_per_day').notNull().default(15),
    maxAppsCo30d: smallint('max_apps_co_30d').notNull().default(3),
    shortcutsEnabled: boolean('shortcuts_enabled').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'chk_prefs_salary_period',
      sql`${t.salaryPeriod} IS NULL OR ${t.salaryPeriod} IN ('year', 'month', 'hour')`,
    ),
    check(
      'chk_prefs_notice_days',
      sql`${t.noticePeriodDays} IS NULL OR ${t.noticePeriodDays} BETWEEN 0 AND 365`,
    ),
    check('chk_prefs_max_apps_day', sql`${t.maxAppsPerDay} BETWEEN 1 AND 30`),
    check('chk_prefs_max_apps_co', sql`${t.maxAppsCo30d} BETWEEN 1 AND 5`),
  ],
);

export const consents = pgTable(
  'consents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    purpose: text('purpose').$type<ConsentPurpose>().notNull(),
    granted: boolean('granted').notNull(),
    policyVersion: text('policy_version').notNull(),
    jurisdictionPack: text('jurisdiction_pack').notNull(),
    ipHash: char('ip_hash', { length: 64 }),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_consents_user_purpose_latest').on(t.userId, t.purpose, t.recordedAt.desc()),
    check(
      'chk_consents_purpose',
      sql`${t.purpose} IN ('core_ai_scoring_and_tailoring', 'cross_border_llm_processing', 'inbound_email_tracking', 'crowdsourced_ghost_telemetry', 'coach_profile_access', 'product_improvement_non_training', 'protected_attribute_cv_inclusion')`,
    ),
  ],
);
