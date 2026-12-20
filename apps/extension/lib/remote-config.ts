import { z } from 'zod';

const RemoteConfigSchema = z.object({
  adapters_enabled: z.boolean(),
  max_per_company_per_week: z.number().int().positive(),
  max_per_day: z.number().int().positive(),
  min_spacing_sec: z.number().int().nonnegative(),
  global_kill_switch: z.boolean(),
  disabled_adapters: z.array(z.string()).optional(),
  expires_at: z.string().optional(),
  selector_overrides: z.record(z.unknown()).optional(),
});

export const REMOTE_CONFIG_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type ExtensionRemoteConfig = z.infer<typeof RemoteConfigSchema>;

export interface CachedRemoteConfig {
  config: ExtensionRemoteConfig;
  disabled: boolean;
  fetchedAt: number;
  verified?: boolean;
}

export type RemoteConfigGateResult =
  | { ok: true; config: ExtensionRemoteConfig }
  | { ok: false; reason: 'config_missing' | 'config_unverified' | 'config_expired' | 'config_disabled' };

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

function isExpiredTimestamp(expiresAt: string | undefined, nowMs: number): boolean {
  if (!expiresAt) return false;
  const parsed = Date.parse(expiresAt);
  if (Number.isNaN(parsed)) return true;
  return nowMs > parsed;
}

export function evaluateRemoteConfigGate(
  cached: CachedRemoteConfig | null,
  adapterId: string,
  nowMs: number,
  maxAgeMs = REMOTE_CONFIG_MAX_AGE_MS,
): RemoteConfigGateResult {
  if (!cached || !cached.config) return { ok: false, reason: 'config_missing' };
  if (cached.verified === false) return { ok: false, reason: 'config_unverified' };
  const parsed = RemoteConfigSchema.safeParse(cached.config);
  if (!parsed.success) return { ok: false, reason: 'config_unverified' };
  if (!Number.isFinite(cached.fetchedAt) || cached.fetchedAt > nowMs + 60_000) {
    return { ok: false, reason: 'config_expired' };
  }
  if (nowMs - cached.fetchedAt > maxAgeMs) return { ok: false, reason: 'config_expired' };
  if (isExpiredTimestamp(parsed.data.expires_at, nowMs)) return { ok: false, reason: 'config_expired' };
  const disabledAdapters = parsed.data.disabled_adapters ?? [];
  if (
    cached.disabled ||
    parsed.data.global_kill_switch ||
    !parsed.data.adapters_enabled ||
    disabledAdapters.includes(adapterId)
  ) {
    return { ok: false, reason: 'config_disabled' };
  }
  return { ok: true, config: parsed.data };
}

export async function applySignedRemoteConfig(
  payloadJson: string,
  signatureB64: string,
  publicKeyB64: string,
  nowMs = Date.now(),
): Promise<RemoteConfigApplyResult> {
  if (!publicKeyB64 || publicKeyB64.includes('replace_with')) return { ok: false };
  const verified = await verifyEd25519Signature(payloadJson, signatureB64, publicKeyB64);
  if (!verified) return { ok: false };
  const config = parseRemoteConfigPayload(payloadJson);
  if (!config) return { ok: false };
  if (isExpiredTimestamp(config.expires_at, nowMs)) return { ok: false };
  const disabled = config.global_kill_switch || !config.adapters_enabled;
  return { ok: true, config, disabled };
}