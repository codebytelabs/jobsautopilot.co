import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const PAIR_TTL_MS = 5 * 60 * 1000;
const REFRESH_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export interface ExtensionPairRecord {
  id: string;
  userId: string;
  pairCodeHash: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  expiresAt: Date;
  consumedAt: Date | null;
  revokedAt: Date | null;
  refreshTokenHash: string | null;
  refreshExpiresAt: Date | null;
}

export interface SavePairInput {
  userId: string;
  pairCodeHash: string;
  codeChallenge: string;
  deviceLabel: string;
  expiresAt: Date;
}

export interface ConsumePairInput {
  id: string;
  consumedAt: Date;
  refreshTokenHash: string;
  refreshExpiresAt: Date;
}

export interface RotateRefreshInput {
  currentHash: string;
  nextHash: string;
  refreshExpiresAt: Date;
  now: Date;
}

export interface ExtensionPairStore {
  savePair(input: SavePairInput): Promise<void>;
  findByPairCodeHash(pairCodeHash: string): Promise<ExtensionPairRecord | null>;
  consumePair(input: ConsumePairInput): Promise<'ok' | 'replay'>;
  rotateRefresh(input: RotateRefreshInput): Promise<{ ok: true; userId: string } | { ok: false }>;
}

export type PairDecision =
  | { status: 'ok' }
  | { status: 400; error: 'PKCE_MISMATCH' }
  | { status: 401; error: 'PAIR_CODE_INVALID' | 'PAIR_CODE_CONSUMED' };

export type PairFailure = 'PKCE_MISMATCH' | 'PAIR_CODE_INVALID' | 'PAIR_CODE_CONSUMED';

export type PairExchangeResult =
  | { ok: true; userId: string; refreshToken: string }
  | { ok: false; status: 400 | 401; error: PairFailure };

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function s256Challenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

export function pkceMatches(verifier: string, challenge: string): boolean {
  const actual = Buffer.from(s256Challenge(verifier));
  const expected = Buffer.from(challenge);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function generatePairCode(): string {
  return randomBytes(32).toString('base64url');
}

export function generateRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

export function decidePairExchange(
  record: ExtensionPairRecord | null,
  verifier: string,
  now: Date,
): PairDecision {
  if (!record || record.revokedAt || record.expiresAt.getTime() <= now.getTime()) {
    return { status: 401, error: 'PAIR_CODE_INVALID' };
  }
  if (record.consumedAt) return { status: 401, error: 'PAIR_CODE_CONSUMED' };
  if (record.codeChallengeMethod !== 'S256' || !pkceMatches(verifier, record.codeChallenge)) {
    return { status: 400, error: 'PKCE_MISMATCH' };
  }
  return { status: 'ok' };
}

export async function issuePairCode(
  store: ExtensionPairStore,
  input: { userId: string; codeChallenge: string; deviceLabel: string; now: Date },
): Promise<{ pair_code: string; expires_in_sec: 300 }> {
  const pairCode = generatePairCode();
  await store.savePair({
    userId: input.userId,
    pairCodeHash: sha256Hex(pairCode),
    codeChallenge: input.codeChallenge,
    deviceLabel: input.deviceLabel,
    expiresAt: new Date(input.now.getTime() + PAIR_TTL_MS),
  });
  return { pair_code: pairCode, expires_in_sec: 300 };
}

export async function exchangePairCode(
  store: ExtensionPairStore,
  input: { pairCode: string; verifier: string; now: Date },
): Promise<PairExchangeResult> {
  const record = await store.findByPairCodeHash(sha256Hex(input.pairCode));
  const decision = decidePairExchange(record, input.verifier, input.now);
  if (decision.status !== 'ok' || !record) return failedPair(decision);
  const refreshToken = generateRefreshToken();
  const consumed = await store.consumePair({
    id: record.id,
    consumedAt: input.now,
    refreshTokenHash: sha256Hex(refreshToken),
    refreshExpiresAt: new Date(input.now.getTime() + REFRESH_TTL_MS),
  });
  if (consumed !== 'ok') return { ok: false, status: 401, error: 'PAIR_CODE_CONSUMED' };
  return { ok: true, userId: record.userId, refreshToken };
}

export async function rotateRefreshToken(
  store: ExtensionPairStore,
  refreshToken: string,
  now: Date,
): Promise<PairExchangeResult> {
  const next = generateRefreshToken();
  const rotated = await store.rotateRefresh({
    currentHash: sha256Hex(refreshToken),
    nextHash: sha256Hex(next),
    refreshExpiresAt: new Date(now.getTime() + REFRESH_TTL_MS),
    now,
  });
  if (!rotated.ok) return { ok: false, status: 401, error: 'PAIR_CODE_INVALID' };
  return { ok: true, userId: rotated.userId, refreshToken: next };
}

function failedPair(decision: PairDecision): PairExchangeResult {
  if (decision.status === 'ok') return { ok: false, status: 401, error: 'PAIR_CODE_INVALID' };
  return { ok: false, status: decision.status, error: decision.error };
}
