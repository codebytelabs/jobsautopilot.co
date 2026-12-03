import { jsonError, jsonOk, readJson } from '../../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../../lib/auth/tenant-context';
import { z } from 'zod';

export const runtime = 'nodejs';

const InviteBody = z.object({
  cohort_id: z.string().uuid(),
  seat_count: z.number().int().min(1).max(500),
});

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => createInvites(req, ctx.requestId));
}

async function createInvites(req: Request, requestId: string): Promise<Response> {
  const parsed = InviteBody.safeParse(await readJson(req));
  if (!parsed.success) {
    return jsonError(422, 'VALIDATION_ERROR', 'Invalid invite payload.', requestId);
  }
  return jsonOk({ invite_batch_id: crypto.randomUUID(), seats: parsed.data.seat_count }, requestId, 201);
}