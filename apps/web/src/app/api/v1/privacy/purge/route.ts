import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { z } from 'zod';
import { PURGE_CONFIRM, webPurgePlan } from './plan';

export const runtime = 'nodejs';

const PurgeBody = z.object({
  confirm: z.string(),
  email: z.string().email(),
});

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => handlePurge(req, ctx.userId, ctx.requestId));
}

async function handlePurge(req: Request, userId: string, requestId: string): Promise<Response> {
  const parsed = PurgeBody.safeParse(await readJson(req));
  if (!parsed.success) {
    return jsonError(422, 'VALIDATION_ERROR', 'Invalid purge payload.', requestId);
  }
  const plan = webPurgePlan(parsed.data.confirm, parsed.data.email, userId);
  if (!plan.ok) {
    return jsonError(plan.status, plan.code, `Type exactly ${PURGE_CONFIRM} to confirm erasure.`, requestId);
  }
  return jsonOk(
    {
      status: 'planned',
      execute_on_host: false,
      r2_prefix: plan.r2_prefix,
      user_rows_remaining: plan.user_rows_remaining,
      audit_receipt: plan.audit_receipt,
    },
    requestId,
    202,
  );
}
