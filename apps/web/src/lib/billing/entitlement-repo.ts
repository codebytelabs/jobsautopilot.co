import {
  entitlements,
  entitlementUsage,
  profileLoops,
  profiles,
  withTenantContext,
  type TenantTransaction,
} from '@ja/db';
import { and, eq, gte } from '../../../../../packages/db/node_modules/drizzle-orm';
import {
  DEDUP_WINDOW_MS,
  getBillingStore,
  getEntitlement,
  getOrInitUserExtras,
  hasRecentDownloadInStore,
  type EntitlementStore,
} from './entitlements';
import {
  fromDbPlan,
  type EntitlementPatch,
  type EntitlementRecord,
  type EntitlementRepo,
  type ServiceOptions,
} from './entitlement-types';
import { getPlan } from './plans';

async function pgLockAndLoad(tx: TenantTransaction, userId: string): Promise<EntitlementRecord> {
  await tx.insert(entitlements).values({ userId }).onConflictDoNothing();
  const [row] = await tx.select().from(entitlements).where(eq(entitlements.userId, userId)).for('update');
  const loops = await tx.select({ id: profileLoops.id }).from(profileLoops).where(eq(profileLoops.userId, userId));
  const prof = await tx.select({ jsonResume: profiles.jsonResume }).from(profiles).where(eq(profiles.userId, userId)).limit(1);
  const ws = prof[0]?.jsonResume?.['autopilotWorkspace'] as { loops?: unknown[] } | undefined;
  const wsLoops = Array.isArray(ws?.loops) ? ws.loops.length : 0;
  const planId = fromDbPlan(row?.plan ?? 'aim_free');
  const plan = getPlan(planId);
  return {
    userId,
    planId,
    active: true,
    expiresAt: row?.validTo ? row.validTo.toISOString() : null,
    purchasedAt: row?.validFrom ? row.validFrom.toISOString() : null,
    autoRenew: row?.autoRenew ?? false,
    paused: false,
    provider: row?.stripeCustomerId ? 'stripe' : row?.razorpayCustomerId ? 'razorpay' : null,
    subscriptionId: null,
    downloadsUsed: row?.downloadsUsed ?? 0,
    downloadsLimit: row?.downloadsLimit ?? plan.downloadsLimit,
    roleProfilesUsed: Math.max(loops.length, wsLoops),
    roleProfilesLimit: row?.roleProfilesLimit ?? plan.roleProfilesLimit,
    activeLoopsLimit: row?.activeLoopsLimit ?? plan.activeLoopsLimit,
    trialStartedAt: row?.trialStartedAt ? row.trialStartedAt.toISOString() : null,
    trialEndsAt: row?.trialEndsAt ? row.trialEndsAt.toISOString() : null,
    aiNormalizeUsed: row?.aiNormalizeUsed ?? 0,
    aiPolishUsed: row?.aiPolishUsed ?? 0,
    tailoredCvsUsed: row?.used.tailored_cvs ?? 0,
    tailoredCvsLimit: row?.quotas.tailored_cvs ?? plan.tailoredCvsPerMonth,
  };
}

async function pgSaveUpdates(tx: TenantTransaction, userId: string, patch: EntitlementPatch): Promise<void> {
  const setValues: Record<string, unknown> = { updatedAt: new Date() };
  if (patch.downloadsUsed !== undefined) setValues['downloadsUsed'] = patch.downloadsUsed;
  if (patch.aiNormalizeUsed !== undefined) setValues['aiNormalizeUsed'] = patch.aiNormalizeUsed;
  if (patch.aiPolishUsed !== undefined) setValues['aiPolishUsed'] = patch.aiPolishUsed;
  if (patch.trialStartedAt !== undefined) setValues['trialStartedAt'] = patch.trialStartedAt ? new Date(patch.trialStartedAt) : null;
  if (patch.trialEndsAt !== undefined) setValues['trialEndsAt'] = patch.trialEndsAt ? new Date(patch.trialEndsAt) : null;
  await tx.update(entitlements).set(setValues).where(eq(entitlements.userId, userId));
}

function createPgRepo(tx: TenantTransaction): EntitlementRepo {
  return {
    lockAndLoad: (userId) => pgLockAndLoad(tx, userId),
    async hasRecentDownload(userId, kind, sha256, cutoff) {
      const rows = await tx.select({ id: entitlementUsage.id }).from(entitlementUsage)
        .where(and(eq(entitlementUsage.userId, userId), eq(entitlementUsage.eventKind, kind), eq(entitlementUsage.artifactSha256, sha256), gte(entitlementUsage.createdAt, cutoff))).limit(1);
      return rows.length > 0;
    },
    async hasReconciledAnon(userId, anonId) {
      const rows = await tx.select({ id: entitlementUsage.id }).from(entitlementUsage)
        .where(and(eq(entitlementUsage.userId, userId), eq(entitlementUsage.anonKey, anonId))).limit(1);
      return rows.length > 0;
    },
    saveUpdates: (userId, patch) => pgSaveUpdates(tx, userId, patch),
    async recordUsage(entry, now) {
      await tx.insert(entitlementUsage).values({
        userId: entry.userId, anonKey: entry.anonKey, eventKind: entry.eventKind,
        artifactSha256: entry.artifactSha256, loopId: entry.loopId, format: entry.format,
        costMicros: entry.costMicros ?? 0, createdAt: now,
      });
    },
  };
}

function storeLockAndLoad(store: EntitlementStore, userId: string): EntitlementRecord {
  const state = getEntitlement(store, userId);
  const ex = getOrInitUserExtras(store, userId, state.planId);
  return {
    userId, planId: state.planId, active: state.active, expiresAt: state.expiresAt,
    purchasedAt: state.purchasedAt, autoRenew: !getPlan(state.planId).neverAutoRenew,
    paused: state.paused, provider: state.provider, subscriptionId: state.subscriptionId,
    downloadsUsed: ex.downloadsUsed, downloadsLimit: ex.downloadsLimit,
    roleProfilesUsed: ex.roleProfilesUsed, roleProfilesLimit: ex.roleProfilesLimit,
    activeLoopsLimit: ex.activeLoopsLimit, trialStartedAt: ex.trialStartedAt,
    trialEndsAt: ex.trialEndsAt, aiNormalizeUsed: ex.aiNormalizeUsed,
    aiPolishUsed: ex.aiPolishUsed, tailoredCvsUsed: state.tailoredCvsUsed,
    tailoredCvsLimit: state.tailoredCvsLimit,
  };
}

function storeSaveUpdates(store: EntitlementStore, userId: string, patch: EntitlementPatch): void {
  const state = getEntitlement(store, userId);
  const prev = getOrInitUserExtras(store, userId, state.planId);
  const toIso = (v: Date | string | null | undefined) => (v instanceof Date ? v.toISOString() : v);
  store.extrasByUser.set(userId, {
    ...prev,
    ...(patch.downloadsUsed !== undefined ? { downloadsUsed: patch.downloadsUsed } : {}),
    ...(patch.aiNormalizeUsed !== undefined ? { aiNormalizeUsed: patch.aiNormalizeUsed } : {}),
    ...(patch.aiPolishUsed !== undefined ? { aiPolishUsed: patch.aiPolishUsed } : {}),
    ...(patch.roleProfilesUsed !== undefined ? { roleProfilesUsed: patch.roleProfilesUsed } : {}),
    ...(patch.trialStartedAt !== undefined ? { trialStartedAt: toIso(patch.trialStartedAt) ?? null } : {}),
    ...(patch.trialEndsAt !== undefined ? { trialEndsAt: toIso(patch.trialEndsAt) ?? null } : {}),
  });
}

function createStoreRepo(store: EntitlementStore): EntitlementRepo {
  return {
    lockAndLoad: async (userId) => storeLockAndLoad(store, userId),
    hasRecentDownload: async (userId, kind, sha256, cutoff) =>
      hasRecentDownloadInStore(store, userId, kind, sha256, new Date(cutoff.getTime() + DEDUP_WINDOW_MS)),
    hasReconciledAnon: async (userId, anonId) => store.reconciledAnonIds.has(`${userId}:${anonId}`),
    saveUpdates: async (userId, patch) => { storeSaveUpdates(store, userId, patch); },
    async recordUsage(entry, now) {
      store.usageLedger.push({
        id: `use_${store.usageLedger.length + 1}`, userId: entry.userId, anonKey: entry.anonKey,
        eventKind: entry.eventKind, artifactSha256: entry.artifactSha256, loopId: entry.loopId,
        format: entry.format, createdAt: now.toISOString(),
      });
      if (entry.anonKey) store.reconciledAnonIds.add(`${entry.userId}:${entry.anonKey}`);
    },
  };
}

export async function runWithRepo<T>(
  userId: string,
  options: ServiceOptions | undefined,
  fn: (repo: EntitlementRepo) => Promise<T>,
): Promise<T> {
  if (!options?.store && (options?.db || process.env['DATABASE_URL'])) {
    return withTenantContext(userId, (tx) => fn(createPgRepo(tx)), options?.db);
  }
  return fn(createStoreRepo(options?.store ?? getBillingStore()));
}
