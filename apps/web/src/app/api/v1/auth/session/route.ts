import { withTenantContext } from '@ja/db';
import { jsonError, jsonOk } from '../../../../../lib/auth/http';
import { loadAuthSession } from '../../../../../lib/auth/session-payload';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, async (ctx) => {
    try {
      const payload = await withTenantContext(ctx.userId, (tx) => loadAuthSession(tx, ctx.userId));
      if (!payload) return jsonError(401, 'UNAUTHORIZED', 'Authentication required.', ctx.requestId);
      return jsonOk(payload, ctx.requestId);
    } catch {
      return jsonError(500, 'INTERNAL_ERROR', 'Could not load the session.', ctx.requestId);
    }
  });
}
