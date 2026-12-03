import type { CountryPackId } from '@ja/core/types';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  char,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { citext } from './enums';

export type UiDensity = 'calm' | 'command';

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: citext('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    fullName: text('full_name').notNull().default(''),
    countryPack: text('country_pack').$type<CountryPackId>().notNull().default('sg_apac'),
    locale: text('locale').notNull().default('en-GB'),
    uiDensity: text('ui_density').$type<UiDensity>().notNull().default('calm'),
    inboundEmailToken: text('inbound_email_token')
      .notNull()
      .unique()
      .default(sql`encode(gen_random_bytes(12), 'hex')`),
    ageConfirmed18: boolean('age_confirmed_18').notNull().default(false),
    dataRetentionDays: integer('data_retention_days').notNull().default(90),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => [
    index('idx_users_active')
      .on(t.id)
      .where(sql`${t.deletedAt} IS NULL`),
    check(
      'chk_users_country_pack',
      sql`${t.countryPack} IN ('us', 'uk', 'de_dach', 'nl_eu', 'sg_apac', 'au', 'in', 'gulf_mena')`,
    ),
    check('chk_users_ui_density', sql`${t.uiDensity} IN ('calm', 'command')`),
    check('chk_users_retention_days', sql`${t.dataRetentionDays} BETWEEN 30 AND 730`),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('idx_sessions_user').on(t.userId, t.expiresAt.desc())],
);

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('uq_accounts_provider_account').on(t.providerId, t.accountId),
    index('idx_accounts_user').on(t.userId),
  ],
);

export const verifications = pgTable(
  'verifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('idx_verifications_identifier').on(t.identifier, t.expiresAt.desc())],
);

export const passkeys = pgTable(
  'passkeys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name'),
    publicKey: text('public_key').notNull(),
    credentialId: text('credential_id').notNull().unique(),
    counter: bigint('counter', { mode: 'number' }).notNull().default(0),
    deviceType: text('device_type').notNull(),
    backedUp: boolean('backed_up').notNull().default(false),
    transports: text('transports'),
    aaguid: text('aaguid'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('idx_passkeys_user').on(t.userId)],
);

export const extensionPairCodes = pgTable(
  'extension_pair_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    pairCodeHash: char('pair_code_hash', { length: 64 }).notNull().unique(),
    codeChallenge: text('code_challenge').notNull(),
    codeChallengeMethod: text('code_challenge_method').notNull().default('S256'),
    deviceLabel: text('device_label').notNull().default(''),
    refreshTokenHash: char('refresh_token_hash', { length: 64 }).unique(),
    refreshExpiresAt: timestamp('refresh_expires_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true })
      .notNull()
      .default(sql`(NOW() + INTERVAL '5 minutes')`),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_ext_pair_user').on(t.userId, t.createdAt.desc()),
    index('idx_ext_pair_active_refresh')
      .on(t.refreshTokenHash)
      .where(sql`${t.refreshTokenHash} IS NOT NULL AND ${t.revokedAt} IS NULL`),
    check('chk_ext_pair_challenge_method', sql`${t.codeChallengeMethod} = 'S256'`),
  ],
);
