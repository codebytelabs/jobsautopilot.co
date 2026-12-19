export interface AuthQueryState {
  readonly rawNext: string | null;
  readonly reason: string | null;
  readonly nextPath: string;
}

export function sanitizeNextPath(raw: string | null | undefined, fallback = '/studio'): string {
  if (
    typeof raw === 'string' &&
    raw.startsWith('/') &&
    !raw.startsWith('//') &&
    !raw.startsWith('/\\') &&
    !/[\r\n]/.test(raw)
  ) {
    return raw;
  }
  return fallback;
}

export function readAuthQueryFromSearch(search: string, fallback = '/studio'): AuthQueryState {
  const params = new URLSearchParams(search);
  const rawNext = params.get('next');
  const reason = params.get('reason');
  return {
    rawNext,
    reason,
    nextPath: sanitizeNextPath(rawNext, fallback),
  };
}

export function buildAuthRouteHref(
  basePath: '/login' | '/signup',
  nextPath: string | null | undefined,
  reason: string | null | undefined,
): string {
  const params = new URLSearchParams();
  if (nextPath) params.set('next', sanitizeNextPath(nextPath));
  if (reason) params.set('reason', reason);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
