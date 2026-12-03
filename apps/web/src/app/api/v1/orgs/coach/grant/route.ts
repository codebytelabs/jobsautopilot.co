import { jsonError, jsonOk, readJson } from '../../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../../lib/auth/tenant-context';
import { coachRead } from '../../metrics';
import { z } from 'zod';

export const runtime = 'nodejs';

const GrantBody = z.object({
  grant: z
    .object({
      expires_at: z.string().datetime(),
      revoked_at: z.string().datetime().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => evaluateGrant(req, ctx.requestId));
}

async function evaluateGrant(req: Request, requestId: string): Promise<Response> {
  const parsed = GrantBody.safeParse(await readJson(req));
  if (!parsed.success) {
    return jsonError(422, 'VALIDATION_ERROR', 'Invalid coach grant payload.', requestId);
  }
  const grant = parsed.data.grant
    ? { expiresAt: parsed.data.grant.expires_at, revokedAt: parsed.data.grant.revoked_at ?? null }
    : null;
  const decision = coachRead(grant, new Date());
  if (!decision.allowed) {
    return jsonError(decision.status, decision.code, 'Coach read access requires an active grant.', requestId);
  }
  return jsonOk({ coach_read: true, aggregate_only: false }, requestId);
}