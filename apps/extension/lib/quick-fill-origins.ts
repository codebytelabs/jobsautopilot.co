export const DEFAULT_APP_ORIGINS: readonly string[] = [
  'https://jobsautopilot.co',
  'https://jobsautopilot-iota.vercel.app',
];

export const ASHBY_TARGET_ORIGIN = 'https://jobs.ashbyhq.com' as const;

export const DEFAULT_TARGET_ORIGINS: readonly string[] = [ASHBY_TARGET_ORIGIN];

const TRACKING_PARAM_RE = /^(utm_[a-z0-9_]+|ref|ref_src|gh_src|source|fbclid|gclid|mc_cid|mc_eid)$/i;

const ASHBY_JOB_PATH_RE = /^\/[a-z0-9][a-z0-9_-]*\/[a-z0-9][a-z0-9._-]*(?:\/application)?\/?$/i;

declare const __JA_ALLOW_LOOPBACK_HTTP__: boolean;

export function normalizeExactOrigin(raw: string, allowLoopbackHttp = false): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.username || parsed.password) return null;
    if (parsed.protocol === 'https:') return parsed.origin;
    if (__JA_ALLOW_LOOPBACK_HTTP__ && allowLoopbackHttp && parsed.protocol === 'http:') {
      if (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') {
        return parsed.origin;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function isAllowedOrigin(
  origin: string,
  allowedOrigins: readonly string[],
  allowLoopbackHttp = false,
): boolean {
  const normalized = normalizeExactOrigin(origin, allowLoopbackHttp);
  if (!normalized) return false;
  return allowedOrigins.includes(normalized);
}

export function extractOriginFromUrl(rawUrl: string | undefined, allowLoopbackHttp = false): string | null {
  if (!rawUrl) return null;
  return normalizeExactOrigin(rawUrl, allowLoopbackHttp);
}

export function isValidExternalProfileUrl(raw: string | undefined): boolean {
  if (!raw || !raw.trim()) return true;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export function canonicalizePostingUrl(
  rawUrl: string,
  allowedTargetOrigins: readonly string[],
  allowLoopbackHttp = false,
): { origin: string; canonicalUrl: string } | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.username || parsed.password) return null;
  const origin = normalizeExactOrigin(parsed.origin, allowLoopbackHttp);
  if (!origin || !allowedTargetOrigins.includes(origin)) return null;
  if (origin === ASHBY_TARGET_ORIGIN && !ASHBY_JOB_PATH_RE.test(parsed.pathname)) {
    return null;
  }
  const cleanParams = new URLSearchParams();
  for (const [key, value] of parsed.searchParams.entries()) {
    if (!TRACKING_PARAM_RE.test(key)) cleanParams.append(key, value);
  }
  cleanParams.sort();
  const normalizedPath = parsed.pathname.replace(/\/application\/?$/i, '').replace(/\/+$/, '') || '/';
  const query = cleanParams.toString();
  return {
    origin,
    canonicalUrl: `${origin}${normalizedPath}${query ? `?${query}` : ''}`,
  };
}

export function postingUrlsMatch(
  expectedCanonicalUrl: string,
  actualPageUrl: string,
  allowedTargetOrigins: readonly string[],
  allowLoopbackHttp = false,
): boolean {
  const actual = canonicalizePostingUrl(actualPageUrl, allowedTargetOrigins, allowLoopbackHttp);
  if (!actual) return false;
  return actual.canonicalUrl === expectedCanonicalUrl;
}

export function toMatchPattern(origin: string): string {
  return `${origin}/*`;
}

export function isAshbyHostname(
  rawUrl: string,
  allowedTargetOrigins: readonly string[],
  allowLoopbackHttp = false,
): boolean {
  const origin = extractOriginFromUrl(rawUrl, allowLoopbackHttp);
  return origin !== null && allowedTargetOrigins.includes(origin);
}
