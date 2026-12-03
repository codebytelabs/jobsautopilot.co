import { applyWebhook, getBillingStore } from '../../../../../../lib/billing/entitlements';
import { isPlanId } from '../../../../../../lib/billing/plans';
import { verifyRazorpaySignature } from '../../../../../../lib/billing/razorpay-adapter';
import { verifyStripe } from '../../../../../../lib/billing/stripe-adapter';
import { jsonError, jsonOk } from '../../../../../../lib/auth/http';
import { resolveRequestId } from '../../../../../../lib/auth/request-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteCtx = { params: Promise<{ provider: string }> };

export async function POST(request: Request, context: RouteCtx): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const { provider } = await context.params;
  const raw = await request.text();
  if (provider === 'stripe') {
    return handleStripe(raw, request.headers.get('stripe-signature'), requestId);
  }
  if (provider === 'razorpay') {
    return handleRazorpay(raw, request.headers.get('x-razorpay-signature'), requestId);
  }
  return jsonError(404, 'UNKNOWN_PROVIDER', 'Unknown billing provider.', requestId);
}

function handleStripe(raw: string, header: string | null, requestId: string): Response {
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? process.env.STRIPE_TEST_WEBHOOK_SECRET;
  const verified = verifyStripe(raw, header, secret);
  if (!verified.ok) {
    return jsonError(verified.status, 'INVALID_SIGNATURE', verified.message, requestId);
  }
  const { userId, planId, purchasedAt, subscriptionId } = verified.event.data;
  if (!userId || !planId || !isPlanId(planId) || !purchasedAt) {
    return jsonError(400, 'INVALID_EVENT', 'Stripe event missing entitlement fields.', requestId);
  }
  const result = applyWebhook(getBillingStore(), {
    provider: 'stripe',
    providerEventId: verified.event.id,
    userId,
    planId,
    purchasedAt,
    subscriptionId: subscriptionId ?? null,
  });
  if (!result.ok) {
    return jsonError(result.status, result.code, result.message, requestId);
  }
  return jsonOk({ applied: result.applied, reason: result.applied ? undefined : result.reason }, requestId);
}

function handleRazorpay(raw: string, signature: string | null, requestId: string): Response {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? process.env.RAZORPAY_TEST_WEBHOOK_SECRET;
  const verified = verifyRazorpaySignature(raw, signature, secret);
  if (!verified.ok) {
    return jsonError(verified.status, 'INVALID_SIGNATURE', verified.message, requestId);
  }
  const { eventId, userId, planId, purchasedAt } = verified.event;
  if (!isPlanId(planId)) {
    return jsonError(400, 'INVALID_EVENT', 'Unknown plan in Razorpay event.', requestId);
  }
  const result = applyWebhook(getBillingStore(), {
    provider: 'razorpay',
    providerEventId: eventId,
    userId,
    planId,
    purchasedAt,
  });
  if (!result.ok) {
    return jsonError(result.status, result.code, result.message, requestId);
  }
  return jsonOk({ applied: result.applied, reason: result.applied ? undefined : result.reason }, requestId);
}