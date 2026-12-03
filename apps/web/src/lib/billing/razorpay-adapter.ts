import { createHmac, timingSafeEqual } from 'node:crypto';
import { getPlan, type PlanId } from './plans';

export type RazorpayVerifyResult =
  | { ok: true; event: RazorpayWebhookPayload }
  | { ok: false; status: number; message: string };

export type RazorpayWebhookPayload = {
  eventId: string;
  userId: string;
  planId: PlanId;
  purchasedAt: string;
};

export type RazorpayOrderParams = {
  planId: PlanId;
  amountPaise: number;
  currency: 'INR';
  notes: { plan_id: string; user_id: string };
};

function safeEqualUtf8(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function computeRazorpayHmac(raw: string, secret: string): string {
  return createHmac('sha256', secret).update(raw, 'utf8').digest('hex');
}

export function verifyRazorpaySignature(
  raw: string,
  signature: string | null,
  secret: string | undefined,
): RazorpayVerifyResult {
  if (!signature || !secret) {
    return { ok: false, status: 400, message: 'Missing Razorpay signature or secret.' };
  }
  const expected = computeRazorpayHmac(raw, secret);
  if (!safeEqualUtf8(expected, signature)) {
    return { ok: false, status: 400, message: 'Invalid Razorpay signature.' };
  }
  return parseRazorpayWebhook(raw);
}

function parseRazorpayWebhook(raw: string): RazorpayVerifyResult {
  try {
    const json = JSON.parse(raw) as {
      id?: string;
      payload?: { payment?: { entity?: { id?: string; created_at?: number; notes?: Record<string, string> } } };
    };
    const entity = json.payload?.payment?.entity;
    const notes = entity?.notes ?? {};
    const eventId = entity?.id ?? json.id;
    if (!eventId) return { ok: false, status: 400, message: 'Invalid Razorpay payload.' };
    const userId = notes.user_id;
    const planId = notes.plan_id as PlanId | undefined;
    if (!userId || !planId) return { ok: false, status: 400, message: 'Missing Razorpay order notes.' };
    const purchasedAt =
      entity?.created_at !== undefined ? new Date(entity.created_at * 1000).toISOString() : new Date().toISOString();
    return { ok: true, event: { eventId, userId, planId, purchasedAt } };
  } catch {
    return { ok: false, status: 400, message: 'Invalid Razorpay payload.' };
  }
}

export function buildRazorpayOrder(planId: PlanId, userId: string): RazorpayOrderParams {
  const plan = getPlan(planId);
  if (planId !== 'sprint_30d') {
    throw new Error('Razorpay India pack is limited to sprint_30d.');
  }
  if (!plan.priceInrPaise) {
    throw new Error('Plan has no India PPP price.');
  }
  return {
    planId,
    amountPaise: plan.priceInrPaise,
    currency: 'INR',
    notes: { plan_id: planId, user_id: userId },
  };
}