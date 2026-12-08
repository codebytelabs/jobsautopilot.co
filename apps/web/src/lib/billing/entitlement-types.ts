import { entitlements } from '@ja/db';
import type { EntitlementUsageEventKind } from '@ja/db';
import type { AppDatabase } from '@ja/db';
import type { BillingProvider, DownloadKind, EntitlementState, EntitlementStore } from './entitlements';
import { FREE_ALTERNATIVES } from './guest-meter';
import { listUpgradeOptions, type UpgradeOptionView } from './plan-catalog';
import { getPlan, isPlanId, type PlanId } from './plans';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface EntitlementSnapshot {
  userId: string;
  plan: PlanId;
  planId: PlanId;
  active: boolean;
  expiresAt: string | null;
  purchasedAt: string | null;
  autoRenew: boolean;
  paused: boolean;
  provider: BillingProvider | null;
  subscriptionId: string | null;
  downloadsUsed: number;
  downloadsLimit: number;
  downloadsRemaining: number;
  roleProfilesUsed: number;
  roleProfilesLimit: number;
  activeLoopsLimit: number;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  trialDaysRemaining: number | null;
  aiNormalizeUsed: number;
  aiNormalizeLimit: number;
  aiNormalizeRemaining: number;
  aiPolishUsed: number;
  aiPolishLimit: number;
  aiPolishRemaining: number;
  tailoredCvsUsed: number;
  tailoredCvsLimit: number;
}

export interface QuotaExceededBody {
  ok?: false;
  error: string;
  code: 'QUOTA_EXCEEDED' | 'TRIAL_EXPIRED';
  used?: number;
  limit?: number;
  trialStartedAt?: string | null;
  trialEndsAt?: string | null;
  upgradeOptions: UpgradeOptionView[];
  freeAlternatives: readonly string[];
}

export interface ServiceOptions {
  db?: AppDatabase;
  store?: EntitlementStore;
}

export interface EntitlementRecord {
  userId: string;
  planId: PlanId;
  active: boolean;
  expiresAt: string | null;
  purchasedAt: string | null;
  autoRenew: boolean;
  paused: boolean;
  provider: BillingProvider | null;
  subscriptionId: string | null;
  downloadsUsed: number;
  downloadsLimit: number;
  roleProfilesUsed: number;
  roleProfilesLimit: number;
  activeLoopsLimit: number;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  aiNormalizeUsed: number;
  aiPolishUsed: number;
  tailoredCvsUsed: number;
  tailoredCvsLimit: number;
}

export interface EntitlementPatch {
  downloadsUsed?: number;
  aiNormalizeUsed?: number;
  aiPolishUsed?: number;
  trialStartedAt?: Date | string | null;
  trialEndsAt?: Date | string | null;
  roleProfilesUsed?: number;
}

export interface UsageInsert {
  userId: string;
  anonKey: string | null;
  eventKind: EntitlementUsageEventKind;
  artifactSha256: string | null;
  loopId: string | null;
  format: string | null;
  costMicros?: number;
}

export interface EntitlementRepo {
  lockAndLoad(userId: string): Promise<EntitlementRecord>;
  hasRecentDownload(userId: string, kind: DownloadKind, sha256: string, cutoff: Date): Promise<boolean>;
  hasReconciledAnon(userId: string, anonId: string): Promise<boolean>;
  saveUpdates(userId: string, patch: EntitlementPatch): Promise<void>;
  recordUsage(entry: UsageInsert, now: Date): Promise<void>;
}

export type DbPlanColumn = NonNullable<typeof entitlements.$inferInsert.plan>;

export function fromDbPlan(raw: string): PlanId {
  if (raw === 'career_radar_mo' || raw === 'career_radar_yr') return 'career_radar';
  if (raw === 'cohort_seat') return 'pro_monthly';
  return isPlanId(raw) ? raw : 'aim_free';
}

export function toDbPlan(planId: PlanId): DbPlanColumn {
  return planId === 'career_radar' ? 'career_radar_mo' : planId;
}

function effectivePlan(rec: EntitlementRecord, now: Date): PlanId {
  if (rec.planId === 'aim_free') return 'aim_free';
  if (!rec.autoRenew && rec.expiresAt && new Date(rec.expiresAt).getTime() <= now.getTime()) {
    return 'aim_free';
  }
  return rec.planId;
}

function computeTrialDaysRemaining(rec: EntitlementRecord, planId: PlanId, now: Date): number | null {
  const trialDays = getPlan(planId).autopilotTrialDays;
  if (trialDays === null) return null;
  if (!rec.trialEndsAt) return trialDays;
  return Math.max(0, Math.ceil((new Date(rec.trialEndsAt).getTime() - now.getTime()) / DAY_MS));
}

export function toSnapshot(rec: EntitlementRecord, now: Date): EntitlementSnapshot {
  const planId = effectivePlan(rec, now);
  const plan = getPlan(planId);
  const samePlan = planId === rec.planId;
  const downloadsLimit = samePlan ? rec.downloadsLimit : plan.downloadsLimit;
  return {
    userId: rec.userId,
    plan: planId,
    planId,
    active: rec.active,
    expiresAt: samePlan ? rec.expiresAt : null,
    purchasedAt: rec.purchasedAt,
    autoRenew: rec.autoRenew,
    paused: rec.paused,
    provider: rec.provider,
    subscriptionId: rec.subscriptionId,
    downloadsUsed: rec.downloadsUsed,
    downloadsLimit,
    downloadsRemaining: Math.max(0, downloadsLimit - rec.downloadsUsed),
    roleProfilesUsed: rec.roleProfilesUsed,
    roleProfilesLimit: samePlan ? rec.roleProfilesLimit : plan.roleProfilesLimit,
    activeLoopsLimit: samePlan ? rec.activeLoopsLimit : plan.activeLoopsLimit,
    trialStartedAt: rec.trialStartedAt,
    trialEndsAt: rec.trialEndsAt,
    trialDaysRemaining: computeTrialDaysRemaining(rec, planId, now),
    aiNormalizeUsed: rec.aiNormalizeUsed,
    aiNormalizeLimit: plan.aiNormalizeLimit,
    aiNormalizeRemaining: Math.max(0, plan.aiNormalizeLimit - rec.aiNormalizeUsed),
    aiPolishUsed: rec.aiPolishUsed,
    aiPolishLimit: plan.aiPolishLimit,
    aiPolishRemaining: Math.max(0, plan.aiPolishLimit - rec.aiPolishUsed),
    tailoredCvsUsed: rec.tailoredCvsUsed,
    tailoredCvsLimit: rec.tailoredCvsLimit,
  };
}

export function toEntitlementState(snap: EntitlementSnapshot): EntitlementState {
  return {
    userId: snap.userId,
    planId: snap.planId,
    active: snap.active,
    expiresAt: snap.expiresAt,
    purchasedAt: snap.purchasedAt,
    tailoredCvsUsed: snap.tailoredCvsUsed,
    tailoredCvsLimit: snap.tailoredCvsLimit,
    provider: snap.provider,
    subscriptionId: snap.subscriptionId,
    paused: snap.paused,
    downloadsUsed: snap.downloadsUsed,
    downloadsLimit: snap.downloadsLimit,
    roleProfilesLimit: snap.roleProfilesLimit,
    activeLoopsLimit: snap.activeLoopsLimit,
    trialStartedAt: snap.trialStartedAt,
    trialEndsAt: snap.trialEndsAt,
  };
}

export function buildQuotaError(
  error: string,
  code: 'QUOTA_EXCEEDED' | 'TRIAL_EXPIRED',
  extra: Partial<QuotaExceededBody>,
): QuotaExceededBody {
  return {
    error,
    code,
    ...extra,
    upgradeOptions: listUpgradeOptions(),
    freeAlternatives: [...FREE_ALTERNATIVES],
  };
}
