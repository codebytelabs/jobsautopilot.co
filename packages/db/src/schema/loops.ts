import type { AutopilotMode, StretchMode } from '@ja/core/types';
import { sql } from 'drizzle-orm';
import {
  boolean,
  char,
  check,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { workModeTypeEnum } from './enums';

export const profileLoops = pgTable(
  'profile_loops',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    roleTitles: text('role_titles')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    targetCountries: text('target_countries')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    workModes: workModeTypeEnum('work_modes')
      .array()
      .notNull()
      .default(sql`ARRAY['remote', 'hybrid']::work_mode_type[]`),
    minSalaryUsd: integer('min_salary_usd').notNull().default(0),
    currency: char('currency', { length: 3 }).notNull().default('USD'),
    stretchMode: text('stretch_mode').$type<StretchMode>().notNull().default('smart_restitch'),
    autopilotMode: text('autopilot_mode')
      .$type<AutopilotMode>()
      .notNull()
      .default('full_autopilot'),
    dreamThreshold: smallint('dream_threshold').notNull().default(92),
    dailyLimit: smallint('daily_limit').notNull().default(10),
    visaSponsorshipNeeded: boolean('visa_sponsorship_needed').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    highlightedSkills: text('highlighted_skills')
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    accentAngle: text('accent_angle').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_profile_loops_user_active').on(t.userId, t.isActive),
    check('chk_profile_loops_name', sql`length(trim(${t.name})) > 0`),
    check(
      'chk_profile_loops_stretch',
      sql`${t.stretchMode} IN ('strict', 'smart_restitch', 'stretch_pivot')`,
    ),
    check(
      'chk_profile_loops_mode',
      sql`${t.autopilotMode} IN ('full_autopilot', 'dream_review', 'copilot')`,
    ),
    check('chk_profile_loops_threshold', sql`${t.dreamThreshold} BETWEEN 75 AND 99`),
    check('chk_profile_loops_daily_limit', sql`${t.dailyLimit} BETWEEN 1 AND 30`),
  ],
);
