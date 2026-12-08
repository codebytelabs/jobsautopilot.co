import type { EntitlementUsageEventKind } from '@ja/db';
import { getPlan, type PlanId } from './plans';

export type BillingProvider = 'stripe' | 'razorpay';
export type DownloadKind = 'cv_download' | 'cover_download' | 'source_export';
export type AiQuotaKind = 'cv_normalize' | 'cv_bullet_polish';
export type ExportFormat = 'pdf' | 'docx' | 'tex' | 'yaml';

export type EntitlementState = {
  userId: string;
  planId: PlanId;
  active: boolean;
  expiresAt: string | null;
  purchasedAt: string | null;
  tailoredCvsUsed: number;
  tailoredCvsLimit: number;
  provider: BillingProvider | null;
  subscriptionId: string | null;
  paused: boolean;
  downloadsUsed?: number;
  downloadsLimit?: number;
  roleProfilesLimit?: number;
  activeLoopsLimit?: number;
  trialStartedAt?: string | null;
  trialEndsAt?: string | null;
};

export interface UsageLedgerEntry {
  id: string;
  userId: string;
  anonKey: string | null;
  eventKind: EntitlementUsageEventKind;
  artifactSha256: string | null;
  loopId: string | null;
  format: string | null;
  createdAt: string;
}

export interface UserQuotaExtras {
  downloadsUsed: number;
  downloadsLimit: number;
  roleProfilesUsed: number;
  roleProfilesLimit: number;
  activeLoopsLimit: number;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  aiNormalizeUsed: number;
  aiPolishUsed: number;
}

export type EntitlementStore = {
  processedEvents: Set<string>;
  byUser: Map<string, EntitlementState>;
  refundTickets: RefundTicket[];
  extrasByUser: Map<string, UserQuotaExtras>;
  usageLedger: UsageLedgerEntry[];
  reconciledAnonIds: Set<string>;
};

export type RefundTicket = { id: string; userId: string; createdAt: string; reason: string };

export type WebhookEntitlementEvent = {
  provider: BillingProvider;
  providerEventId: string;
  userId: string;
  planId: PlanId;
  purchasedAt: string;
  subscriptionId?: string | null;
};

export type ApplyWebhookResult =
  | { ok: true; applied: true; entitlement: EntitlementState }
  | { ok: true; applied: false; reason: 'duplicate' }
  | { ok: false; status: number; code: string; message: string };

export type RefundEvaluation =
  | { outcome: 'refund'; entitlement: EntitlementState }
  | { outcome: 'ticket'; ticket: RefundTicket; message: string };

const REFUND_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const REFUND_MAX_CVS = 10;
export const DEDUP_WINDOW_MS = 15 * 60 * 1000;
export const TRIAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export function createEntitlementStore(): EntitlementStore {
  return {
    processedEvents: new Set(),
    byUser: new Map(),
    refundTickets: [],
    extrasByUser: new Map(),
    usageLedger: [],
    reconciledAnonIds: new Set(),
  };
}

export function defaultUserExtras(planId: PlanId): UserQuotaExtras {
  const plan = getPlan(planId);
  return {
    downloadsUsed: 0,
    downloadsLimit: plan.downloadsLimit,
    roleProfilesUsed: 0,
    roleProfilesLimit: plan.roleProfilesLimit,
    activeLoopsLimit: plan.activeLoopsLimit,
    trialStartedAt: null,
    trialEndsAt: null,
    aiNormalizeUsed: 0,
    aiPolishUsed: 0,
  };
}

export function getOrInitUserExtras(store: EntitlementStore, userId: string, planId: PlanId): UserQuotaExtras {
  const existing = store.extrasByUser.get(userId);
  if (existing) return existing;
  const created = defaultUserExtras(planId);
  store.extrasByUser.set(userId, created);
  return created;
}

function eventKey(provider: BillingProvider, providerEventId: string): string {
  return `${provider}:${providerEventId}`;
}

function computeExpiry(purchasedAt: string, durationDays: number | null): string | null {
  if (durationDays === null) return null;
  const start = new Date(purchasedAt);
  start.setUTCDate(start.getUTCDate() + durationDays);
  return start.toISOString();
}

export function defaultEntitlement(userId: string): EntitlementState {
  const plan = getPlan('aim_free');
  return {
    userId, planId: 'aim_free', active: true, expiresAt: null, purchasedAt: null,
    tailoredCvsUsed: 0, tailoredCvsLimit: plan.tailoredCvsPerMonth,
    provider: null, subscriptionId: null, paused: false,
  };
}

export function getEntitlement(store: EntitlementStore, userId: string): EntitlementState {
  return store.byUser.get(userId) ?? defaultEntitlement(userId);
}

export function applyWebhook(store: EntitlementStore, event: WebhookEntitlementEvent): ApplyWebhookResult {
  const key = eventKey(event.provider, event.providerEventId);
  if (store.processedEvents.has(key)) return { ok: true, applied: false, reason: 'duplicate' };
  store.processedEvents.add(key);
  const plan = getPlan(event.planId);
  const entitlement: EntitlementState = {
    userId: event.userId, planId: event.planId, active: true,
    expiresAt: computeExpiry(event.purchasedAt, plan.durationDays),
    purchasedAt: event.purchasedAt, tailoredCvsUsed: 0, tailoredCvsLimit: plan.tailoredCvsPerMonth,
    provider: event.provider, subscriptionId: event.subscriptionId ?? null, paused: false,
  };
  store.byUser.set(event.userId, entitlement);
  const prev = getOrInitUserExtras(store, event.userId, event.planId);
  store.extrasByUser.set(event.userId, {
    ...prev,
    downloadsUsed: 0, downloadsLimit: plan.downloadsLimit,
    roleProfilesLimit: plan.roleProfilesLimit, activeLoopsLimit: plan.activeLoopsLimit,
    aiNormalizeUsed: 0, aiPolishUsed: 0,
  });
  return { ok: true, applied: true, entitlement };
}

export function revokeEntitlement(entitlement: EntitlementState): EntitlementState {
  const free = getPlan('aim_free');
  return {
    ...entitlement, planId: 'aim_free', active: true, expiresAt: null,
    tailoredCvsLimit: free.tailoredCvsPerMonth, subscriptionId: null, paused: false,
  };
}

function syncRevokedExtras(store: EntitlementStore, userId: string): void {
  const free = getPlan('aim_free');
  const prev = getOrInitUserExtras(store, userId, 'aim_free');
  store.extrasByUser.set(userId, {
    ...prev,
    downloadsLimit: free.downloadsLimit,
    roleProfilesLimit: free.roleProfilesLimit,
    activeLoopsLimit: free.activeLoopsLimit,
  });
}

export function evaluateRefund(store: EntitlementStore, userId: string, now: Date): RefundEvaluation {
  const current = getEntitlement(store, userId);
  if (!current.purchasedAt || current.planId === 'aim_free') {
    const ticket = createRefundTicket(store, userId, 'No paid purchase on file.');
    return { outcome: 'ticket', ticket, message: 'Refund request opened as a support ticket.' };
  }
  const ageMs = now.getTime() - new Date(current.purchasedAt).getTime();
  if (ageMs <= REFUND_MAX_AGE_MS && current.tailoredCvsUsed < REFUND_MAX_CVS) {
    const revoked = revokeEntitlement(current);
    store.byUser.set(userId, revoked);
    syncRevokedExtras(store, userId);
    return { outcome: 'refund', entitlement: revoked };
  }
  const reason = ageMs > REFUND_MAX_AGE_MS ? 'Purchase is older than 7 days.' : 'Ten or more tailored CVs were already used.';
  const ticket = createRefundTicket(store, userId, reason);
  return { outcome: 'ticket', ticket, message: 'Refund request opened as a support ticket.' };
}

function createRefundTicket(store: EntitlementStore, userId: string, reason: string): RefundTicket {
  const ticket: RefundTicket = {
    id: `tkt_${userId}_${store.refundTickets.length + 1}`,
    userId, createdAt: new Date().toISOString(), reason,
  };
  store.refundTickets.push(ticket);
  return ticket;
}

export function setSubscriptionPaused(store: EntitlementStore, userId: string, paused: boolean): EntitlementState | null {
  const current = store.byUser.get(userId);
  if (!current || !current.subscriptionId) return null;
  const next = { ...current, paused };
  store.byUser.set(userId, next);
  return next;
}

export function cancelSubscription(store: EntitlementStore, userId: string): EntitlementState {
  const revoked = revokeEntitlement(getEntitlement(store, userId));
  store.byUser.set(userId, revoked);
  syncRevokedExtras(store, userId);
  return revoked;
}

export function hasRecentDownloadInStore(
  store: EntitlementStore,
  userId: string,
  kind: DownloadKind,
  artifactSha256: string,
  now: Date,
): boolean {
  const cutoff = now.getTime() - DEDUP_WINDOW_MS;
  return store.usageLedger.some(
    (row) =>
      row.userId === userId &&
      row.eventKind === kind &&
      row.artifactSha256 === artifactSha256 &&
      new Date(row.createdAt).getTime() >= cutoff,
  );
}

let runtimeStore: EntitlementStore = createEntitlementStore();

export function getBillingStore(): EntitlementStore {
  return runtimeStore;
}

export function resetBillingStoreForTests(): void {
  runtimeStore = createEntitlementStore();
}
