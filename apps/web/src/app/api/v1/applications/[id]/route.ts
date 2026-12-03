import { ApplicationStatusSchema } from '@ja/core/types';
import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { z } from 'zod';
import { getApplicationById, patchApplicationStatus } from '../store';

export const runtime = 'nodejs';

const PatchBody = z.object({
  status: ApplicationStatusSchema,
});

export function GET(req: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  return withAuthenticatedTenant(req, async (ctx) => {
    const { id } = await context.params;
    const row = getApplicationById(id);
    if (!row) {
      return jsonError(404, 'APPLICATION_NOT_FOUND', 'Application not found.', ctx.requestId);
    }
    return jsonOk({ application: row }, ctx.requestId);
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  return withAuthenticatedTenant(req, async (ctx) => {
    const { id } = await context.params;
    const parsed = PatchBody.safeParse(await readJson(req));
    if (!parsed.success) {
      return jsonError(422, 'APPLICATION_PATCH_INVALID', 'Invalid status update.', ctx.requestId);
    }
    const row = patchApplicationStatus(id, parsed.data.status);
    if (!row) {
      return jsonError(404, 'APPLICATION_NOT_FOUND', 'Application not found.', ctx.requestId);
    }
    return jsonOk(
      {
        application: {
          id: row.id,
          status: row.status,
          last_status_change_at: row.last_status_change_at,
        },
      },
      ctx.requestId,
    );
  });
}