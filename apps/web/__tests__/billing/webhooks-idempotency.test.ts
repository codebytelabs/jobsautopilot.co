import { describe, expect, it, beforeEach } from 'vitest';
import { POST } from '../../src/app/api/v1/billing/webhook/[provider]/route';
import { getBillingStore, resetBillingStoreForTests } from '../../src/lib/billing/entitlements';
import {
  buildStripeCheckout,
  buildStripeTestHeader,
  stripeCheckoutModeForPlan,
  verifyStripe,
} from '../../src/lib/billing/stripe-adapter';
import { computeRazorpayHmac, verifyRazorpaySignature } from '../../src/lib/billing/razorpay-adapter';

const USER = '22222222-2222-4222-8222-222222222222';
const STRIPE_SECRET = 'whsec_test_secret_32_chars_min!!!!';
const RAZORPAY_SECRET = 'razorpay_test_webhook_secret';

describe('billing webhooks and checkout modes', () => {
  beforeEach(() => {
    resetBillingStoreForTests();
    process.env.STRIPE_TEST_WEBHOOK_SECRET = STRIPE_SECRET;
    process.env.STRIPE_USE_CONSTRUCT = 'false';
    process.env.RAZORPAY_TEST_WEBHOOK_SECRET = RAZORPAY_SECRET;
  });

  it('enforces payment mode for sprint and pass', () => {
    expect(stripeCheckoutModeForPlan('sprint_30d')).toBe('payment');
    expect(stripeCheckoutModeForPlan('pass_90d')).toBe('payment');
    expect(buildStripeCheckout('sprint_30d', USER).mode).toBe('payment');
    expect(buildStripeCheckout('pass_90d', USER).mode).toBe('payment');
  });

  it('enforces subscription mode for pro_monthly', () => {
    expect(stripeCheckoutModeForPlan('pro_monthly')).toBe('subscription');
    expect(buildStripeCheckout('pro_monthly', USER).mode).toBe('subscription');
  });

  it('rejects invalid Stripe signature with 400', async () => {
    const raw = stripePayload('evt_bad', 'sprint_30d');
    const verified = verifyStripe(raw, 't=1,v1=deadbeef', STRIPE_SECRET);
    expect(verified.ok).toBe(false);
    const res = await POST(
      new Request('http://localhost/api/v1/billing/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 't=1,v1=deadbeef' },
        body: raw,
      }),
      { params: Promise.resolve({ provider: 'stripe' }) },
    );
    expect(res.status).toBe(400);
  });

  it('applies Stripe webhook once on replay', async () => {
    const raw = stripePayload('evt_dup', 'sprint_30d');
    const header = buildStripeTestHeader(raw, STRIPE_SECRET);
    const req = () =>
      POST(
        new Request('http://localhost/api/v1/billing/webhook/stripe', {
          method: 'POST',
          headers: { 'stripe-signature': header },
          body: raw,
        }),
        { params: Promise.resolve({ provider: 'stripe' }) },
      );
    const first = await req();
    const second = await req();
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const body2 = (await second.json()) as { applied: boolean };
    expect(body2.applied).toBe(false);
    const ent = getBillingStore().byUser.get(USER);
    expect(ent?.planId).toBe('sprint_30d');
  });

  it('verifies Razorpay HMAC and dedupes', async () => {
    const raw = razorpayPayload('pay_india_1');
    const sig = computeRazorpayHmac(raw, RAZORPAY_SECRET);
    const verified = verifyRazorpaySignature(raw, sig, RAZORPAY_SECRET);
    expect(verified.ok).toBe(true);
    const mkReq = () =>
      POST(
        new Request('http://localhost/api/v1/billing/webhook/razorpay', {
          method: 'POST',
          headers: { 'x-razorpay-signature': sig },
          body: raw,
        }),
        { params: Promise.resolve({ provider: 'razorpay' }) },
      );
    await mkReq();
    const again = await mkReq();
    const json = (await again.json()) as { applied: boolean };
    expect(json.applied).toBe(false);
  });
});

function stripePayload(eventId: string, planId: string): string {
  return JSON.stringify({
    id: eventId,
    type: 'checkout.session.completed',
    data: {
      object: {
        created: 1_767_225_600,
        client_reference_id: USER,
        metadata: { plan_id: planId, user_id: USER },
        subscription: null,
      },
    },
  });
}

function razorpayPayload(paymentId: string): string {
  return JSON.stringify({
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: paymentId,
          created_at: 1_767_225_600,
          notes: { plan_id: 'sprint_30d', user_id: USER },
        },
      },
    },
  });
}