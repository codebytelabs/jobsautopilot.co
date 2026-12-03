import type { Application, ApplicationEventSource } from '@ja/core/types';
import { sql } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  char,
  check,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { applicationStatusTypeEnum, applyTierTypeEnum } from './enums';
import { jobs } from './jobs';
import { tailoredDocuments } from './tailoring';

export type InboundEmailIntent =
  'confirmation' | 'screening' | 'assessment' | 'interview' | 'offer' | 'rejection';

export const applications = pgTable(
  'applications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    jobId: uuid('job_id')
      .notNull()
      .references(() => jobs.id, { onDelete: 'restrict' }),
    documentId: uuid('document_id').references(() => tailoredDocuments.id, {
      onDelete: 'set null',
    }),
    tier: applyTierTypeEnum('tier').notNull(),
    adapterId: text('adapter_id'),
    status: applicationStatusTypeEnum('status').notNull().default('approved'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    screeningQaSnapshot: jsonb('screening_qa_snapshot')
      .$type<Application['screening_qa_snapshot']>()
      .notNull()
      .default([]),
    interviewDossierMd: text('interview_dossier_md'),
    offerCompJson: jsonb('offer_comp_json').$type<Record<string, unknown>>(),
    followUpDueAt: timestamp('follow_up_due_at', { withTimezone: true }),
    lastStatusChangeAt: timestamp('last_status_change_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('uq_applications_user_job').on(t.userId, t.jobId),
    index('idx_applications_user_status').on(t.userId, t.status, t.lastStatusChangeAt.desc()),
  ],
);

export const applicationEvents = pgTable(
  'application_events',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    source: text('source').$type<ApplicationEventSource>().notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_app_events_app_time').on(t.applicationId, t.occurredAt.desc()),
    check(
      'chk_app_events_source',
      sql`${t.source} IN ('web_ui', 'extension_mv3', 'cf_email_worker', 'system_cron')`,
    ),
  ],
);

export const inboundEmails = pgTable(
  'inbound_emails',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    applicationId: uuid('application_id').references(() => applications.id, {
      onDelete: 'set null',
    }),
    messageId: text('message_id').notNull(),
    fromDomain: text('from_domain').notNull(),
    subjectRedacted: text('subject_redacted').notNull().default(''),
    classifiedIntent: text('classified_intent').$type<InboundEmailIntent>().notNull(),
    confidence: numeric('confidence', { precision: 4, scale: 3, mode: 'number' }).notNull(),
    spfPass: boolean('spf_pass').notNull().default(false),
    dkimPass: boolean('dkim_pass').notNull().default(false),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('uq_inbound_emails_user_msg').on(t.userId, t.messageId),
    index('idx_inbound_emails_user').on(t.userId, t.receivedAt.desc()),
    check(
      'chk_inbound_intent',
      sql`${t.classifiedIntent} IN ('confirmation', 'screening', 'assessment', 'interview', 'offer', 'rejection')`,
    ),
    check('chk_inbound_conf', sql`${t.confidence} BETWEEN 0 AND 1`),
  ],
);

export const relaySessions = pgTable(
  'relay_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    codeChallengeHash: char('code_challenge_hash', { length: 64 }).notNull().unique(),
    jobIds: uuid('job_ids').array().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true })
      .notNull()
      .default(sql`(NOW() + INTERVAL '15 minutes')`),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_relay_sessions_expiry')
      .on(t.expiresAt)
      .where(sql`${t.consumedAt} IS NULL`),
  ],
);
