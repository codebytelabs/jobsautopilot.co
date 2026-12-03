import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { requirePlatformAdmin } from '../../orgs/metrics';
import { z } from 'zod';

export const runtime = 'nodejs';

const KillSwitchBody = z.object({
  release_version: z.string().min(1).max(64),
  disabled_adapter: z.string().min(1).max(128),
});

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => publishKillSwitch(req, ctx.requestId));
}

async function publishKillSwitch(req: Request, requestId: string): Promise<Response> {
  const role = req.headers.get('x-ja-platform-role') ?? undefined;
  if (!requirePlatformAdmin(role)) {
    return jsonError(403, 'FORBIDDEN', 'Platform admin role required.', requestId);
  }
  const parsed = KillSwitchBody.safeParse(await readJson(req));
  if (!parsed.success) {
    return jsonError(422, 'VALIDATION_ERROR', 'Invalid kill-switch payload.', requestId);
  }
  return jsonOk(
    {
      applied_within_seconds: 60,
      chrome_update_required: false,
      release_version: parsed.data.release_version,
      disabled_adapter: parsed.data.disabled_adapter,
    },
    requestId,
    201,
  );
}