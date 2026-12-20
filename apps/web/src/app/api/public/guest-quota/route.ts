import { jsonOk } from '../../../../lib/auth/http';
import { resolveRequestId } from '../../../../lib/auth/request-guard';
import { getEntitlementStatus, resolveOptionalUserId } from '../../../../lib/billing/entitlement-service';
import {
  inspectGuestMeterCookie,
  LOGGED_IN_FREE_DOWNLOAD_LIMIT,
} from '../../../../lib/billing/guest-meter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function buildGuestResponseBody(hasGuestCookie: boolean, usedCount: number): Record<string, unknown> {
  const downloadsUsed = Math.min(LOGGED_IN_FREE_DOWNLOAD_LIMIT, Math.max(0, usedCount));
  const downloadsRemaining = Math.max(0, LOGGED_IN_FREE_DOWNLOAD_LIMIT - downloadsUsed);
  return {
    ok: true,
    authenticated: false,
    hasGuestCookie,
    downloadsUsed,
    downloadsLimit: LOGGED_IN_FREE_DOWNLOAD_LIMIT,
    downloadsRemaining,
    guest: {
      downloadsUsed,
      downloadsLimit: LOGGED_IN_FREE_DOWNLOAD_LIMIT,
      downloadsRemaining,
      scope: 'per_browser',
    },
  };
}

async function resolveAuthenticatedEntitlement(request: Request) {
  try {
    const userId = await resolveOptionalUserId(request);
    if (!userId) return null;
    return await getEntitlementStatus(userId);
  } catch {
    return null;
  }
}

export async function GET(request: Request): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const inspected = inspectGuestMeterCookie(request);
  const hasGuestCookie = inspected.status === 'valid' && inspected.payload.usedCount > 0;
  const entitlement = await resolveAuthenticatedEntitlement(request);

  if (entitlement) {
    return jsonOk({ ok: true, authenticated: true, hasGuestCookie, entitlement }, requestId);
  }

  const usedCount = inspected.status === 'valid' ? inspected.payload.usedCount : 0;
  return jsonOk(buildGuestResponseBody(hasGuestCookie, usedCount), requestId);
}
