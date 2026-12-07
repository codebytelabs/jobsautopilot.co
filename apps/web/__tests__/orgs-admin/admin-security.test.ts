import { createHmac, createPublicKey, verify } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getAdminHealth } from '../../src/app/api/v1/admin/health/route';
import { POST as postKillSwitch } from '../../src/app/api/v1/admin/kill-switch/route';
import { GET as getExtensionConfig } from '../../src/app/api/v1/extension/config/route';
import {
  getExtensionRuntimeState,
  resetExtensionRuntimeStateForTests,
} from '../../src/app/api/v1/extension/config/runtime-state';
import {
  ConfigSchema,
  generateEphemeralEd25519Fixture,
} from '../../src/app/api/v1/extension/config/signing';
import { signInternalEngineJwt } from '../../src/lib/auth/jwt';

const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '22222222-2222-4222-8222-222222222222';
const REQ_ID = 'req-admin-security-01';

const mockGetSession = vi.hoisted(() => vi.fn());

vi.mock('../../src/lib/auth/server', () => ({
  getAuth: () => ({
    api: {
      getSession: mockGetSession,
    },
  }),
}));

function signAdminRoleJwt(userId: string, requestId: string, role: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      iss: 'jobsautopilot-web',
      aud: 'jobsautopilot-engine',
      sub: userId,
      rid: requestId,
      role,
      iat: now,
      exp: now + 300,
      jti: globalThis.crypto.randomUUID(),
    }),
  ).toString('base64url');
  const secret = process.env.INTERNAL_JWT_SIGNING_SECRET ?? '';
  const sig = createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function verifyEd25519RawB64(payloadJson: string, sigB64: string, publicKeyB64: string): boolean {
  const rawPub = Buffer.from(publicKeyB64, 'base64');
  const spkiPrefix = Buffer.from('302a300506032b6570032100', 'hex');
  const key = createPublicKey({
    key: Buffer.concat([spkiPrefix, rawPub]),
    format: 'der',
    type: 'spki',
  });
  return verify(null, Buffer.from(payloadJson, 'utf8'), key, Buffer.from(sigB64, 'base64'));
}

describe('admin security & live extension kill-switch store', () => {
  const prevAdmins = process.env.PLATFORM_ADMIN_EMAILS;
  const prevSigningKey = process.env.EXTENSION_ED25519_PRIVATE_KEY_PEM;

  beforeEach(() => {
    resetExtensionRuntimeStateForTests();
    mockGetSession.mockReset();
    process.env.PLATFORM_ADMIN_EMAILS = 'security@jobsautopilot.co, ops-admin@jobsautopilot.co';
  });

  afterEach(() => {
    resetExtensionRuntimeStateForTests();
    if (prevAdmins === undefined) delete process.env.PLATFORM_ADMIN_EMAILS;
    else process.env.PLATFORM_ADMIN_EMAILS = prevAdmins;
    if (prevSigningKey === undefined) delete process.env.EXTENSION_ED25519_PRIVATE_KEY_PEM;
    else process.env.EXTENSION_ED25519_PRIVATE_KEY_PEM = prevSigningKey;
  });

  it('rejects unauthenticated callers with 401 UNAUTHORIZED', async () => {
    const res = await postKillSwitch(
      new Request('http://localhost/api/v1/admin/kill-switch', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-ja-platform-role': 'platform_admin',
        },
        body: JSON.stringify({ release_version: 'rc-1', disabled_adapter: 'greenhouse' }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it('returns 403 FORBIDDEN when a non-admin session spoofs x-ja-platform-role', async () => {
    mockGetSession.mockResolvedValue({
      user: { id: USER_ID, email: 'attacker@example.com' },
    });

    const killRes = await postKillSwitch(
      new Request('http://localhost/api/v1/admin/kill-switch', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: 'ja.session_token=user-session',
          'x-ja-platform-role': 'platform_admin',
          'x-request-id': REQ_ID,
        },
        body: JSON.stringify({ release_version: 'rc-spoof', disabled_adapter: 'greenhouse' }),
      }),
    );
    expect(killRes.status).toBe(403);
    const killJson = (await killRes.json()) as { error: { code: string } };
    expect(killJson.error.code).toBe('FORBIDDEN');

    const healthRes = await getAdminHealth(
      new Request('http://localhost/api/v1/admin/health', {
        method: 'GET',
        headers: {
          cookie: 'ja.session_token=user-session',
          'x-ja-platform-role': 'platform_admin',
        },
      }),
    );
    expect(healthRes.status).toBe(403);
    expect(getExtensionRuntimeState().disabledAdapters).toEqual([]);
  });

  it('returns 403 FORBIDDEN for standard internal user JWT even with spoofed header', async () => {
    const userJwt = signInternalEngineJwt(USER_ID, REQ_ID);
    const res = await postKillSwitch(
      new Request('http://localhost/api/v1/admin/kill-switch', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${userJwt}`,
          'x-ja-platform-role': 'platform_admin',
        },
        body: JSON.stringify({ release_version: 'rc-jwt-spoof', disabled_adapter: 'lever' }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it('denies all session users with 403 FORBIDDEN when PLATFORM_ADMIN_EMAILS is empty', async () => {
    process.env.PLATFORM_ADMIN_EMAILS = '   ';
    mockGetSession.mockResolvedValue({
      user: { id: ADMIN_ID, email: 'ops-admin@jobsautopilot.co' },
    });

    const res = await getAdminHealth(
      new Request('http://localhost/api/v1/admin/health', {
        method: 'GET',
        headers: { cookie: 'ja.session_token=admin-session' },
      }),
    );
    expect(res.status).toBe(403);
  });

  it('updates runtime state and signed /api/v1/extension/config for verified admin', async () => {
    const { privateKeyPem, publicKeyB64 } = generateEphemeralEd25519Fixture();
    process.env.EXTENSION_ED25519_PRIVATE_KEY_PEM = privateKeyPem;
    mockGetSession.mockResolvedValue({ user: { id: ADMIN_ID, email: 'Ops-Admin@JobsAutopilot.co' } });

    const publishRes = await postKillSwitch(
      new Request('http://localhost/api/v1/admin/kill-switch', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: 'ja.session_token=admin-session',
          'x-request-id': REQ_ID,
        },
        body: JSON.stringify({
          release_version: 'rc-2026-12-05',
          disabled_adapter: 'greenhouse',
          global_kill_switch: true,
        }),
      }),
    );
    expect(publishRes.status).toBe(201);

    const state = getExtensionRuntimeState();
    expect(state.globalKillSwitch).toBe(true);
    expect(state.disabledAdapters).toEqual(['greenhouse']);
    expect(state.releaseVersion).toBe('rc-2026-12-05');
    expect(state.updatedAt).not.toBeNull();

    const healthRes = await getAdminHealth(
      new Request('http://localhost/api/v1/admin/health', {
        method: 'GET',
        headers: { cookie: 'ja.session_token=admin-session' },
      }),
    );
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { global_kill_switch: boolean; disabled_adapters: string[] };
    expect(healthJson.global_kill_switch).toBe(true);
    expect(healthJson.disabled_adapters).toEqual(['greenhouse']);

    const configRes = await getExtensionConfig(new Request('http://localhost/api/v1/extension/config'));
    expect(configRes.status).toBe(200);
    const configJson = (await configRes.json()) as {
      payload_json: string;
      ed25519_sig_b64: string;
      kill_switches: { global: boolean; disabled_adapters: string[] };
      adapters: { enabled: boolean; disabled: string[] };
    };
    expect(configJson.kill_switches.global).toBe(true);
    expect(configJson.kill_switches.disabled_adapters).toEqual(['greenhouse']);
    expect(configJson.adapters.enabled).toBe(false);
    expect(verifyEd25519RawB64(configJson.payload_json, configJson.ed25519_sig_b64, publicKeyB64)).toBe(true);
    const parsedPayload = ConfigSchema.parse(JSON.parse(configJson.payload_json));
    expect(parsedPayload.global_kill_switch).toBe(true);
    expect(parsedPayload.disabled_adapters).toEqual(['greenhouse']);
    expect(parsedPayload.adapters_enabled).toBe(false);
  });

  it('allows verified internal signed JWT with role=platform_admin', async () => {
    const adminJwt = signAdminRoleJwt(ADMIN_ID, REQ_ID, 'platform_admin');
    const res = await postKillSwitch(
      new Request('http://localhost/api/v1/admin/kill-switch', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminJwt}`,
        },
        body: JSON.stringify({ release_version: 'rc-internal-1', disabled_adapter: 'workday' }),
      }),
    );
    expect(res.status).toBe(201);
    expect(getExtensionRuntimeState().disabledAdapters).toEqual(['workday']);
  });
});
