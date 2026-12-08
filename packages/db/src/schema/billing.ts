import { sql } from 'drizzle-orm';
import {
  boolean,
  char,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { planTierTypeEnum } from './enums';

export interface EntitlementCounters {
  tailored_cvs: number;
  screening_drafts: number;
  dossiers: number;
}

export type PurchaseProvider = 'stripe' | 'stripe_paynow' | 'razorpay_upi' | 'invoice_b2b';
export type PurchaseStatus = 'pending' | 'succeeded' | 'refunded' | 'disputed' | 'failed';
export type EntitlementUsageEventKind =
  | 'cv_download'
  | 'cover_download'
  | 'source_export'
  | 'loop_activate'
  | 'cv_normalize'
  | 'cv_bullet_polish';

export const entitlements = pgTable('entitlements', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  plan: planTierTypeEnum('plan').notNull().default('aim_free'),
  autoRenew: boolean('auto_renew').notNull().default(false),
  validFrom: timestamp('valid_from', { withTimezone: true }).notNull().defaultNow(),
  validTo: timestamp('valid_to', { withTimezone: true }),
  quotas: jsonb('quotas')
    .$type<EntitlementCounters>()
    .notNull()
    .default({ tailored_cvs: 3, screening_drafts: 10, dossiers: 1 }),
  used: jsonb('used')
    .$type<EntitlementCounters>()
    .notNull()
    .default({ tailored_cvs: 0, screening_drafts: 0, dossiers: 0 }),
  stripeCustomerId: text('stripe_customer_id').unique(),
  razorpayCustomerId: text('razorpay_customer_id').unique(),
  trialStartedAt: timestamp('trial_started_at', { withTimezone: true }),
  trialEndsAt: timestamp('trial_ends_at', { withTimezone: true }),
  downloadsUsed: integer('downloads_used').notNull().default(0),
  downloadsLimit: integer('downloads_limit').notNull().default(3),
  roleProfilesLimit: integer('role_profiles_limit').notNull().default(2),
  activeLoopsLimit: integer('active_loops_limit').notNull().default(1),
  aiNormalizeUsed: integer('ai_normalize_used').notNull().default(0),
  aiPolishUsed: integer('ai_polish_used').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const entitlementUsage = pgTable(
  'entitlement_usage',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    anonKey: text('anon_key'),
    eventKind: text('event_kind').$type<EntitlementUsageEventKind>().notNull(),
    artifactSha256: text('artifact_sha256'),
    loopId: text('loop_id'),
    format: text('format'),
    costMicros: integer('cost_micros').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_entitlement_usage_user_created').on(t.userId, t.createdAt.desc()),
    index('idx_entitlement_usage_dedup').on(
      t.userId,
      t.eventKind,
      t.artifactSha256,
      t.createdAt.desc(),
    ),
    check(
      'chk_entitlement_usage_event_kind',
      sql`${t.eventKind} IN ('cv_download', 'cover_download', 'source_export', 'loop_activate', 'cv_normalize', 'cv_bullet_polish')`,
    ),
  ],
);

export const purchases = pgTable(
  'purchases',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    provider: text('provider').$type<PurchaseProvider>().notNull(),
    providerEventId: text('provider_event_id').notNull().unique(),
    providerPaymentId: text('provider_payment_id').notNull(),
    plan: planTierTypeEnum('plan').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: char('currency', { length: 3 }).notNull(),
    status: text('status').$type<PurchaseStatus>().notNull(),
    refundReason: text('refund_reason'),
    refundedAt: timestamp('refunded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_purchases_user').on(t.userId, t.createdAt.desc()),
    check(
      'chk_purchases_provider',
      sql`${t.provider} IN ('stripe', 'stripe_paynow', 'razorpay_upi', 'invoice_b2b')`,
    ),
    check('chk_purchases_amount_nonneg', sql`${t.amountMinor} >= 0`),
    check(
      'chk_purchases_status',
      sql`${t.status} IN ('pending', 'succeeded', 'refunded', 'disputed', 'failed')`,
    ),
  ],
);
