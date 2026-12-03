import { getPlan, type PlanId } from './plans';

export type BillingProvider = 'stripe' | 'razorpay';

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
};

export type EntitlementStore = {
  processedEvents: Set<string>;
  byUser: Map<string, EntitlementState>;
  refundTickets: RefundTicket[];
};

export type RefundTicket = {
  id: string;
  userId: string;
  createdAt: string;
  reason: string;
};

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

export function createEntitlementStore(): EntitlementStore {
  return { processedEvents: new Set(), byUser: new Map(), refundTickets: [] };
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
    userId,
    planId: 'aim_free',
    active: true,
    expiresAt: null,
    purchasedAt: null,
    tailoredCvsUsed: 0,
    tailoredCvsLimit: plan.tailoredCvsPerMonth,
    provider: null,
    subscriptionId: null,
    paused: false,
  };
}

export function getEntitlement(store: EntitlementStore, userId: string): EntitlementState {
  return store.byUser.get(userId) ?? defaultEntitlement(userId);
}

export function applyWebhook(
  store: EntitlementStore,
  event: WebhookEntitlementEvent,
): ApplyWebhookResult {
  const key = eventKey(event.provider, event.providerEventId);
  if (store.processedEvents.has(key)) {
    return { ok: true, applied: false, reason: 'duplicate' };
  }
  store.processedEvents.add(key);
  const plan = getPlan(event.planId);
  const entitlement: EntitlementState = {
    userId: event.userId,
    planId: event.planId,
    active: true,
    expiresAt: computeExpiry(event.purchasedAt, plan.durationDays),
    purchasedAt: event.purchasedAt,
    tailoredCvsUsed: 0,
    tailoredCvsLimit: plan.tailoredCvsPerMonth,
    provider: event.provider,
    subscriptionId: event.subscriptionId ?? null,
    paused: false,
  };
  store.byUser.set(event.userId, entitlement);
  return { ok: true, applied: true, entitlement };
}

export function revokeEntitlement(entitlement: EntitlementState): EntitlementState {
  const free = getPlan('aim_free');
  return {
    ...entitlement,
    planId: 'aim_free',
    active: true,
    expiresAt: null,
    tailoredCvsLimit: free.tailoredCvsPerMonth,
    subscriptionId: null,
    paused: false,
  };
}

export function evaluateRefund(
  store: EntitlementStore,
  userId: string,
  now: Date,
): RefundEvaluation {
  const current = getEntitlement(store, userId);
  if (!current.purchasedAt || current.planId === 'aim_free') {
    const ticket = createRefundTicket(store, userId, 'No paid purchase on file.');
    return { outcome: 'ticket', ticket, message: 'Refund request opened as a support ticket.' };
  }
  const purchased = new Date(current.purchasedAt).getTime();
  const ageMs = now.getTime() - purchased;
  const withinWindow = ageMs <= REFUND_MAX_AGE_MS;
  const underCvCap = current.tailoredCvsUsed < REFUND_MAX_CVS;
  if (withinWindow && underCvCap) {
    const revoked = revokeEntitlement(current);
    store.byUser.set(userId, revoked);
    return { outcome: 'refund', entitlement: revoked };
  }
  const reason = !withinWindow
    ? 'Purchase is older than 7 days.'
    : 'Ten or more tailored CVs were already used.';
  const ticket = createRefundTicket(store, userId, reason);
  return { outcome: 'ticket', ticket, message: 'Refund request opened as a support ticket.' };
}

function createRefundTicket(
  store: EntitlementStore,
  userId: string,
  reason: string,
): RefundTicket {
  const ticket: RefundTicket = {
    id: `tkt_${userId}_${store.refundTickets.length + 1}`,
    userId,
    createdAt: new Date().toISOString(),
    reason,
  };
  store.refundTickets.push(ticket);
  return ticket;
}

export function setSubscriptionPaused(
  store: EntitlementStore,
  userId: string,
  paused: boolean,
): EntitlementState | null {
  const current = store.byUser.get(userId);
  if (!current || !current.subscriptionId) return null;
  const next = { ...current, paused };
  store.byUser.set(userId, next);
  return next;
}

export function cancelSubscription(store: EntitlementStore, userId: string): EntitlementState {
  const current = getEntitlement(store, userId);
  const revoked = revokeEntitlement(current);
  store.byUser.set(userId, revoked);
  return revoked;
}

let runtimeStore: EntitlementStore = createEntitlementStore();

export function getBillingStore(): EntitlementStore {
  return runtimeStore;
}

export function resetBillingStoreForTests(): void {
  runtimeStore = createEntitlementStore();
}