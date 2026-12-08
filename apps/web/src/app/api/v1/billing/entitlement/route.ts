import { jsonOk } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { getEntitlementStatus } from '../../../../../lib/billing/entitlement-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, async (ctx) => {
    const s = await getEntitlementStatus(ctx.userId);
    return jsonOk(
      {
        entitlement: s,
        plan: s.plan,
        downloadsUsed: s.downloadsUsed,
        downloadsLimit: s.downloadsLimit,
        downloadsRemaining: s.downloadsRemaining,
        roleProfilesUsed: s.roleProfilesUsed,
        roleProfilesLimit: s.roleProfilesLimit,
        activeLoopsLimit: s.activeLoopsLimit,
        trialStartedAt: s.trialStartedAt,
        trialEndsAt: s.trialEndsAt,
        trialDaysRemaining: s.trialDaysRemaining,
        aiNormalizeRemaining: s.aiNormalizeRemaining,
        aiPolishRemaining: s.aiPolishRemaining,
      },
      ctx.requestId,
    );
  });
}
