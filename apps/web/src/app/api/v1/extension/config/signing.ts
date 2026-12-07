import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { z } from 'zod';

export const ConfigSchema = z.object({
  adapters_enabled: z.boolean(),
  max_per_company_per_week: z.literal(3),
  max_per_day: z.literal(15),
  min_spacing_sec: z.literal(120),
  global_kill_switch: z.boolean(),
  disabled_adapters: z.array(z.string()).default([]),
  selector_overrides: z.record(z.unknown()).optional(),
});

export type ExtensionConfigPayload = z.infer<typeof ConfigSchema>;

export function buildDefaultExtensionConfig(
  overrides?: Partial<
    Pick<ExtensionConfigPayload, 'global_kill_switch' | 'disabled_adapters' | 'adapters_enabled'>
  >,
): ExtensionConfigPayload {
  const globalKillSwitch = overrides?.global_kill_switch ?? false;
  const disabledAdapters = overrides?.disabled_adapters ?? [];
  const adaptersEnabled = overrides?.adapters_enabled ?? !globalKillSwitch;
  return {
    adapters_enabled: adaptersEnabled,
    max_per_company_per_week: 3,
    max_per_day: 15,
    min_spacing_sec: 120,
    global_kill_switch: globalKillSwitch,
    disabled_adapters: [...disabledAdapters],
    selector_overrides: {},
  };
}

export function serializeExtensionConfigPayload(config: ExtensionConfigPayload): string {
  return JSON.stringify(config);
}

export function ed25519RawPublicKeyB64(publicKey: KeyObject): string {
  const der = publicKey.export({ type: 'spki', format: 'der' });
  return Buffer.from(der.subarray(der.length - 32)).toString('base64');
}

export function ed25519RawPublicKeyB64FromPrivatePem(privateKeyPem: string): string {
  const privateKey = createPrivateKey(privateKeyPem);
  const publicKey = createPublicKey(privateKey);
  return ed25519RawPublicKeyB64(publicKey);
}

export function signExtensionConfigPayload(payloadJson: string, privateKeyPem: string): string {
  const privateKey = createPrivateKey(privateKeyPem);
  const signature = sign(null, Buffer.from(payloadJson, 'utf8'), privateKey);
  return signature.toString('base64');
}

export function generateEphemeralEd25519Fixture(): {
  privateKeyPem: string;
  publicKeyB64: string;
} {
  const pair = generateKeyPairSync('ed25519');
  const privateKeyPem = pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const publicKeyB64 = ed25519RawPublicKeyB64(pair.publicKey);
  return { privateKeyPem, publicKeyB64 };
}
