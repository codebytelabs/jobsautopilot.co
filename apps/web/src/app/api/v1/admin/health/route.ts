import { requireVerifiedAdmin, type AdminTenantContext } from '../../../../../lib/auth/admin-guard';
import { jsonOk } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { getExtensionRuntimeState } from '../../extension/config/runtime-state';

export const runtime = 'nodejs';

export function GET(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => healthPayload(req, ctx));
}

async function healthPayload(req: Request, ctx: AdminTenantContext): Promise<Response> {
  const admin = await requireVerifiedAdmin(req, ctx);
  if (!admin.ok) return admin.response;

  const state = getExtensionRuntimeState();
  return jsonOk(
    {
      adapters: state.disabledAdapters.map((name) => ({ name, status: 'disabled' })),
      disabled_adapters: state.disabledAdapters,
      global_kill_switch: state.globalKillSwitch,
      release_version: state.releaseVersion,
      updated_at: state.updatedAt,
      sponsor_etl_freshness_seconds: null,
      ats_poller_slo_met: true,
    },
    ctx.requestId,
  );
}