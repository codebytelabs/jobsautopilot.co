import { z } from 'zod';
import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { buildRazorpayOrder } from '../../../../../lib/billing/razorpay-adapter';
import {
  buildStripeCheckout,
  createStripeCheckoutSession,
} from '../../../../../lib/billing/stripe-adapter';
import { resolvePlanId } from '../../../../../lib/billing/plan-catalog';
import { type PlanId } from '../../../../../lib/billing/plans';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CheckoutBodySchema = z.object({
  plan_id: z.string(),
  provider: z.enum(['stripe', 'razorpay']).default('stripe'),
  career_radar_yearly: z.boolean().optional(),
});

export async function POST(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, (ctx) => handleCheckout(request, ctx));
}

async function handleCheckout(
  request: Request,
  ctx: { userId: string; requestId: string },
): Promise<Response> {
  const body = CheckoutBodySchema.safeParse(await readJson(request));
  const planId = body.success ? resolvePlanId(body.data.plan_id) : null;
  if (!body.success || !planId) {
    return jsonError(400, 'VALIDATION_FAILED', 'Invalid checkout request.', ctx.requestId);
  }
  if (planId === 'aim_free') {
    return jsonError(400, 'NOT_CHECKOUTABLE', 'Free Explorer does not require checkout.', ctx.requestId);
  }
  try {
    return await executeProviderCheckout(planId, body.data.provider, body.data.career_radar_yearly, ctx);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout unavailable.';
    return jsonError(400, 'CHECKOUT_FAILED', message, ctx.requestId);
  }
}

async function executeProviderCheckout(
  planId: PlanId,
  provider: 'stripe' | 'razorpay',
  careerRadarYearly: boolean | undefined,
  ctx: { userId: string; requestId: string },
): Promise<Response> {
  if (provider === 'razorpay') {
    const order = buildRazorpayOrder(planId, ctx.userId);
    return jsonOk({ provider: 'razorpay', order, live: false }, ctx.requestId);
  }
  const built = buildStripeCheckout(
    planId,
    ctx.userId,
    careerRadarYearly !== undefined ? { careerRadarYearly } : undefined,
  );
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) return jsonOk({ provider: 'stripe', session: built, live: false }, ctx.requestId);
  const urls = checkoutRedirectUrls();
  const live = await createStripeCheckoutSession(stripeSecret, {
    ...built,
    successUrl: urls.success,
    cancelUrl: urls.cancel,
  });
  return jsonOk({ provider: 'stripe', live: true, id: live.id, url: live.url, mode: live.mode }, ctx.requestId);
}

function checkoutRedirectUrls(): { success: string; cancel: string } {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  return {
    success: `${base}/billing?checkout=success`,
    cancel: `${base}/billing?checkout=cancel`,
  };
}