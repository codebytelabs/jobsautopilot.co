export const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{1,80}$/;

// v2 workspace shell routes (/autopilot, /jobs, /applications, /profiles, /settings,
// /onboarding and the legacy redirects) render local-workspace state only. Every data
// and privacy mutation goes through /api/v1/*, which stays fully authenticated below.
const APP_PATHS = ['/relay', '/offers', '/org', '/admin'] as const;

export const SESSION_COOKIE_NAMES = [
  '__Secure-ja.session_token',
  'ja.session_token',
  '__Secure-ja-session_token',
  'ja-session_token',
] as const;

const SECURITY_HEADER_VALUES: readonly (readonly [string, string])[] = [
  ['Strict-Transport-Security', 'max-age=63072000; includeSubDomains'],
  ['X-Frame-Options', 'DENY'],
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
];

export function resolveRequestId(header: string | null): string {
  const trimmed = header?.trim() ?? '';
  if (REQUEST_ID_PATTERN.test(trimmed)) return trimmed;
  return globalThis.crypto.randomUUID();
}

export function requiresAuth(pathname: string): boolean {
  if (pathname === '/' || pathname === '/api/auth' || pathname.startsWith('/api/auth/')) return false;
  if (pathname === '/api/public' || pathname.startsWith('/api/public/')) return false;
  if (pathname === '/api/v1/auth/extension/token') return false;
  if (pathname === '/api/v1' || pathname.startsWith('/api/v1/')) return true;
  return APP_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function cookieValue(cookieHeader: string, name: string): string | null {
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    const splitAt = trimmed.indexOf('=');
    if (splitAt === -1 || trimmed.slice(0, splitAt) !== name) continue;
    const value = trimmed.slice(splitAt + 1);
    if (value.length > 0) return value;
  }
  return null;
}

export function authorizationBearer(header: string | null): string | null {
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export function hasSessionCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return SESSION_COOKIE_NAMES.some((name) => cookieValue(cookieHeader, name) !== null);
}

export function hasPresentedCredential(headers: Headers): boolean {
  if (authorizationBearer(headers.get('authorization'))) return true;
  return hasSessionCookie(headers.get('cookie'));
}

export function contentSecurityPolicy(_nonce: string): string {
  const devEval = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';
  return [
    "default-src 'self'",
    // Prerendered Next.js HTML routes do not attach per-request nonces to _next/static chunks
    // or RSC flight hydration payloads, so strict-dynamic blocks 'self' in production.
    `script-src 'self' 'unsafe-inline'${devEval}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}

export function applySecurityHeaders(headers: Headers, requestId: string, csp: string): void {
  headers.set('x-request-id', requestId);
  headers.set('Content-Security-Policy', csp);
  for (const [key, value] of SECURITY_HEADER_VALUES) headers.set(key, value);
}
