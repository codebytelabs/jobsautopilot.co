import { jsonOk } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';

export function GET(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) =>
    Promise.resolve(
      jsonOk(
        {
          export_ready: false,
          formats: ['json'],
          includes: ['truth_nodes', 'applications', 'consents'],
        },
        ctx.requestId,
      ),
    ),
  );
}