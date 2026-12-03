import { desc, eq } from './drizzle';
import { consents, entitlements, users, type ConsentPurpose, type TenantTransaction } from '@ja/db';

export interface AuthUserView {
  id: string;
  email: string;
  full_name: string;
  email_verified: boolean;
  age_confirmed_18: boolean;
}

export interface AuthEntitlementView {
  plan: string;
  auto_renew: boolean;
  valid_to: string | null;
  quotas: { tailored_cvs: number; screening_drafts: number; dossiers: number };
  used: { tailored_cvs: number; screening_drafts: number; dossiers: number };
}

export interface AuthSessionPayload {
  user: AuthUserView;
  entitlement: AuthEntitlementView;
  consents_missing: string[];
}

const REQUIRED_CONSENTS = [
  'core_ai_scoring_and_tailoring',
  'cross_border_llm_processing',
] as const satisfies readonly ConsentPurpose[];

const FREE_QUOTAS = { tailored_cvs: 3, screening_drafts: 10, dossiers: 1 };
const FREE_USED = { tailored_cvs: 0, screening_drafts: 0, dossiers: 0 };

export async function loadAuthSession(
  tx: TenantTransaction,
  userId: string,
): Promise<AuthSessionPayload | null> {
  const user = await loadUser(tx, userId);
  if (!user) return null;
  return {
    user,
    entitlement: await loadEntitlement(tx, userId),
    consents_missing: await loadMissingConsents(tx, userId),
  };
}

async function loadUser(tx: TenantTransaction, userId: string): Promise<AuthUserView | null> {
  const rows = await tx
    .select({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      emailVerified: users.emailVerified,
      ageConfirmed18: users.ageConfirmed18,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    full_name: row.fullName,
    email_verified: row.emailVerified,
    age_confirmed_18: row.ageConfirmed18,
  };
}

async function loadEntitlement(tx: TenantTransaction, userId: string): Promise<AuthEntitlementView> {
  const rows = await tx.select().from(entitlements).where(eq(entitlements.userId, userId)).limit(1);
  const row = rows[0];
  if (!row) {
    return { plan: 'aim_free', auto_renew: false, valid_to: null, quotas: FREE_QUOTAS, used: FREE_USED };
  }
  return {
    plan: row.plan,
    auto_renew: row.autoRenew,
    valid_to: row.validTo ? row.validTo.toISOString() : null,
    quotas: row.quotas,
    used: row.used,
  };
}

async function loadMissingConsents(tx: TenantTransaction, userId: string): Promise<string[]> {
  const rows = await tx
    .select({ purpose: consents.purpose, granted: consents.granted })
    .from(consents)
    .where(eq(consents.userId, userId))
    .orderBy(desc(consents.recordedAt))
    .limit(200);
  const latest = new Map<ConsentPurpose, boolean>();
  for (const row of rows) {
    if (!latest.has(row.purpose)) latest.set(row.purpose, row.granted);
  }
  return REQUIRED_CONSENTS.filter((purpose) => latest.get(purpose) !== true);
}
