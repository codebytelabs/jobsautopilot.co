import { sql } from 'drizzle-orm';
import {
  bigserial,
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
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { applyTierTypeEnum } from './enums';

export type LlmCallStatus = 'ok' | 'schema_repair' | 'rate_limited' | 'error';
export type AuditActorRole = 'candidate' | 'coach' | 'org_admin' | 'support' | 'system' | 'admin';

export const extensionFieldCache = pgTable(
  'extension_field_cache',
  {
    domainPattern: text('domain_pattern').notNull(),
    selectorHash: char('selector_hash', { length: 64 }).notNull(),
    fieldSemanticKey: text('field_semantic_key').notNull(),
    locatorSpec: jsonb('locator_spec').$type<Record<string, unknown>>().notNull(),
    isSensitive: boolean('is_sensitive').notNull().default(false),
    distinctUsers: integer('distinct_users').notNull().default(1),
    successCount: integer('success_count').notNull().default(1),
    failureCount: integer('failure_count').notNull().default(0),
    promotedGlobal: boolean('promoted_global').generatedAlwaysAs(
      sql`is_sensitive = FALSE AND distinct_users >= 5 AND success_count >= 5 AND (success_count::NUMERIC / GREATEST(success_count + failure_count, 1)) >= 0.90`,
    ),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'pk_extension_field_cache', columns: [t.domainPattern, t.selectorHash] }),
  ],
);

export const adapterRuns = pgTable(
  'adapter_runs',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    adapterId: text('adapter_id').notNull(),
    adapterVersion: text('adapter_version').notNull(),
    atsDomain: text('ats_domain').notNull(),
    tier: applyTierTypeEnum('tier').notNull(),
    success: boolean('success').notNull(),
    failureReason: text('failure_reason'),
    fieldsTotal: smallint('fields_total'),
    fieldsFilled: smallint('fields_filled'),
    honeypotsSkipped: smallint('honeypots_skipped').notNull().default(0),
    pdfAttached: boolean('pdf_attached').notNull().default(false),
    durationMs: integer('duration_ms'),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('idx_adapter_runs_health').on(t.adapterId, t.recordedAt.desc())],
);

export const remoteConfigReleases = pgTable(
  'remote_config_releases',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    configVersion: integer('config_version').notNull().unique(),
    payloadJson: jsonb('payload_json').$type<Record<string, unknown>>().notNull(),
    payloadSha256: char('payload_sha256', { length: 64 }).notNull(),
    ed25519SigB64: text('ed25519_sig_b64').notNull(),
    signingKeyId: text('signing_key_id').notNull(),
    publishedBy: uuid('published_by').references(() => users.id, { onDelete: 'set null' }),
    reason: text('reason').notNull(),
    isActive: boolean('is_active').notNull().default(false),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('idx_remote_config_single_active')
      .on(t.isActive)
      .where(sql`${t.isActive} = TRUE`),
  ],
);

export const llmCalls = pgTable(
  'llm_calls',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    purpose: text('purpose').notNull(),
    provider: text('provider').notNull(),
    modelId: text('model_id').notNull(),
    promptVersion: text('prompt_version').notNull(),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensCachedIn: integer('tokens_cached_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    costUsd: numeric('cost_usd', { precision: 10, scale: 6, mode: 'number' }).notNull().default(0),
    latencyMs: integer('latency_ms').notNull(),
    requestSha256: char('request_sha256', { length: 64 }).notNull(),
    langfuseTraceId: text('langfuse_trace_id'),
    status: text('status').$type<LlmCallStatus>().notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_llm_calls_user_day')
      .on(t.userId, t.recordedAt.desc())
      .where(sql`${t.userId} IS NOT NULL`),
    index('idx_llm_calls_purpose_day').on(t.purpose, t.recordedAt.desc()),
    check(
      'chk_llm_calls_status',
      sql`${t.status} IN ('ok', 'schema_repair', 'rate_limited', 'error')`,
    ),
  ],
);

export const auditLog = pgTable(
  'audit_log',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    actorUserId: uuid('actor_user_id'),
    actorRole: text('actor_role').$type<AuditActorRole>().notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_audit_log_entity').on(t.entityType, t.entityId, t.recordedAt.desc()),
    check(
      'chk_audit_actor_role',
      sql`${t.actorRole} IN ('candidate', 'coach', 'org_admin', 'support', 'system', 'admin')`,
    ),
  ],
);
