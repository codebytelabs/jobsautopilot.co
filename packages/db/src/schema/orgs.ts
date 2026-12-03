import type { CountryPackId } from '@ja/core/types';
import { sql } from 'drizzle-orm';
import {
  char,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { citext } from './enums';
import { tailoredDocuments } from './tailoring';

export type OrgType = 'university' | 'bootcamp' | 'outplacement' | 'employer_layoff' | 'community';
export type OrgMemberRole = 'org_admin' | 'career_coach' | 'billing_viewer';
export type OrgSeatStatus = 'available' | 'redeemed' | 'revoked' | 'expired';
export type CoachGrantScope = 'profile_and_truth_read' | 'specific_document_read';
export type SnapshotWindow = 'daily' | 'weekly';

export const orgs = pgTable(
  'orgs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    slug: citext('slug').notNull().unique(),
    orgType: text('org_type').$type<OrgType>().notNull(),
    countryPack: text('country_pack').$type<CountryPackId>().notNull().default('sg_apac'),
    billingEmail: citext('billing_email').notNull(),
    dpaSignedAt: timestamp('dpa_signed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'chk_orgs_type',
      sql`${t.orgType} IN ('university', 'bootcamp', 'outplacement', 'employer_layoff', 'community')`,
    ),
    check(
      'chk_orgs_country_pack',
      sql`${t.countryPack} IN ('us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena')`,
    ),
  ],
);

export const orgCohorts = pgTable(
  'org_cohorts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => orgs.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    seatCap: integer('seat_cap').notNull(),
    passDurationDays: integer('pass_duration_days').notNull().default(90),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('chk_org_cohorts_seat_cap', sql`${t.seatCap} > 0`)],
);

export const orgMembers = pgTable(
  'org_members',
  {
    orgId: uuid('org_id')
      .notNull()
      .references(() => orgs.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').$type<OrgMemberRole>().notNull(),
    invitedAt: timestamp('invited_at', { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ name: 'pk_org_members', columns: [t.orgId, t.userId] }),
    check(
      'chk_org_members_role',
      sql`${t.role} IN ('org_admin', 'career_coach', 'billing_viewer')`,
    ),
  ],
);

export const orgSeats = pgTable(
  'org_seats',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cohortId: uuid('cohort_id')
      .notNull()
      .references(() => orgCohorts.id, { onDelete: 'cascade' }),
    inviteTokenHash: char('invite_token_hash', { length: 64 }).notNull().unique(),
    invitedEmail: citext('invited_email'),
    redeemedUserId: uuid('redeemed_user_id').references(() => users.id, { onDelete: 'set null' }),
    assignedCoachId: uuid('assigned_coach_id').references(() => users.id, { onDelete: 'set null' }),
    status: text('status').$type<OrgSeatStatus>().notNull().default('available'),
    redeemedAt: timestamp('redeemed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_org_seats_cohort').on(t.cohortId, t.status),
    index('idx_org_seats_user')
      .on(t.redeemedUserId)
      .where(sql`${t.redeemedUserId} IS NOT NULL`),
    check(
      'chk_org_seats_status',
      sql`${t.status} IN ('available', 'redeemed', 'revoked', 'expired')`,
    ),
  ],
);

export const coachAccessGrants = pgTable(
  'coach_access_grants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    candidateId: uuid('candidate_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    coachId: uuid('coach_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    orgId: uuid('org_id')
      .notNull()
      .references(() => orgs.id, { onDelete: 'cascade' }),
    scope: text('scope').$type<CoachGrantScope>().notNull().default('profile_and_truth_read'),
    documentId: uuid('document_id').references(() => tailoredDocuments.id, { onDelete: 'cascade' }),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true })
      .notNull()
      .default(sql`(NOW() + INTERVAL '14 days')`),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    index('idx_coach_grants_active')
      .on(t.candidateId, t.coachId, t.expiresAt)
      .where(sql`${t.revokedAt} IS NULL`),
    check(
      'chk_coach_grants_scope',
      sql`${t.scope} IN ('profile_and_truth_read', 'specific_document_read')`,
    ),
    check('chk_coach_grants_distinct', sql`${t.candidateId} <> ${t.coachId}`),
  ],
);

export const orgCohortMetricsSnapshots = pgTable(
  'org_cohort_metrics_snapshots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => orgs.id, { onDelete: 'cascade' }),
    cohortId: uuid('cohort_id')
      .notNull()
      .references(() => orgCohorts.id, { onDelete: 'cascade' }),
    snapshotWindow: text('snapshot_window').$type<SnapshotWindow>().notNull(),
    activeCandidatesRounded: integer('active_candidates_rounded').notNull(),
    applicationsRounded: integer('applications_rounded').notNull().default(0),
    interviewsRounded: integer('interviews_rounded').notNull().default(0),
    offersRounded: integer('offers_rounded').notNull().default(0),
    interviewConversionPct: integer('interview_conversion_pct'),
    rawMemberCountInternal: integer('raw_member_count_internal').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_cohort_snapshots_latest').on(t.orgId, t.cohortId, t.publishedAt.desc()),
    check('chk_cohort_snap_window', sql`${t.snapshotWindow} IN ('daily', 'weekly')`),
    check('chk_cohort_snap_k', sql`${t.activeCandidatesRounded} >= 5`),
  ],
);
