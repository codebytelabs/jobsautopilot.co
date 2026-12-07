import { jsonError, jsonOk } from '../../../../../lib/auth/http';
import { resolveRequestId } from '../../../../../lib/auth/request-guard';
import { getExtensionRuntimeState } from './runtime-state';
import {
  buildDefaultExtensionConfig,
  serializeExtensionConfigPayload,
  signExtensionConfigPayload,
} from './signing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function signingKeyPem(): string | null {
  const pem = process.env.EXTENSION_ED25519_PRIVATE_KEY_PEM;
  if (!pem || pem.includes('replace_with')) return null;
  return pem;
}

function buildSignedConfigResponse(privateKeyPem: string): Record<string, unknown> {
  const runtimeState = getExtensionRuntimeState();
  const config = buildDefaultExtensionConfig({
    global_kill_switch: runtimeState.globalKillSwitch,
    disabled_adapters: runtimeState.disabledAdapters,
    adapters_enabled: !runtimeState.globalKillSwitch,
  });
  const payload_json = serializeExtensionConfigPayload(config);
  const ed25519_sig_b64 = signExtensionConfigPayload(payload_json, privateKeyPem);
  return {
    payload_json,
    ed25519_sig_b64,
    config_version: 1,
    release_version: runtimeState.releaseVersion,
    updated_at: runtimeState.updatedAt,
    velocity_caps: {
      max_per_company_per_week: config.max_per_company_per_week,
      max_per_day: config.max_per_day,
      min_spacing_sec: config.min_spacing_sec,
    },
    kill_switches: { global: config.global_kill_switch, disabled_adapters: config.disabled_adapters },
    adapters: { enabled: config.adapters_enabled, disabled: config.disabled_adapters },
  };
}

export async function GET(request: Request): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const privateKeyPem = signingKeyPem();
  if (!privateKeyPem) {
    return jsonError(
      503,
      'CONFIG_SIGNING_UNAVAILABLE',
      'Extension config signing is not configured.',
      requestId,
    );
  }
  return jsonOk(buildSignedConfigResponse(privateKeyPem), requestId);
}
