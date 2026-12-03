import { describe, expect, it } from 'vitest';
import { applySignedRemoteConfig } from '../lib/remote-config';
import {
  buildDefaultExtensionConfig,
  generateEphemeralEd25519Fixture,
  serializeExtensionConfigPayload,
  signExtensionConfigPayload,
} from '../../web/src/app/api/v1/extension/config/signing';

describe('signed remote config', () => {
  it('accepts a valid signature and default caps', async () => {
    const { privateKeyPem, publicKeyB64 } = generateEphemeralEd25519Fixture();
    const payload = serializeExtensionConfigPayload(buildDefaultExtensionConfig());
    const sig = signExtensionConfigPayload(payload, privateKeyPem);
    const applied = await applySignedRemoteConfig(payload, sig, publicKeyB64);
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    expect(applied.disabled).toBe(false);
    expect(applied.config.max_per_day).toBe(15);
  });

  it('rejects tampered payload bytes', async () => {
    const { privateKeyPem, publicKeyB64 } = generateEphemeralEd25519Fixture();
    const payload = serializeExtensionConfigPayload(buildDefaultExtensionConfig());
    const sig = signExtensionConfigPayload(payload, privateKeyPem);
    const tampered = payload.replace('15', '99');
    const applied = await applySignedRemoteConfig(tampered, sig, publicKeyB64);
    expect(applied).toEqual({ ok: false });
  });

  it('disables adapters when global_kill_switch is true', async () => {
    const { privateKeyPem, publicKeyB64 } = generateEphemeralEd25519Fixture();
    const body = JSON.parse(
      serializeExtensionConfigPayload(buildDefaultExtensionConfig()),
    ) as Record<string, unknown>;
    body.global_kill_switch = true;
    const payload = JSON.stringify(body);
    const sig = signExtensionConfigPayload(payload, privateKeyPem);
    const applied = await applySignedRemoteConfig(payload, sig, publicKeyB64);
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    expect(applied.disabled).toBe(true);
  });

  it('signs config payloads for extension verification', () => {
    const { privateKeyPem, publicKeyB64 } = generateEphemeralEd25519Fixture();
    const payload = serializeExtensionConfigPayload(buildDefaultExtensionConfig());
    const sig = signExtensionConfigPayload(payload, privateKeyPem);
    expect(publicKeyB64.length).toBeGreaterThan(10);
    expect(sig.length).toBeGreaterThan(10);
    expect(payload).toContain('"adapters_enabled":true');
  });
});