import { eq } from './drizzle';
import { userPreferences, type TenantTransaction } from '@ja/db';
import { UserPreferencesSchema, type UserPreferences } from '@ja/core/types';

export interface PreferenceRescoreIntent {
  event: 'preferences.updated';
  userId: string;
  requestId: string;
}

type PreferenceRow = typeof userPreferences.$inferSelect;
type PreferenceInsert = typeof userPreferences.$inferInsert;

export function enqueuePreferenceRescore(userId: string, requestId: string): PreferenceRescoreIntent {
  return { event: 'preferences.updated', userId, requestId };
}

export async function readPreferences(
  tx: TenantTransaction,
  userId: string,
): Promise<UserPreferences | null> {
  const rows = await tx.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
  const row = rows[0];
  return row ? toApi(row) : null;
}

export async function writePreferences(
  tx: TenantTransaction,
  userId: string,
  prefs: UserPreferences,
): Promise<UserPreferences> {
  const values = toWrite(userId, prefs);
  await tx.insert(userPreferences).values(values).onConflictDoUpdate({
    target: userPreferences.userId,
    set: withoutUserId(values),
  });
  return prefs;
}

function toApi(row: PreferenceRow): UserPreferences {
  return UserPreferencesSchema.parse({
    target_roles: row.targetRoles,
    target_countries: row.targetCountries,
    target_cities: row.targetCities,
    work_modes: row.workModes,
    career_switch_ok: row.careerSwitchOk,
    salary_floor_minor: row.salaryFloorMinor,
    salary_target_minor: row.salaryTargetMinor,
    salary_currency: currency(row.salaryCurrency),
    salary_period: salaryPeriod(row.salaryPeriod),
    notice_period_days: row.noticePeriodDays,
    avoid_companies: row.avoidCompanies,
    avoid_industries: row.avoidIndustries,
    required_languages: row.requiredLanguages,
    opt_in_protected: row.optInProtected,
    max_apps_per_day: row.maxAppsPerDay,
    max_apps_co_30d: row.maxAppsCo30d,
    shortcuts_enabled: row.shortcutsEnabled,
  });
}

function toWrite(userId: string, prefs: UserPreferences): PreferenceInsert {
  return {
    userId,
    targetRoles: [...prefs.target_roles],
    targetCountries: prefs.target_countries,
    targetCities: [...prefs.target_cities],
    workModes: [...prefs.work_modes],
    careerSwitchOk: prefs.career_switch_ok,
    salaryFloorMinor: prefs.salary_floor_minor,
    salaryTargetMinor: prefs.salary_target_minor,
    salaryCurrency: prefs.salary_currency,
    salaryPeriod: prefs.salary_period,
    noticePeriodDays: prefs.notice_period_days,
    avoidCompanies: [...prefs.avoid_companies],
    avoidIndustries: [...prefs.avoid_industries],
    requiredLanguages: prefs.required_languages,
    optInProtected: prefs.opt_in_protected,
    maxAppsPerDay: prefs.max_apps_per_day,
    maxAppsCo30d: prefs.max_apps_co_30d,
    shortcutsEnabled: prefs.shortcuts_enabled,
    updatedAt: new Date(),
  };
}

function withoutUserId(values: PreferenceInsert): Omit<PreferenceInsert, 'userId'> {
  const { userId, ...patch } = values;
  void userId;
  return patch;
}

function currency(value: string | null): string {
  const trimmed = (value ?? 'SGD').trim();
  return trimmed.length === 3 ? trimmed : 'SGD';
}

function salaryPeriod(value: string | null): 'year' | 'month' | 'hour' {
  if (value === 'year' || value === 'month' || value === 'hour') return value;
  return 'month';
}
