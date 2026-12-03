import { describe, expect, it } from 'vitest';
import {
  applyWebhook,
  createEntitlementStore,
  evaluateRefund,
  getEntitlement,
  type WebhookEntitlementEvent,
} from '../../src/lib/billing/entitlements';

const baseEvent = (id: string): WebhookEntitlementEvent => ({
  provider: 'stripe',
  providerEventId: id,
  userId: '11111111-1111-4111-8111-111111111111',
  planId: 'sprint_30d',
  purchasedAt: '2026-01-01T00:00:00.000Z',
});

describe('entitlements', () => {
  it('grants entitlement on first webhook only', () => {
    const store = createEntitlementStore();
    const first = applyWebhook(store, baseEvent('evt_1'));
    const second = applyWebhook(store, baseEvent('evt_1'));
    expect(first.ok && first.applied).toBe(true);
    expect(second.ok && !second.applied && second.reason === 'duplicate').toBe(true);
    const ent = getEntitlement(store, baseEvent('evt_1').userId);
    expect(ent.planId).toBe('sprint_30d');
    expect(ent.expiresAt).toBe('2026-01-31T00:00:00.000Z');
  });

  it('refunds within 7 days and under CV cap', () => {
    const store = createEntitlementStore();
    applyWebhook(store, baseEvent('evt_refund'));
    const ent = getEntitlement(store, baseEvent('evt_refund').userId);
    store.byUser.set(ent.userId, { ...ent, tailoredCvsUsed: 2 });
    const result = evaluateRefund(store, ent.userId, new Date('2026-01-05T00:00:00.000Z'));
    expect(result.outcome).toBe('refund');
    if (result.outcome === 'refund') {
      expect(result.entitlement.planId).toBe('aim_free');
    }
  });

  it('opens ticket when CV usage is too high', () => {
    const store = createEntitlementStore();
    applyWebhook(store, baseEvent('evt_ticket'));
    const ent = getEntitlement(store, baseEvent('evt_ticket').userId);
    store.byUser.set(ent.userId, { ...ent, tailoredCvsUsed: 10 });
    const result = evaluateRefund(store, ent.userId, new Date('2026-01-02T00:00:00.000Z'));
    expect(result.outcome).toBe('ticket');
    expect(store.refundTickets.length).toBe(1);
  });
});