import { entitlements, purchases, withTenantContext } from '@ja/db';
import { eq } from '../../../../../packages/db/node_modules/drizzle-orm';
import { verifyInternalEngineJwt } from '../auth/jwt';
import { authorizationBearer, hasSessionCookie } from '../auth/request-guard';
import { getAuth } from '../auth/server';
import { runWithRepo } from './entitlement-repo';
import {
  buildQuotaError,
  toDbPlan,
  toEntitlementState,
  toSnapshot,
  type EntitlementSnapshot,
  type QuotaExceededBody,
  type ServiceOptions,
} from './entitlement-types';
import {
  applyWebhook,
  cancelSubscription,
  DEDUP_WINDOW_MS,
  evaluateRefund,
  getBillingStore,
  setSubscriptionPaused,
  TRIAL_DURATION_MS,
  type AiQuotaKind,
  type ApplyWebhookResult,
  type DownloadKind,
  type ExportFormat,
  type RefundEvaluation,
  type WebhookEntitlementEvent,
} from './entitlements';
import { getPlan } from './plans';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY_MS = 24 * 60 * 60 * 1000;

export type { EntitlementSnapshot, QuotaExceededBody, ServiceOptions };
export { cancelSubscription, evaluateRefund, setSubscriptionPaused, toEntitlementState, type RefundEvaluation };

export type QuotaGateResult =
  | { allowed: true; snapshot: EntitlementSnapshot | null }
  | { allowed: false; status: 402; errorBody: QuotaExceededBody };

export async function getEntitlementStatus(
  userId: string,
  options?: ServiceOptions & { now?: Date },
): Promise<EntitlementSnapshot> {
  const now = options?.now ?? new Date();
  return runWithRepo(userId, options, async (repo) => toSnapshot(await repo.lockAndLoad(userId), now));
}

export async function consumeDownloadQuota(
  input: { userId: string; kind: DownloadKind; format: ExportFormat; artifactSha256: string; loopId?: string | null; now?: Date },
  options?: ServiceOptions,
): Promise<{ allowed: true; deduped: boolean; snapshot: EntitlementSnapshot } | { allowed: false; status: 402; errorBody: QuotaExceededBody; snapshot: EntitlementSnapshot }> {
  const now = input.now ?? new Date();
  return runWithRepo(input.userId, options, async (repo) => {
    const rec = await repo.lockAndLoad(input.userId);
    const snap = toSnapshot(rec, now);
    const cutoff = new Date(now.getTime() - DEDUP_WINDOW_MS);
    if (await repo.hasRecentDownload(input.userId, input.kind, input.artifactSha256, cutoff)) {
      return { allowed: true, deduped: true, snapshot: snap };
    }
    if (snap.downloadsUsed >= snap.downloadsLimit) {
      const errorBody = buildQuotaError('DOWNLOAD_QUOTA_EXCEEDED', 'QUOTA_EXCEEDED', { used: snap.downloadsUsed, limit: snap.downloadsLimit });
      return { allowed: false, status: 402, errorBody, snapshot: snap };
    }
    const nextUsed = rec.downloadsUsed + 1;
    await repo.saveUpdates(input.userId, { downloadsUsed: nextUsed });
    await repo.recordUsage({ userId: input.userId, anonKey: null, eventKind: input.kind, artifactSha256: input.artifactSha256, loopId: input.loopId ?? null, format: input.format }, now);
    return { allowed: true, deduped: false, snapshot: toSnapshot({ ...rec, downloadsUsed: nextUsed }, now) };
  });
}

export async function consumeAiQuota(
  input: { userId: string; kind: AiQuotaKind; costMicros?: number; now?: Date },
  options?: ServiceOptions,
): Promise<{ allowed: true; remaining: number; limit: number; used: number; snapshot: EntitlementSnapshot } | { allowed: false; status: 402; errorBody: QuotaExceededBody; snapshot: EntitlementSnapshot }> {
  const now = input.now ?? new Date();
  return runWithRepo(input.userId, options, async (repo) => {
    const rec = await repo.lockAndLoad(input.userId);
    const snap = toSnapshot(rec, now);
    const isNorm = input.kind === 'cv_normalize';
    const used = isNorm ? snap.aiNormalizeUsed : snap.aiPolishUsed;
    const limit = isNorm ? snap.aiNormalizeLimit : snap.aiPolishLimit;
    if (used >= limit) {
      return { allowed: false, status: 402, errorBody: buildQuotaError('AI_QUOTA_EXCEEDED', 'QUOTA_EXCEEDED', { used, limit }), snapshot: snap };
    }
    const nextUsed = used + 1;
    await repo.saveUpdates(input.userId, isNorm ? { aiNormalizeUsed: nextUsed } : { aiPolishUsed: nextUsed });
    await repo.recordUsage({ userId: input.userId, anonKey: null, eventKind: input.kind, artifactSha256: null, loopId: null, format: null, costMicros: input.costMicros ?? 0 }, now);
    const nextSnap = toSnapshot({ ...rec, ...(isNorm ? { aiNormalizeUsed: nextUsed } : { aiPolishUsed: nextUsed }) }, now);
    return { allowed: true, remaining: Math.max(0, limit - nextUsed), limit, used: nextUsed, snapshot: nextSnap };
  });
}

export async function reconcileGuestDownloads(
  input: { userId: string; anonId: string; usedCount: number; artifactSha256?: string | null; now?: Date },
  options?: ServiceOptions,
): Promise<{ reconciled: boolean; alreadyReconciled: boolean; addedCount: number; snapshot: EntitlementSnapshot }> {
  const now = input.now ?? new Date();
  return runWithRepo(input.userId, options, async (repo) => {
    const rec = await repo.lockAndLoad(input.userId);
    if (await repo.hasReconciledAnon(input.userId, input.anonId)) {
      return { reconciled: false, alreadyReconciled: true, addedCount: 0, snapshot: toSnapshot(rec, now) };
    }
    if (input.usedCount <= 0) return { reconciled: false, alreadyReconciled: false, addedCount: 0, snapshot: toSnapshot(rec, now) };
    const snap = toSnapshot(rec, now);
    const nextUsed = Math.min(snap.downloadsLimit, rec.downloadsUsed + input.usedCount);
    const addedCount = Math.max(0, nextUsed - rec.downloadsUsed);
    await repo.saveUpdates(input.userId, { downloadsUsed: nextUsed });
    await repo.recordUsage({ userId: input.userId, anonKey: input.anonId, eventKind: 'cv_download', artifactSha256: input.artifactSha256 ?? null, loopId: null, format: 'guest_reconcile' }, now);
    return { reconciled: true, alreadyReconciled: false, addedCount, snapshot: toSnapshot({ ...rec, downloadsUsed: nextUsed }, now) };
  });
}

export async function assertProfileLimit(
  input: { userId: string | null; roleProfilesCount: number; now?: Date },
  options?: ServiceOptions,
): Promise<QuotaGateResult> {
  const now = input.now ?? new Date();
  if (!input.userId) {
    const limit = getPlan('aim_free').roleProfilesLimit;
    if (input.roleProfilesCount > limit) {
      return { allowed: false, status: 402, errorBody: buildQuotaError('ROLE_PROFILE_LIMIT_EXCEEDED', 'QUOTA_EXCEEDED', { ok: false, used: input.roleProfilesCount, limit }) };
    }
    return { allowed: true, snapshot: null };
  }
  const userId = input.userId;
  return runWithRepo(userId, options, async (repo) => {
    const rec = await repo.lockAndLoad(userId);
    const snap = toSnapshot(rec, now);
    if (input.roleProfilesCount > snap.roleProfilesLimit) {
      return { allowed: false, status: 402, errorBody: buildQuotaError('ROLE_PROFILE_LIMIT_EXCEEDED', 'QUOTA_EXCEEDED', { ok: false, used: input.roleProfilesCount, limit: snap.roleProfilesLimit }) };
    }
    await repo.saveUpdates(userId, { roleProfilesUsed: input.roleProfilesCount });
    return { allowed: true, snapshot: toSnapshot({ ...rec, roleProfilesUsed: input.roleProfilesCount }, now) };
  });
}

export async function assertAutopilotEligible(
  input: { userId: string | null; activeLoopsCount: number; masterAutopilotEnabled: boolean; now?: Date },
  options?: ServiceOptions,
): Promise<QuotaGateResult> {
  const now = input.now ?? new Date();
  if (!input.userId) {
    const limit = getPlan('aim_free').activeLoopsLimit;
    if (input.masterAutopilotEnabled && input.activeLoopsCount > limit) {
      return { allowed: false, status: 402, errorBody: buildQuotaError('ACTIVE_LOOP_LIMIT_EXCEEDED', 'QUOTA_EXCEEDED', { ok: false, used: input.activeLoopsCount, limit }) };
    }
    return { allowed: true, snapshot: null };
  }
  const userId = input.userId;
  return runWithRepo(userId, options, async (repo) => {
    const rec = await repo.lockAndLoad(userId);
    const snap = toSnapshot(rec, now);
    if (input.masterAutopilotEnabled && input.activeLoopsCount > snap.activeLoopsLimit) {
      return { allowed: false, status: 402, errorBody: buildQuotaError('ACTIVE_LOOP_LIMIT_EXCEEDED', 'QUOTA_EXCEEDED', { ok: false, used: input.activeLoopsCount, limit: snap.activeLoopsLimit }) };
    }
    if (!input.masterAutopilotEnabled || getPlan(snap.planId).autopilotTrialDays === null) {
      return { allowed: true, snapshot: snap };
    }
    if (!rec.trialStartedAt) {
      const trialEnd = new Date(now.getTime() + TRIAL_DURATION_MS);
      await repo.saveUpdates(userId, { trialStartedAt: now, trialEndsAt: trialEnd });
      return { allowed: true, snapshot: toSnapshot({ ...rec, trialStartedAt: now.toISOString(), trialEndsAt: trialEnd.toISOString() }, now) };
    }
    const trialEndsAt = rec.trialEndsAt ?? new Date(new Date(rec.trialStartedAt).getTime() + TRIAL_DURATION_MS).toISOString();
    if (now.getTime() >= new Date(trialEndsAt).getTime()) {
      return { allowed: false, status: 402, errorBody: buildQuotaError('AUTOPILOT_TRIAL_EXPIRED', 'TRIAL_EXPIRED', { ok: false, trialStartedAt: rec.trialStartedAt, trialEndsAt }) };
    }
    return { allowed: true, snapshot: snap };
  });
}

export async function enforceAutopilotQuota(
  input: { userId: string | null; roleProfilesCount: number; activeLoopsCount: number; masterAutopilotEnabled: boolean; now?: Date },
  options?: ServiceOptions,
): Promise<QuotaGateResult> {
  const profileGate = await assertProfileLimit(input, options);
  if (!profileGate.allowed) return profileGate;
  return assertAutopilotEligible(input, options);
}

export async function applyBillingWebhookEvent(event: WebhookEntitlementEvent, options?: ServiceOptions): Promise<ApplyWebhookResult> {
  if (options?.store || (!options?.db && !process.env['DATABASE_URL'])) {
    return applyWebhook(options?.store ?? getBillingStore(), event);
  }
  const plan = getPlan(event.planId);
  const validFrom = new Date(event.purchasedAt);
  const validTo = plan.durationDays === null ? null : new Date(validFrom.getTime() + plan.durationDays * DAY_MS);
  const dbPlan = toDbPlan(event.planId);
  return withTenantContext(event.userId, async (tx) => {
    const existing = await tx.select({ id: purchases.id }).from(purchases).where(eq(purchases.providerEventId, event.providerEventId)).limit(1);
    if (existing.length > 0) return { ok: true, applied: false, reason: 'duplicate' } as const;
    await tx.insert(purchases).values({
      userId: event.userId,
      provider: event.provider === 'razorpay' ? 'razorpay_upi' : 'stripe',
      providerEventId: event.providerEventId,
      providerPaymentId: event.subscriptionId ?? event.providerEventId,
      plan: dbPlan,
      amountMinor: event.provider === 'razorpay' ? (plan.priceInrPaise ?? 0) : plan.priceUsdCents,
      currency: event.provider === 'razorpay' ? 'INR' : 'USD',
      status: 'succeeded',
    });
    await tx.insert(entitlements).values({
      userId: event.userId, plan: dbPlan, autoRenew: !plan.neverAutoRenew, validFrom, validTo,
      downloadsUsed: 0, downloadsLimit: plan.downloadsLimit, roleProfilesLimit: plan.roleProfilesLimit,
      activeLoopsLimit: plan.activeLoopsLimit, aiNormalizeUsed: 0, aiPolishUsed: 0,
    }).onConflictDoUpdate({
      target: entitlements.userId,
      set: {
        plan: dbPlan, autoRenew: !plan.neverAutoRenew, validFrom, validTo,
        downloadsUsed: 0, downloadsLimit: plan.downloadsLimit, roleProfilesLimit: plan.roleProfilesLimit,
        activeLoopsLimit: plan.activeLoopsLimit, aiNormalizeUsed: 0, aiPolishUsed: 0, updatedAt: new Date(),
      },
    });
    const snap = await getEntitlementStatus(event.userId, options?.db ? { db: options.db } : undefined);
    return { ok: true, applied: true, entitlement: toEntitlementState(snap) } as const;
  }, options?.db);
}

export async function resolveOptionalUserId(req: Request): Promise<string | null> {
  const bearer = authorizationBearer(req.headers.get('authorization'));
  if (bearer) return verifyInternalEngineJwt(bearer)?.userId ?? null;
  if (!process.env['DATABASE_URL'] || !hasSessionCookie(req.headers.get('cookie'))) return null;
  try {
    const session = await getAuth().api.getSession({ headers: req.headers });
    const userId = session?.user.id;
    return userId && UUID_RE.test(userId) ? userId : null;
  } catch {
    return null;
  }
}
