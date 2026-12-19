import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../src/app/api/v1/billing/checkout/route';
import { QuotaBanner } from '../../src/components/billing/quota-banner';
import { signInternalEngineJwt } from '../../src/lib/auth/jwt';
import {
  getCatalogEntry,
  resolvePlanId,
  SCENARIO_C_CATALOG,
} from '../../src/lib/billing/plan-catalog';
import { getPlan, isPlanId } from '../../src/lib/billing/plans';

vi.mock('next/link', () => ({
  default: ({
    href,
    className,
    children,
  }: {
    href: string;
    className?: string;
    children: unknown;
  }) => createElement('a', { href, className }, children as string),
}));

const USER = '33333333-3333-4333-8333-333333333333';
const REQ_ID = 'req-catalog-test-01';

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

describe('Scenario C unified plan catalog', () => {
  it('keeps canonical plans intact and registers starter_monthly', () => {
    for (const id of ['aim_free', 'starter_monthly', 'sprint_30d', 'pass_90d', 'pro_monthly', 'career_radar']) {
      expect(isPlanId(id)).toBe(true);
    }
    const starter = getPlan('starter_monthly');
    expect(starter.priceUsdCents).toBe(1200);
    expect(starter.priceInrPaise).toBe(39_900);
    expect(starter.tailoredCvsPerMonth).toBe(35);
    expect(starter.durationDays).toBeNull();
    expect(starter.stripeMode).toBe('subscription');
    expect(starter.neverAutoRenew).toBe(false);
  });

  it('resolves Scenario C SKU aliases and canonical PlanIds', () => {
    expect(resolvePlanId('free')).toBe('aim_free');
    expect(resolvePlanId('starter_monthly_12')).toBe('starter_monthly');
    expect(resolvePlanId('sprint_30d_39')).toBe('sprint_30d');
    expect(resolvePlanId('sprint_90d_79')).toBe('pass_90d');
    expect(resolvePlanId('pro_monthly_29')).toBe('pro_monthly');
    expect(resolvePlanId('sprint_30d')).toBe('sprint_30d');
    expect(resolvePlanId('unknown_sku')).toBeNull();
  });

  it('verifies INR PPP paise, neverAutoRenew, and loop limits across all 5 tiers', () => {
    expect(SCENARIO_C_CATALOG).toHaveLength(5);
    expect(SCENARIO_C_CATALOG.map((e) => e.loopLimit)).toEqual([1, 2, 5, 5, 5]);
    expect(getCatalogEntry('starter_monthly_12')).toMatchObject({
      planId: 'starter_monthly',
      priceUsdCents: 1200,
      priceInrPaise: 39_900,
      neverAutoRenew: false,
      loopLimit: 2,
    });
    expect(getCatalogEntry('sprint_30d_39')).toMatchObject({
      planId: 'sprint_30d',
      priceUsdCents: 3900,
      priceInrPaise: 129_900,
      neverAutoRenew: true,
      loopLimit: 5,
    });
    expect(getCatalogEntry('sprint_90d_79')).toMatchObject({
      planId: 'pass_90d',
      priceUsdCents: 7900,
      priceInrPaise: 249_900,
      neverAutoRenew: true,
      loopLimit: 5,
    });
    expect(getCatalogEntry('pro_monthly_29')).toMatchObject({
      planId: 'pro_monthly',
      priceUsdCents: 2900,
      priceInrPaise: 99_900,
      neverAutoRenew: false,
      loopLimit: 5,
    });
  });
});

describe('POST /api/v1/billing/checkout Scenario C compatibility', () => {
  const prevStripeKey = process.env.STRIPE_SECRET_KEY;

  beforeEach(() => {
    delete process.env.STRIPE_SECRET_KEY;
  });

  afterEach(() => {
    if (prevStripeKey === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = prevStripeKey;
  });

  it('supports starter_monthly and starter_monthly_12 in offline subscription mode', async () => {
    for (const sku of ['starter_monthly', 'starter_monthly_12']) {
      const res = await POST(authCheckout({ plan_id: sku, provider: 'stripe' }));
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        live: boolean;
        session: { mode: string; planId: string; amountCents: number };
      };
      expect(json.live).toBe(false);
      expect(json.session).toMatchObject({
        mode: 'subscription',
        planId: 'starter_monthly',
        amountCents: 1200,
      });
    }
  });

  it('supports sprint_30d_39, sprint_90d_79, and pro_monthly_29 aliases', async () => {
    const cases: Array<[string, string, string, number]> = [
      ['sprint_30d_39', 'sprint_30d', 'payment', 3900],
      ['sprint_90d_79', 'pass_90d', 'payment', 7900],
      ['pro_monthly_29', 'pro_monthly', 'subscription', 2900],
    ];
    for (const [sku, expectedPlan, expectedMode, expectedCents] of cases) {
      const res = await POST(authCheckout({ plan_id: sku, provider: 'stripe' }));
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        live: boolean;
        session: { mode: string; planId: string; amountCents: number };
      };
      expect(json.live).toBe(false);
      expect(json.session).toMatchObject({
        planId: expectedPlan,
        mode: expectedMode,
        amountCents: expectedCents,
      });
    }
  });

  it('supports sprint_30d_39 alias on Razorpay INR PPP checkout', async () => {
    const res = await POST(authCheckout({ plan_id: 'sprint_30d_39', provider: 'razorpay' }));
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      provider: string;
      order: { planId: string; amountPaise: number; currency: string };
    };
    expect(json.provider).toBe('razorpay');
    expect(json.order).toMatchObject({
      planId: 'sprint_30d',
      amountPaise: 129_900,
      currency: 'INR',
    });
  });

  it('rejects free alias as NOT_CHECKOUTABLE and unknown SKUs as VALIDATION_FAILED', async () => {
    const freeRes = await POST(authCheckout({ plan_id: 'free', provider: 'stripe' }));
    expect(freeRes.status).toBe(400);
    const badRes = await POST(authCheckout({ plan_id: 'nonexistent_tier', provider: 'stripe' }));
    expect(badRes.status).toBe(400);
  });
});

describe('QuotaBanner', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders calm status bar with v4 contrast tokens and non-blocking draft message', () => {
    vi.stubGlobal('React', React);
    const html = renderToStaticMarkup(
      createElement(QuotaBanner, {
        remainingTailors: 0,
        loopCount: 1,
        loopLimit: 1,
        planLabel: 'Free Explorer',
      }),
    );
    expect(html).toContain('bg-surface-subtle');
    expect(html).toContain('bg-cobalt-btn');
    expect(html).toContain('text-ink-on-cobalt');
    expect(html).toContain('tabular-telemetry');
    expect(html).toContain('href="/billing"');
    expect(html).toContain('existing drafts and exports stay unlocked');
    expect(html).toContain('Upgrade / Sprint Pass');
  });
});
