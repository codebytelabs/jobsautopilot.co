import { jsonOk } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { reconcileGuestDownloads } from '../../../../../lib/billing/entitlement-service';
import { buildClearGuestMeterCookieHeader, inspectGuestMeterCookie } from '../../../../../lib/billing/guest-meter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, async (ctx) => {
    const meter = inspectGuestMeterCookie(request);
    if (meter.status !== 'valid') return jsonOk({ reconciled: false, addedCount: 0 }, ctx.requestId);
    const res = await reconcileGuestDownloads({
      userId: ctx.userId,
      anonId: meter.payload.anonId,
      usedCount: meter.payload.usedCount,
      artifactSha256: meter.payload.lastArtifactSha256,
    });
    const response = jsonOk({ reconciled: res.reconciled, alreadyReconciled: res.alreadyReconciled, addedCount: res.addedCount }, ctx.requestId);
    response.headers.append('Set-Cookie', buildClearGuestMeterCookieHeader());
    return response;
  });
}
