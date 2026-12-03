import { jsonOk } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { getBillingStore, getEntitlement } from '../../../../../lib/billing/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, async (ctx) => {
    const entitlement = getEntitlement(getBillingStore(), ctx.userId);
    return jsonOk({ entitlement }, ctx.requestId);
  });
}