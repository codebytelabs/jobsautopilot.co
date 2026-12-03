import { createHmac, timingSafeEqual } from 'node:crypto';
import { REQUEST_ID_PATTERN } from './request-guard';

const ISSUER = 'jobsautopilot-web';
const AUDIENCE = 'jobsautopilot-engine';
const ACCESS_SECONDS = 15 * 60;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface InternalJwtClaims {
  userId: string;
  requestId: string;
}

export function signInternalEngineJwt(
  userId: string,
  requestId: string,
  nowSeconds = unixSeconds(),
): string {
  if (!UUID_RE.test(userId)) throw new Error('userId must be a UUID');
  if (!REQUEST_ID_PATTERN.test(requestId)) throw new Error('requestId is invalid');
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(
    JSON.stringify({
      iss: ISSUER,
      aud: AUDIENCE,
      sub: userId,
      rid: requestId,
      iat: nowSeconds,
      exp: nowSeconds + ACCESS_SECONDS,
      jti: globalThis.crypto.randomUUID(),
    }),
  );
  const unsigned = `${header}.${payload}`;
  const signature = createHmac('sha256', signingSecret()).update(unsigned).digest('base64url');
  return `${unsigned}.${signature}`;
}

export function verifyInternalEngineJwt(
  token: string,
  nowSeconds = unixSeconds(),
): InternalJwtClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;
  if (!headerIsHs256(headerPart) || !signatureMatches(headerPart, payloadPart, signaturePart)) {
    return null;
  }
  return readPayload(payloadPart, nowSeconds);
}

export function internalEngineAuthHeaders(userId: string, requestId: string): Headers {
  const token = signInternalEngineJwt(userId, requestId);
  const headers = new Headers();
  headers.set('x-request-id', requestId);
  headers.set('x-ja-user-id', token);
  headers.set('authorization', `Bearer ${token}`);
  return headers;
}

function unixSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function signingSecret(): string {
  const secret = process.env.INTERNAL_JWT_SIGNING_SECRET ?? '';
  if (secret.length < 32) {
    throw new Error('INTERNAL_JWT_SIGNING_SECRET must be at least 32 characters');
  }
  return secret;
}

function b64url(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function headerIsHs256(segment: string): boolean {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
    return isRecord(parsed) && parsed.alg === 'HS256' && parsed.typ === 'JWT';
  } catch {
    return false;
  }
}

function signatureMatches(header: string, payload: string, signature: string): boolean {
  const secret = process.env.INTERNAL_JWT_SIGNING_SECRET ?? '';
  if (secret.length < 32) return false;
  const expected = createHmac('sha256', secret).update(`${header}.${payload}`).digest();
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function readPayload(segment: string, nowSeconds: number): InternalJwtClaims | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed.iss !== ISSUER || parsed.aud !== AUDIENCE) return null;
  if (typeof parsed.sub !== 'string' || !UUID_RE.test(parsed.sub)) return null;
  if (typeof parsed.rid !== 'string' || !REQUEST_ID_PATTERN.test(parsed.rid)) return null;
  if (typeof parsed.jti !== 'string' || parsed.jti.length < 1) return null;
  if (!validWindow(parsed.iat, parsed.exp, nowSeconds)) return null;
  return { userId: parsed.sub, requestId: parsed.rid };
}

function validWindow(iat: unknown, exp: unknown, nowSeconds: number): boolean {
  if (typeof iat !== 'number' || typeof exp !== 'number') return false;
  if (!Number.isInteger(iat) || !Number.isInteger(exp)) return false;
  if (exp <= nowSeconds) return false;
  return exp - iat > 0 && exp - iat <= ACCESS_SECONDS;
}
