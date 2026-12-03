import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import {
  cancelSubscription,
  getBillingStore,
  getEntitlement,
  setSubscriptionPaused,
} from '../../../../../lib/billing/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type PortalAction = 'pause' | 'resume' | 'cancel';

export async function POST(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, (ctx) => handlePortal(request, ctx));
}

async function handlePortal(
  request: Request,
  ctx: { userId: string; requestId: string },
): Promise<Response> {
  const body = (await readJson(request)) as { action?: PortalAction } | null;
  const action = body?.action;
  if (action !== 'pause' && action !== 'resume' && action !== 'cancel') {
    return jsonError(400, 'VALIDATION_FAILED', 'Invalid portal action.', ctx.requestId);
  }
  const store = getBillingStore();
  const current = getEntitlement(store, ctx.userId);
  if (!current.subscriptionId && action !== 'cancel') {
    return jsonError(400, 'NO_SUBSCRIPTION', 'No active subscription to manage.', ctx.requestId);
  }
  if (action === 'pause') {
    const updated = setSubscriptionPaused(store, ctx.userId, true);
    if (!updated) {
      return jsonError(400, 'NO_SUBSCRIPTION', 'No active subscription to pause.', ctx.requestId);
    }
    return jsonOk({ action: 'pause', entitlement: updated, live: false }, ctx.requestId);
  }
  if (action === 'resume') {
    const updated = setSubscriptionPaused(store, ctx.userId, false);
    if (!updated) {
      return jsonError(400, 'NO_SUBSCRIPTION', 'No subscription to resume.', ctx.requestId);
    }
    return jsonOk({ action: 'resume', entitlement: updated, live: false }, ctx.requestId);
  }
  const entitlement = cancelSubscription(store, ctx.userId);
  return jsonOk({ action: 'cancel', entitlement, live: false }, ctx.requestId);
}