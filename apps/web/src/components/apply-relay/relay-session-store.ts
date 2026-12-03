import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const RELAY_TTL_MS = 15 * 60 * 1000;

export type RelaySessionRecord = {
  id: string;
  userId: string;
  token: string;
  codeChallenge: string;
  jobIds: readonly string[];
  expiresAt: Date;
  consumedAt: Date | null;
};

export type CreateRelaySessionInput = {
  userId: string;
  codeChallenge: string;
  jobIds: readonly string[];
  now?: Date;
};

export type RelaySessionCreated = {
  token: string;
  expiresAt: Date;
  relayPath: string;
};

export type ConsumeRelayResult =
  | { status: 'ok'; session: RelaySessionRecord }
  | { status: 'gone' }
  | { status: 'pkce_mismatch' }
  | { status: 'not_found' };

let storeOverride: Map<string, RelaySessionRecord> | null = null;
const memoryStore = new Map<string, RelaySessionRecord>();

export function useRelaySessionStore(map: Map<string, RelaySessionRecord> | null): void {
  storeOverride = map;
}

function store(): Map<string, RelaySessionRecord> {
  return storeOverride ?? memoryStore;
}

export function resetRelaySessionStore(): void {
  if (!storeOverride) memoryStore.clear();
}

export function sha256RelayHex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function s256ChallengeFromVerifier(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

export function pkceRelayMatches(verifier: string, challenge: string): boolean {
  const actual = Buffer.from(s256ChallengeFromVerifier(verifier));
  const expected = Buffer.from(challenge);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function createRelaySession(input: CreateRelaySessionInput): RelaySessionCreated {
  const now = input.now ?? new Date();
  const token = randomBytes(24).toString('base64url');
  const record: RelaySessionRecord = {
    id: randomBytes(16).toString('hex'),
    userId: input.userId,
    token,
    codeChallenge: input.codeChallenge,
    jobIds: [...input.jobIds],
    expiresAt: new Date(now.getTime() + RELAY_TTL_MS),
    consumedAt: null,
  };
  store().set(token, record);
  return { token, expiresAt: record.expiresAt, relayPath: `/relay/${token}` };
}

export function getRelaySession(token: string, now: Date = new Date()): RelaySessionRecord | 'gone' {
  const record = store().get(token);
  if (!record) return 'gone';
  if (record.consumedAt || record.expiresAt.getTime() <= now.getTime()) return 'gone';
  return record;
}

export function peekRelaySession(token: string): RelaySessionRecord | null {
  return store().get(token) ?? null;
}

export function consumeRelaySession(
  token: string,
  codeVerifier: string,
  now: Date = new Date(),
): ConsumeRelayResult {
  const record = store().get(token);
  if (!record) return { status: 'not_found' };
  if (record.consumedAt || record.expiresAt.getTime() <= now.getTime()) return { status: 'gone' };
  if (!pkceRelayMatches(codeVerifier, record.codeChallenge)) return { status: 'pkce_mismatch' };
  record.consumedAt = now;
  store().set(token, record);
  return { status: 'ok', session: { ...record, consumedAt: now } };
}

export function relaySessionGone(record: RelaySessionRecord, now: Date): boolean {
  return Boolean(record.consumedAt) || record.expiresAt.getTime() <= now.getTime();
}