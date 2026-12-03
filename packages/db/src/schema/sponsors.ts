import { sql } from 'drizzle-orm';
import {
  boolean,
  char,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
  vector,
} from 'drizzle-orm/pg-core';
import { citext } from './enums';

export type SkillSourceStandard = 'ESCO' | 'ONET' | 'CUSTOM';
export type SponsorRegistrySource =
  | 'UK_HOME_OFFICE'
  | 'US_USCIS_H1B'
  | 'US_DOL_OFLC_LCA'
  | 'NL_IND_KVK'
  | 'CA_ESDC_LMIA'
  | 'IE_DETE_PERMITS'
  | 'AU_HOME_AFFAIRS_FOI'
  | 'AU_ABF_SANCTIONED'
  | 'AU_S140GD_LIVE';
export type TrackedAtsType =
  | 'greenhouse'
  | 'lever_us'
  | 'lever_eu'
  | 'ashby'
  | 'smartrecruiters'
  | 'personio'
  | 'recruitee'
  | 'workable'
  | 'workday_ext_only'
  | 'external';
export type CrawlStatus = 'active' | 'paused' | 'opt_out' | 'dead';
export type AliasMatchMethod =
  'exact_reg_id' | 'seeded_top2500' | 'trgm_verified' | 'manual_verified';

export const skillsTaxonomy = pgTable(
  'skills_taxonomy',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    canonicalName: citext('canonical_name').notNull().unique(),
    sourceStandard: text('source_standard').$type<SkillSourceStandard>().notNull(),
    externalUri: text('external_uri'),
    category: text('category').notNull(),
    aliases: text('aliases')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    embedding: vector('embedding', { dimensions: 1536 }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_skills_aliases_gin').using('gin', t.aliases),
    index('idx_skills_embedding').using('hnsw', t.embedding.op('vector_cosine_ops')),
    check('chk_skills_standard', sql`${t.sourceStandard} IN ('ESCO', 'ONET', 'CUSTOM')`),
  ],
);

export const sponsorRegistry = pgTable(
  'sponsor_registry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    countryCode: char('country_code', { length: 2 }).notNull(),
    registrySource: text('registry_source').$type<SponsorRegistrySource>().notNull(),
    legalName: text('legal_name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    externalRegId: text('external_reg_id'),
    cityOrRegion: text('city_or_region'),
    visaRoutes: text('visa_routes')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    nocOrNaicsCodes: text('noc_or_naics_codes')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    approvalCountRecent: integer('approval_count_recent'),
    denialCountRecent: integer('denial_count_recent'),
    isSanctioned: boolean('is_sanctioned').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    sourceSnapshotDate: date('source_snapshot_date').notNull(),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('uq_sponsor_registry_entity')
      .on(t.countryCode, t.registrySource, t.legalName, t.externalRegId)
      .nullsNotDistinct(),
    index('idx_sponsor_norm_trgm').using('gin', t.normalizedName.op('gin_trgm_ops')),
    index('idx_sponsor_country_active').on(t.countryCode, t.isActive, t.isSanctioned),
    index('idx_sponsor_ext_reg')
      .on(t.countryCode, t.externalRegId)
      .where(sql`${t.externalRegId} IS NOT NULL`),
    check(
      'chk_sponsor_registry_source',
      sql`${t.registrySource} IN ('UK_HOME_OFFICE', 'US_USCIS_H1B', 'US_DOL_OFLC_LCA', 'NL_IND_KVK', 'CA_ESDC_LMIA', 'IE_DETE_PERMITS', 'AU_HOME_AFFAIRS_FOI', 'AU_ABF_SANCTIONED', 'AU_S140GD_LIVE')`,
    ),
  ],
);

export const trackedEmployers = pgTable(
  'tracked_employers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    brandName: text('brand_name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    domain: citext('domain').unique(),
    hqCountryCode: char('hq_country_code', { length: 2 }),
    atsType: text('ats_type').$type<TrackedAtsType>().notNull(),
    atsSlug: text('ats_slug').notNull(),
    etag: text('etag'),
    lastModifiedHdr: text('last_modified_hdr'),
    consecutiveErrors: smallint('consecutive_errors').notNull().default(0),
    crawlStatus: text('crawl_status').$type<CrawlStatus>().notNull().default('active'),
    lastCrawledAt: timestamp('last_crawled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('uq_tracked_employers_ats').on(t.atsType, t.atsSlug),
    index('idx_tracked_employers_norm_trgm').using('gin', t.normalizedName.op('gin_trgm_ops')),
    index('idx_tracked_employers_crawl').on(t.crawlStatus, t.lastCrawledAt.asc().nullsFirst()),
    check(
      'chk_tracked_ats_type',
      sql`${t.atsType} IN ('greenhouse', 'lever_us', 'lever_eu', 'ashby', 'smartrecruiters', 'personio', 'recruitee', 'workable', 'workday_ext_only', 'external')`,
    ),
    check(
      'chk_tracked_crawl_status',
      sql`${t.crawlStatus} IN ('active', 'paused', 'opt_out', 'dead')`,
    ),
  ],
);

export const employerAliases = pgTable(
  'employer_aliases',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    employerId: uuid('employer_id')
      .notNull()
      .references(() => trackedEmployers.id, { onDelete: 'cascade' }),
    countryCode: char('country_code', { length: 2 }).notNull(),
    legalAlias: text('legal_alias').notNull(),
    normalizedAlias: text('normalized_alias').notNull(),
    externalRegId: text('external_reg_id'),
    sponsorRegistryId: uuid('sponsor_registry_id').references(() => sponsorRegistry.id, {
      onDelete: 'set null',
    }),
    matchMethod: text('match_method').$type<AliasMatchMethod>().notNull(),
    matchConfidence: numeric('match_confidence', {
      precision: 4,
      scale: 3,
      mode: 'number',
    }).notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('uq_employer_aliases_scope').on(t.employerId, t.countryCode, t.normalizedAlias),
    index('idx_employer_aliases_trgm').using('gin', t.normalizedAlias.op('gin_trgm_ops')),
    check(
      'chk_employer_aliases_method',
      sql`${t.matchMethod} IN ('exact_reg_id', 'seeded_top2500', 'trgm_verified', 'manual_verified')`,
    ),
    check('chk_employer_aliases_conf', sql`${t.matchConfidence} BETWEEN 0 AND 1`),
  ],
);
