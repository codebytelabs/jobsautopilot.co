import { jsonError, jsonOk } from '../../../../../lib/auth/http';
import { resolveRequestId } from '../../../../../lib/auth/request-guard';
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
  const config = buildDefaultExtensionConfig();
  const payload_json = serializeExtensionConfigPayload(config);
  const ed25519_sig_b64 = signExtensionConfigPayload(payload_json, privateKeyPem);
  return jsonOk(
    {
      payload_json,
      ed25519_sig_b64,
      config_version: 1,
      velocity_caps: {
        max_per_company_per_week: config.max_per_company_per_week,
        max_per_day: config.max_per_day,
        min_spacing_sec: config.min_spacing_sec,
      },
      kill_switches: { global: config.global_kill_switch },
      adapters: { enabled: config.adapters_enabled },
    },
    requestId,
  );
}
