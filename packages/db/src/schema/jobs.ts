import type { JdStruct, MatchGrade, ScoreDimension } from '@ja/core/types';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  char,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
  vector,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import {
  applyTierTypeEnum,
  ghostRiskLevelEnum,
  queueItemStatusEnum,
  sponsorConfidenceTypeEnum,
  tsvector,
  workModeTypeEnum,
} from './enums';
import { trackedEmployers } from './sponsors';

export const jobs = pgTable(
  'jobs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    canonicalKey: char('canonical_key', { length: 64 }).notNull(),
    employerId: uuid('employer_id').references(() => trackedEmployers.id, { onDelete: 'set null' }),
    sourceType: text('source_type').notNull(),
    sourceJobId: text('source_job_id').notNull(),
    alternateSources: jsonb('alternate_sources').$type<unknown[]>().notNull().default([]),
    companyName: text('company_name').notNull(),
    title: text('title').notNull(),
    countryCode: char('country_code', { length: 2 }),
    locationRaw: text('location_raw'),
    workMode: workModeTypeEnum('work_mode').notNull().default('unknown'),
    applyUrl: text('apply_url').notNull(),
    applyTierHint: applyTierTypeEnum('apply_tier_hint').notNull().default('T1'),
    salaryMinMinor: bigint('salary_min_minor', { mode: 'number' }),
    salaryMaxMinor: bigint('salary_max_minor', { mode: 'number' }),
    salaryCurrency: char('salary_currency', { length: 3 }),
    salaryRawText: text('salary_raw_text'),
    jdRawSanitized: text('jd_raw_sanitized').notNull(),
    jdSha256: char('jd_sha256', { length: 64 }).notNull(),
    jdStruct: jsonb('jd_struct').$type<JdStruct>(),
    jdEmbedding: vector('jd_embedding', { dimensions: 1536 }),
    jdTsv: tsvector('jd_tsv').generatedAlwaysAs(
      sql`setweight(to_tsvector('english', COALESCE(title, '')), 'A') || setweight(to_tsvector('english', COALESCE(company_name, '')), 'B') || setweight(to_tsvector('english', COALESCE(jd_raw_sanitized, '')), 'C')`,
    ),
    sponsorConfidence: sponsorConfidenceTypeEnum('sponsor_confidence')
      .notNull()
      .default('unverified'),
    sponsorBadgeDetail: jsonb('sponsor_badge_detail')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    missedPollsCount: smallint('missed_polls_count').notNull().default(0),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    isActive: boolean('is_active').notNull().default(true),
  },
  (t) => [
    unique('uq_jobs_source').on(t.sourceType, t.sourceJobId),
    index('idx_jobs_canonical_key').on(t.canonicalKey),
    index('idx_jobs_active_country_pub').on(
      t.isActive,
      t.countryCode,
      t.publishedAt.desc().nullsLast(),
    ),
    index('idx_jobs_jd_sha256').on(t.jdSha256),
    index('idx_jobs_embedding').using('hnsw', t.jdEmbedding.op('vector_cosine_ops')),
    index('idx_jobs_bm25').using('bm25', t.jdRawSanitized).with({ text_config: "'english'" }),
    index('idx_jobs_tsv_gin').using('gin', t.jdTsv),
  ],
);

export const jobVersions = pgTable(
  'job_versions',
  {
    jobId: uuid('job_id')
      .notNull()
      .references(() => jobs.id, { onDelete: 'cascade' }),
    versionNum: integer('version_num').notNull(),
    jdSha256: char('jd_sha256', { length: 64 }).notNull(),
    diffSummary: jsonb('diff_summary').$type<Record<string, unknown>>().notNull().default({}),
    isRepost: boolean('is_repost').notNull().default(false),
    seenAt: timestamp('seen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ name: 'pk_job_versions', columns: [t.jobId, t.versionNum] })],
);

export const ghostSignals = pgTable(
  'ghost_signals',
  {
    jobId: uuid('job_id')
      .primaryKey()
      .references(() => jobs.id, { onDelete: 'cascade' }),
    ageDays: integer('age_days').notNull().default(0),
    repostCount: smallint('repost_count').notNull().default(0),
    missingFromAts: boolean('missing_from_ats').notNull().default(false),
    evergreenScore: numeric('evergreen_score', { precision: 4, scale: 3, mode: 'number' })
      .notNull()
      .default(0),
    vagueJdScore: numeric('vague_jd_score', { precision: 4, scale: 3, mode: 'number' })
      .notNull()
      .default(0),
    multiCityCloneCnt: smallint('multi_city_clone_cnt').notNull().default(0),
    hasDisclosedSalary: boolean('has_disclosed_salary').notNull().default(false),
    employerReplyRate: numeric('employer_reply_rate', { precision: 4, scale: 3, mode: 'number' }),
    employerSampleN: integer('employer_sample_n').notNull().default(0),
    employerDistinctUsers: integer('employer_distinct_users').notNull().default(0),
    ghostProbability: numeric('ghost_probability', {
      precision: 4,
      scale: 3,
      mode: 'number',
    }).notNull(),
    ghostRisk: ghostRiskLevelEnum('ghost_risk').notNull(),
    ghostPenaltyPts: smallint('ghost_penalty_pts').notNull(),
    reasons: jsonb('reasons').$type<string[]>().notNull().default([]),
    computedAt: timestamp('computed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('chk_ghost_probability', sql`${t.ghostProbability} BETWEEN 0 AND 1`),
    check('chk_ghost_penalty_pts', sql`${t.ghostPenaltyPts} BETWEEN 0 AND 20`),
  ],
);

export const jobScores = pgTable(
  'job_scores',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    jobId: uuid('job_id')
      .notNull()
      .references(() => jobs.id, { onDelete: 'cascade' }),
    modelVersion: text('model_version').notNull().default('rubric_v2.0'),
    hardFilterPassed: boolean('hard_filter_passed').notNull(),
    hardFilterReasons: jsonb('hard_filter_reasons').$type<string[]>().notNull().default([]),
    rawRubricScore: numeric('raw_rubric_score', {
      precision: 5,
      scale: 2,
      mode: 'number',
    }).notNull(),
    ghostPenaltyPts: smallint('ghost_penalty_pts').notNull().default(0),
    totalScore: numeric('total_score', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    grade: char('grade', { length: 1 }).$type<MatchGrade>().notNull(),
    components: jsonb('components').$type<ScoreDimension[]>().notNull(),
    topReasons: jsonb('top_reasons').$type<string[]>().notNull(),
    topGaps: jsonb('top_gaps').$type<string[]>().notNull(),
    biggestLever: text('biggest_lever').notNull(),
    ghostRisk: ghostRiskLevelEnum('ghost_risk').notNull(),
    queueStatus: queueItemStatusEnum('queue_status').notNull().default('pending'),
    scoredAt: timestamp('scored_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('uq_job_scores_user_job_model').on(t.userId, t.jobId, t.modelVersion),
    index('idx_job_scores_aim_queue').on(t.userId, t.queueStatus, t.totalScore.desc()),
    check('chk_job_scores_raw', sql`${t.rawRubricScore} BETWEEN 0 AND 100`),
    check('chk_job_scores_ghost', sql`${t.ghostPenaltyPts} BETWEEN 0 AND 20`),
    check('chk_job_scores_total', sql`${t.totalScore} BETWEEN 0 AND 100`),
    check('chk_job_scores_grade', sql`${t.grade} IN ('A', 'B', 'C', 'D', 'F')`),
  ],
);
