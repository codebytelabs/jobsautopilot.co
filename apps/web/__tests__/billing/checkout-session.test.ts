import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../src/app/api/v1/billing/checkout/route';
import { signInternalEngineJwt } from '../../src/lib/auth/jwt';

const USER = '22222222-2222-4222-8222-222222222222';
const REQ_ID = 'req-checkout-test-01';

const sessionsCreate = vi.hoisted(() => vi.fn());

vi.mock('stripe', () => ({
  default: vi.fn(function MockStripe() {
    return { checkout: { sessions: { create: sessionsCreate } } };
  }),
}));

function authCheckout(body: Record<string, unknown>): Request {
  const token = signInternalEngineJwt(USER, REQ_ID);
  return new Request('http://localhost/api/v1/billing/checkout', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      'x-request-id': REQ_ID,
    },
    body: JSON.stringify(body),
  });
}

describe('billing checkout session', () => {
  const prevStripeKey = process.env.STRIPE_SECRET_KEY;

  beforeEach(() => {
    sessionsCreate.mockReset();
    delete process.env.STRIPE_SECRET_KEY;
  });

  afterEach(() => {
    if (prevStripeKey === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = prevStripeKey;
  });

  it('returns offline payload and does not call Stripe without STRIPE_SECRET_KEY', async () => {
    const res = await POST(authCheckout({ plan_id: 'sprint_30d', provider: 'stripe' }));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { live: boolean; session?: { mode: string } };
    expect(json.live).toBe(false);
    expect(json.session?.mode).toBe('payment');
    expect(sessionsCreate).not.toHaveBeenCalled();
  });

  it('creates Stripe Checkout in payment mode for sprint when secret is set', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_checkout_no_network';
    sessionsCreate.mockResolvedValue({
      id: 'cs_test_sprint',
      url: 'https://checkout.stripe.test/cs_test_sprint',
    });
    const res = await POST(authCheckout({ plan_id: 'sprint_30d', provider: 'stripe' }));
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      live: boolean;
      id: string;
      url: string;
      mode: string;
    };
    expect(json).toMatchObject({
      live: true,
      id: 'cs_test_sprint',
      mode: 'payment',
    });
    expect(json.url).toContain('checkout.stripe.test');
    expect(sessionsCreate).toHaveBeenCalledTimes(1);
    const arg = sessionsCreate.mock.calls[0]![0] as {
      mode: string;
      metadata: { plan_id: string; user_id: string };
      line_items: { price_data: { currency: string; unit_amount: number } }[];
      success_url: string;
      cancel_url: string;
    };
    expect(arg.mode).toBe('payment');
    expect(arg.metadata).toEqual({ plan_id: 'sprint_30d', user_id: USER });
    expect(arg.line_items[0]?.price_data.currency).toBe('usd');
    expect(arg.line_items[0]?.price_data.unit_amount).toBe(3900);
    expect(arg.success_url).toBeDefined();
    expect(arg.cancel_url).toBeDefined();
  });
});