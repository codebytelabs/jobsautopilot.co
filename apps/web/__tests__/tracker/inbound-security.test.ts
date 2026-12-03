import { describe, expect, it } from 'vitest';
import {
  createInboundDedupeStore,
  inboundDedupeKey,
  isWithinReplayWindow,
  passesEmailAuth,
  resolveInboundUserId,
  verifyWebhookHmac,
} from '../../src/app/api/v1/inbound/email/verifier';

describe('inbound email security helpers', () => {
  it('does not invent a user id when the webhook database is unset', async () => {
    await expect(resolveInboundUserId('0123456789abcdef01234567')).resolves.toBeNull();
  });

  it('returns the id from the webhook lookup and nothing else', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    await expect(resolveInboundUserId('token-1', async () => id)).resolves.toBe(id);
    await expect(resolveInboundUserId('token-1', async () => null)).resolves.toBeNull();
  });

  it('rejects when both SPF and DKIM fail', () => {
    expect(passesEmailAuth(false, false)).toBe(false);
    expect(passesEmailAuth(true, false)).toBe(true);
    expect(passesEmailAuth(false, true)).toBe(true);
  });

  it('dedupes on user_id + message_id', () => {
    const store = createInboundDedupeStore();
    const key = inboundDedupeKey('user-1', '<msg@ats>');
    expect(store.has(key)).toBe(false);
    store.add(key);
    expect(store.has(key)).toBe(true);
  });

  it('rejects replay timestamps older than five minutes', () => {
    const now = Date.parse('2025-12-01T12:00:00.000Z');
    expect(isWithinReplayWindow('2025-12-01T11:55:00.000Z', now)).toBe(true);
    expect(isWithinReplayWindow('2025-12-01T11:53:59.000Z', now)).toBe(false);
  });

  it('verifies HMAC-SHA256 of raw body', async () => {
    const secret = 'test-inbound-hmac-secret-32chars!!';
    const raw = '{"uid_token":"0123456789abcdef01234567","ping":true}';
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    await expect(verifyWebhookHmac(raw, `sha256=${hex}`, secret)).resolves.toBe(true);
    await expect(verifyWebhookHmac(raw, 'sha256=deadbeef', secret)).resolves.toBe(false);
  });
});