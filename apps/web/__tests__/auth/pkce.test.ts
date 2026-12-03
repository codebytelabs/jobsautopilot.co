import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../src/app/api/v1/auth/extension/token/route';
import { useExtensionPairStore } from '../../src/lib/auth/pair-store';
import {
  s256Challenge,
  sha256Hex,
  type ExtensionPairRecord,
  type ExtensionPairStore,
} from '../../src/lib/auth/pkce';
import { verifyInternalEngineJwt } from '../../src/lib/auth/jwt';

vi.mock('@ja/db', async () => {
  const actual = await vi.importActual<typeof import('@ja/db')>('@ja/db');
  return {
    ...actual,
    getDb: (): never => {
      throw new Error('DATABASE_URL must not be required');
    },
    withTenantContext: (): never => {
      throw new Error('withTenantContext should not run');
    },
  };
});

const USER_ID = '11111111-1111-4111-8111-111111111111';
const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const PAIR_CODE = 'pair-code-plain-value-32bytes-plus';

afterEach(() => {
  useExtensionPairStore(null);
});

describe('extension PKCE', () => {
  it('uses the S256 challenge from RFC 7636', () => {
    expect(s256Challenge(VERIFIER)).toBe(CHALLENGE);
    expect(sha256Hex(PAIR_CODE)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('returns 400 when the verifier does not match the stored challenge', async () => {
    useExtensionPairStore(memoryStore(recordFor(CHALLENGE, null)));
    const response = await POST(tokenRequest(PAIR_CODE, 'b'.repeat(43)));
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('PKCE_MISMATCH');
  });

  it('returns 401 when a consumed pairing code is replayed', async () => {
    const store = memoryStore(recordFor(CHALLENGE, new Date()));
    useExtensionPairStore(store);
    const replay = await POST(tokenRequest(PAIR_CODE, VERIFIER));
    expect(replay.status).toBe(401);
    const body = (await replay.json()) as { error: { code: string } };
    expect(body.error.code).toBe('PAIR_CODE_CONSUMED');
  });

  it('issues a 15 minute JWT once and stores only the refresh hash', async () => {
    const store = memoryStore(recordFor(CHALLENGE, null));
    useExtensionPairStore(store);
    const response = await POST(tokenRequest(PAIR_CODE, VERIFIER));
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      access_token: string;
      refresh_token: string;
      token_type: string;
      expires_in: number;
    };
    expect(body.token_type).toBe('Bearer');
    expect(body.expires_in).toBe(900);
    expect(verifyInternalEngineJwt(body.access_token)?.userId).toBe(USER_ID);
    expect(store.state.refreshTokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(store.state.refreshTokenHash).not.toBe(body.refresh_token);
    const second = await POST(tokenRequest(PAIR_CODE, VERIFIER));
    expect(second.status).toBe(401);
  });
});

function tokenRequest(pairCode: string, verifier: string): Request {
  return new Request('http://localhost/api/v1/auth/extension/token', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-request-id': 'req-pkce' },
    body: JSON.stringify({ pair_code: pairCode, code_verifier: verifier }),
  });
}

function recordFor(challenge: string, consumedAt: Date | null): ExtensionPairRecord {
  return {
    id: 'pair-1',
    userId: USER_ID,
    pairCodeHash: sha256Hex(PAIR_CODE),
    codeChallenge: challenge,
    codeChallengeMethod: 'S256',
    expiresAt: new Date(Date.now() + 60_000),
    consumedAt,
    revokedAt: null,
    refreshTokenHash: null,
    refreshExpiresAt: null,
  };
}

function memoryStore(seed: ExtensionPairRecord): ExtensionPairStore & { state: ExtensionPairRecord } {
  const state: ExtensionPairRecord = { ...seed };
  return {
    state,
    async savePair(): Promise<void> {
      throw new Error('savePair is not used');
    },
    async findByPairCodeHash(hash: string): Promise<ExtensionPairRecord | null> {
      return state.pairCodeHash === hash ? { ...state } : null;
    },
    async consumePair(input): Promise<'ok' | 'replay'> {
      if (state.id !== input.id || state.consumedAt) return 'replay';
      state.consumedAt = input.consumedAt;
      state.refreshTokenHash = input.refreshTokenHash;
      state.refreshExpiresAt = input.refreshExpiresAt;
      return 'ok';
    },
    async rotateRefresh(): Promise<{ ok: false }> {
      return { ok: false };
    },
  };
}
