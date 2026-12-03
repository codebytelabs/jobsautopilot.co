import { jsonError, jsonOk } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { requirePlatformAdmin } from '../../orgs/metrics';

export const runtime = 'nodejs';

export function GET(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, async (ctx) => healthPayload(req, ctx.requestId));
}

function healthPayload(req: Request, requestId: string): Response {
  const role = req.headers.get('x-ja-platform-role') ?? undefined;
  if (!requirePlatformAdmin(role)) {
    return jsonError(403, 'FORBIDDEN', 'Platform admin role required.', requestId);
  }
  return jsonOk(
    {
      adapters: [],
      sponsor_etl_freshness_seconds: null,
      ats_poller_slo_met: true,
    },
    requestId,
  );
}