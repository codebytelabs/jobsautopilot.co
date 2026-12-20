import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookieValue } from '../auth/request-guard';

export const GUEST_METER_COOKIE_NAME = 'ja_anon_meter' as const;
export const GUEST_FREE_EXPORT_LIMIT = 3;
export const GUEST_FREE_DOWNLOAD_LIMIT = GUEST_FREE_EXPORT_LIMIT;
export const LOGGED_IN_FREE_DOWNLOAD_LIMIT = 3;
export const FREE_ALTERNATIVES = ['copy_plain_text', 'browser_print', 'copy_json'] as const;

const DEV_FALLBACK_SECRET = 'ja-dev-anon-meter-secret-not-for-prod-32c';
const COOKIE_MAX_AGE_SEC = 30 * 24 * 60 * 60;

export interface GuestMeterPayload {
  anonId: string;
  usedCount: number;
  firstDownloadAt: string | null;
  lastArtifactSha256: string | null;
}

export type GuestMeterInspectResult =
  | { status: 'missing' }
  | { status: 'invalid' }
  | { status: 'valid'; payload: GuestMeterPayload };

export interface GuestAuthRequiredBody {
  error: 'AUTH_REQUIRED_FOR_MORE_EXPORTS';
  freeDownloadsRemaining: number;
  loginRequired: true;
}

export function getGuestMeterSecret(): string {
  const secret = process.env['BETTER_AUTH_SECRET'];
  if (secret && secret.length > 0) return secret;
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('BETTER_AUTH_SECRET is required in production for ja_anon_meter.');
  }
  return DEV_FALLBACK_SECRET;
}

function hmacSign(encodedPayload: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedPayload, 'utf8').digest('base64url');
}

function safeEqualUtf8(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function isValidPayload(raw: unknown): raw is GuestMeterPayload {
  if (typeof raw !== 'object' || raw === null) return false;
  const rec = raw as Record<string, unknown>;
  const validAnon = typeof rec['anonId'] === 'string' && rec['anonId'].length >= 8 && rec['anonId'].length <= 128;
  const validCount =
    typeof rec['usedCount'] === 'number' && Number.isInteger(rec['usedCount']) && rec['usedCount'] >= 0;
  const validFirst = rec['firstDownloadAt'] === null || typeof rec['firstDownloadAt'] === 'string';
  const validSha = rec['lastArtifactSha256'] === null || typeof rec['lastArtifactSha256'] === 'string';
  return validAnon && validCount && validFirst && validSha;
}

export function signGuestMeter(payload: GuestMeterPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = hmacSign(encoded, getGuestMeterSecret());
  return `${encoded}.${sig}`;
}

export function verifyGuestMeter(token: string | null | undefined): GuestMeterPayload | null {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = hmacSign(encoded, getGuestMeterSecret());
  if (!safeEqualUtf8(sig, expected)) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    return isValidPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function createFreshGuestMeterPayload(): GuestMeterPayload {
  return {
    anonId: randomUUID(),
    usedCount: 0,
    firstDownloadAt: null,
    lastArtifactSha256: null,
  };
}

export function inspectGuestMeterCookie(request: Request): GuestMeterInspectResult {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return { status: 'missing' };
  const raw = cookieValue(cookieHeader, GUEST_METER_COOKIE_NAME);
  if (!raw) return { status: 'missing' };
  const payload = verifyGuestMeter(decodeURIComponent(raw));
  return payload ? { status: 'valid', payload } : { status: 'invalid' };
}

function cookieSecuritySuffix(): string {
  return process.env['NODE_ENV'] === 'production' ? '; Secure' : '';
}

export function buildGuestMeterSetCookieHeader(payload: GuestMeterPayload): string {
  const value = encodeURIComponent(signGuestMeter(payload));
  return `${GUEST_METER_COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE_SEC}${cookieSecuritySuffix()}`;
}

export function buildClearGuestMeterCookieHeader(): string {
  return `${GUEST_METER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${cookieSecuritySuffix()}`;
}

export function buildGuestAuthRequiredBody(): GuestAuthRequiredBody {
  return {
    error: 'AUTH_REQUIRED_FOR_MORE_EXPORTS',
    freeDownloadsRemaining: LOGGED_IN_FREE_DOWNLOAD_LIMIT - GUEST_FREE_DOWNLOAD_LIMIT,
    loginRequired: true,
  };
}
