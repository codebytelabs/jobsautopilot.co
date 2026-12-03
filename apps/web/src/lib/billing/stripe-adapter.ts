import { createHmac, timingSafeEqual } from 'node:crypto';
import Stripe from 'stripe';
import {
  CAREER_RADAR_YEARLY_USD_CENTS,
  getPlan,
  type PlanId,
  type StripeCheckoutMode,
} from './plans';

export type StripeVerifyResult =
  | { ok: true; event: StripeWebhookPayload }
  | { ok: false; status: number; message: string };

export type StripeWebhookPayload = {
  type: string;
  id: string;
  data: {
    userId?: string | undefined;
    planId?: PlanId | undefined;
    purchasedAt?: string | undefined;
    subscriptionId?: string | null | undefined;
  };
};

export type StripeCheckoutParams = {
  mode: StripeCheckoutMode;
  planId: PlanId;
  amountCents: number;
  currency: 'usd';
  metadata: { plan_id: string; user_id: string };
};

const SIGNATURE_TOLERANCE_SEC = 300;

function parseStripeHeader(header: string): { timestamp: number; signatures: string[] } | null {
  const parts = header.split(',').map((p) => p.trim());
  let timestamp = 0;
  const signatures: string[] = [];
  for (const part of parts) {
    const [key, value] = part.split('=');
    if (key === 't' && value) timestamp = Number.parseInt(value, 10);
    if (key === 'v1' && value) signatures.push(value);
  }
  if (!timestamp || signatures.length === 0) return null;
  return { timestamp, signatures };
}

function localStripeHmac(raw: string, secret: string, timestamp: number): string {
  const payload = `${timestamp}.${raw}`;
  return createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  try {
    const ab = Buffer.from(a, 'hex');
    const bb = Buffer.from(b, 'hex');
    if (ab.length !== bb.length) return false;
    return timingSafeEqual(ab, bb);
  } catch {
    return false;
  }
}

/** Offline-safe test helper: build a v1 signature header for a raw body. */
export function buildStripeTestHeader(raw: string, secret: string, timestamp?: number): string {
  const t = timestamp ?? Math.floor(Date.now() / 1000);
  const sig = localStripeHmac(raw, secret, t);
  return `t=${t},v1=${sig}`;
}

function verifyWithLocalHmac(raw: string, header: string, secret: string): boolean {
  const parsed = parseStripeHeader(header);
  if (!parsed) return false;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - parsed.timestamp) > SIGNATURE_TOLERANCE_SEC) return false;
  const expected = localStripeHmac(raw, secret, parsed.timestamp);
  return parsed.signatures.some((sig) => safeEqualHex(sig, expected));
}

function parseEventFromRaw(raw: string): StripeWebhookPayload | null {
  try {
    const json = JSON.parse(raw) as {
      id?: string;
      type?: string;
      data?: { object?: Record<string, unknown> };
    };
    if (!json.id || !json.type) return null;
    const obj = json.data?.object ?? {};
    const meta = (obj.metadata ?? {}) as Record<string, string>;
    return {
      id: json.id,
      type: json.type,
      data: {
        userId: meta.user_id ?? (obj.client_reference_id as string | undefined),
        planId: meta.plan_id as PlanId | undefined,
        purchasedAt:
          (obj.created as number | undefined) !== undefined
            ? new Date((obj.created as number) * 1000).toISOString()
            : undefined,
        subscriptionId: (obj.subscription as string | null | undefined) ?? null,
      },
    };
  } catch {
    return null;
  }
}

/**
 * Verify Stripe webhook signatures. Uses constructEvent when secret is set and
 * STRIPE_USE_CONSTRUCT is not "false"; otherwise local HMAC (tests).
 */
export function verifyStripe(
  raw: string,
  header: string | null,
  secret: string | undefined,
): StripeVerifyResult {
  if (!header || !secret) {
    return { ok: false, status: 400, message: 'Missing webhook signature or secret.' };
  }
  const useConstruct = process.env.STRIPE_USE_CONSTRUCT !== 'false';
  if (useConstruct && secret.startsWith('whsec_')) {
    try {
      const stripe = new Stripe('sk_test_stub', { apiVersion: STRIPE_API_VERSION });
      const event = stripe.webhooks.constructEvent(raw, header, secret);
      const payload = parseEventFromConstruct(event);
      if (!payload) return { ok: false, status: 400, message: 'Unrecognized Stripe event.' };
      return { ok: true, event: payload };
    } catch {
      return { ok: false, status: 400, message: 'Invalid Stripe signature.' };
    }
  }
  if (!verifyWithLocalHmac(raw, header, secret)) {
    return { ok: false, status: 400, message: 'Invalid Stripe signature.' };
  }
  const payload = parseEventFromRaw(raw);
  if (!payload) return { ok: false, status: 400, message: 'Invalid Stripe payload.' };
  return { ok: true, event: payload };
}

function parseEventFromConstruct(event: Stripe.Event): StripeWebhookPayload | null {
  const obj = event.data.object as Stripe.Checkout.Session & { metadata?: Record<string, string> };
  const meta = obj.metadata ?? {};
  return {
    id: event.id,
    type: event.type,
    data: {
      userId: meta.user_id ?? obj.client_reference_id ?? undefined,
      planId: meta.plan_id as PlanId | undefined,
      purchasedAt: obj.created ? new Date(obj.created * 1000).toISOString() : undefined,
      subscriptionId: typeof obj.subscription === 'string' ? obj.subscription : null,
    },
  };
}

export function stripeCheckoutModeForPlan(planId: PlanId): StripeCheckoutMode {
  const plan = getPlan(planId);
  if (plan.stripeMode) return plan.stripeMode;
  throw new Error(`Plan ${planId} is not purchasable via Stripe checkout.`);
}

export function buildStripeCheckout(
  planId: PlanId,
  userId: string,
  options?: { careerRadarYearly?: boolean },
): StripeCheckoutParams {
  if (planId === 'aim_free') {
    throw new Error('aim_free does not use checkout.');
  }
  const plan = getPlan(planId);
  const mode = stripeCheckoutModeForPlan(planId);
  let amountCents = plan.priceUsdCents;
  if (planId === 'career_radar' && options?.careerRadarYearly) {
    amountCents = CAREER_RADAR_YEARLY_USD_CENTS;
  }
  return {
    mode,
    planId,
    amountCents,
    currency: 'usd',
    metadata: { plan_id: planId, user_id: userId },
  };
}

export function isOneTimePlan(planId: PlanId): boolean {
  const mode = getPlan(planId).stripeMode;
  return mode === 'payment';
}

export type StripeCheckoutSessionArgs = StripeCheckoutParams & {
  successUrl: string;
  cancelUrl: string;
};

export type StripeCheckoutSessionResult = {
  id: string;
  url: string;
  mode: StripeCheckoutMode;
};

const STRIPE_API_VERSION = '2025-02-24.acacia' as const;

function lineItemPriceData(
  params: StripeCheckoutParams,
  mode: StripeCheckoutMode,
): Stripe.Checkout.SessionCreateParams.LineItem.PriceData {
  const label = getPlan(params.planId).label;
  const base: Stripe.Checkout.SessionCreateParams.LineItem.PriceData = {
    currency: params.currency,
    unit_amount: params.amountCents,
    product_data: { name: label },
  };
  if (mode === 'subscription') {
    base.recurring = { interval: 'month' };
  }
  return base;
}

/** Creates a hosted Checkout Session (no card is charged until the customer completes checkout). */
export async function createStripeCheckoutSession(
  secret: string,
  params: StripeCheckoutSessionArgs,
): Promise<StripeCheckoutSessionResult> {
  const mode = stripeCheckoutModeForPlan(params.planId);
  const stripe = new Stripe(secret, { apiVersion: STRIPE_API_VERSION });
  const session = await stripe.checkout.sessions.create({
    mode,
    line_items: [{ price_data: lineItemPriceData(params, mode), quantity: 1 }],
    metadata: params.metadata,
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  });
  if (!session.url) {
    throw new Error('Stripe Checkout session has no redirect URL.');
  }
  return { id: session.id, url: session.url, mode };
}