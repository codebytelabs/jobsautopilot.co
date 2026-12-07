import { z } from 'zod';
import { requireVerifiedAdmin, type AdminTenantContext } from '../../../../../lib/auth/admin-guard';
import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { recordKillSwitch } from '../../extension/config/runtime-state';

export const runtime = 'nodejs';

const KillSwitchBody = z
  .object({
    release_version: z.string().min(1).max(64),
    disabled_adapter: z.string().min(1).max(128).optional(),
    global_kill_switch: z.boolean().optional(),
  })
  .refine(
    (data) => Boolean(data.disabled_adapter?.trim()) || typeof data.global_kill_switch === 'boolean',
    { message: 'Provide disabled_adapter or global_kill_switch.' },
  );

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => publishKillSwitch(req, ctx));
}

async function publishKillSwitch(req: Request, ctx: AdminTenantContext): Promise<Response> {
  const admin = await requireVerifiedAdmin(req, ctx);
  if (!admin.ok) return admin.response;

  const parsed = KillSwitchBody.safeParse(await readJson(req));
  if (!parsed.success) {
    return jsonError(422, 'VALIDATION_ERROR', 'Invalid kill-switch payload.', ctx.requestId);
  }
  const state = recordKillSwitch({
    releaseVersion: parsed.data.release_version,
    disabledAdapter: parsed.data.disabled_adapter,
    globalKillSwitch: parsed.data.global_kill_switch,
  });
  return jsonOk(
    {
      applied_within_seconds: 60,
      chrome_update_required: false,
      release_version: state.releaseVersion,
      disabled_adapter: parsed.data.disabled_adapter ?? null,
      disabled_adapters: state.disabledAdapters,
      global_kill_switch: state.globalKillSwitch,
      updated_at: state.updatedAt,
    },
    ctx.requestId,
    201,
  );
}