import { z } from 'zod';

const RemoteConfigSchema = z.object({
  adapters_enabled: z.boolean(),
  max_per_company_per_week: z.number().int().positive(),
  max_per_day: z.number().int().positive(),
  min_spacing_sec: z.number().int().nonnegative(),
  global_kill_switch: z.boolean(),
  selector_overrides: z.record(z.unknown()).optional(),
});

export type ExtensionRemoteConfig = z.infer<typeof RemoteConfigSchema>;

export type RemoteConfigApplyResult =
  | { ok: true; config: ExtensionRemoteConfig; disabled: boolean }
  | { ok: false };

function decodeBase64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

export async function verifyEd25519Signature(
  payloadJson: string,
  signatureB64: string,
  publicKeyB64: string,
): Promise<boolean> {
  try {
    const keyBytes = decodeBase64ToBytes(publicKeyB64);
    const sigBytes = decodeBase64ToBytes(signatureB64);
    const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'Ed25519' }, false, ['verify']);
    return crypto.subtle.verify('Ed25519', key, sigBytes, new TextEncoder().encode(payloadJson));
  } catch {
    return false;
  }
}

export function parseRemoteConfigPayload(payloadJson: string): ExtensionRemoteConfig | null {
  try {
    const parsed = RemoteConfigSchema.safeParse(JSON.parse(payloadJson));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function applySignedRemoteConfig(
  payloadJson: string,
  signatureB64: string,
  publicKeyB64: string,
): Promise<RemoteConfigApplyResult> {
  const verified = await verifyEd25519Signature(payloadJson, signatureB64, publicKeyB64);
  if (!verified) return { ok: false };
  const config = parseRemoteConfigPayload(payloadJson);
  if (!config) return { ok: false };
  const disabled = config.global_kill_switch || !config.adapters_enabled;
  return { ok: true, config, disabled };
}