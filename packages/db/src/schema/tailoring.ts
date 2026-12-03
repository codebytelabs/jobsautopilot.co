import type {
  CountryPackId,
  DocumentKind,
  FactCheckReport,
  GapQuestion,
  TailoredDraft,
} from '@ja/core/types';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { jobs } from './jobs';

export const tailoredDocuments = pgTable(
  'tailored_documents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    jobId: uuid('job_id')
      .notNull()
      .references(() => jobs.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<DocumentKind>().notNull(),
    countryPack: text('country_pack').$type<CountryPackId>().notNull(),
    packVersion: text('pack_version').notNull(),
    rendercvYaml: text('rendercv_yaml'),
    structuredContent: jsonb('structured_content')
      .$type<TailoredDraft | Record<string, unknown>>()
      .notNull(),
    pdfR2Key: text('pdf_r2_key'),
    docxR2Key: text('docx_r2_key'),
    pageCount: smallint('page_count'),
    lastPageFillPct: numeric('last_page_fill_pct', {
      precision: 5,
      scale: 2,
      mode: 'number',
    }),
    atsParseScore: numeric('ats_parse_score', { precision: 5, scale: 2, mode: 'number' }),
    countryLintPassed: boolean('country_lint_passed').notNull().default(false),
    verifierReport: jsonb('verifier_report')
      .$type<FactCheckReport | Record<string, unknown>>()
      .notNull()
      .default({}),
    diffSummary: jsonb('diff_summary').$type<Record<string, unknown>>().notNull().default({}),
    gapQuestions: jsonb('gap_questions').$type<GapQuestion[]>().notNull().default([]),
    needsReverify: boolean('needs_reverify').notNull().default(false),
    exportVerified: boolean('export_verified').notNull().default(false),
    locked: boolean('locked').notNull().default(false),
    versionNum: integer('version_num').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_tailored_docs_user_job').on(t.userId, t.jobId, t.createdAt.desc()),
    check('chk_tailored_docs_kind', sql`${t.kind} IN ('resume', 'cover_note', 'referral_dm')`),
    check(
      'chk_tailored_docs_country_pack',
      sql`${t.countryPack} IN ('us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena')`,
    ),
    check(
      'chk_tailored_docs_ats_score',
      sql`${t.atsParseScore} IS NULL OR ${t.atsParseScore} BETWEEN 0 AND 100`,
    ),
  ],
);

export const resumeClaims = pgTable(
  'resume_claims',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    documentId: uuid('document_id')
      .notNull()
      .references(() => tailoredDocuments.id, { onDelete: 'cascade' }),
    sectionKey: text('section_key').notNull(),
    claimIndex: integer('claim_index').notNull(),
    claimText: text('claim_text').notNull(),
    truthNodeIds: uuid('truth_node_ids').array().notNull(),
    addressesJdReqs: text('addresses_jd_reqs')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    detVerified: boolean('det_verified').notNull().default(false),
    llmVerified: boolean('llm_verified').notNull().default(false),
    verified: boolean('verified').generatedAlwaysAs(sql`det_verified AND llm_verified`),
    verifierNotes: text('verifier_notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('uq_resume_claims_doc_section_idx').on(t.documentId, t.sectionKey, t.claimIndex),
    index('idx_resume_claims_doc').on(t.documentId),
    check('chk_resume_claims_truth_nonempty', sql`cardinality(${t.truthNodeIds}) >= 1`),
  ],
);
