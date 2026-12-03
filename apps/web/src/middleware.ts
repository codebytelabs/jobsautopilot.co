import { NextResponse, type NextRequest } from 'next/server';
import {
  applySecurityHeaders,
  contentSecurityPolicy,
  hasPresentedCredential,
  requiresAuth,
  resolveRequestId,
} from './lib/auth/request-guard';

export function middleware(request: NextRequest): NextResponse {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const { headers, csp } = forwardedHeaders(request, requestId);
  if (requiresAuth(request.nextUrl.pathname) && !hasPresentedCredential(request.headers)) {
    return unauthenticated(request, requestId, csp);
  }
  const response = NextResponse.next({ request: { headers } });
  applySecurityHeaders(response.headers, requestId, csp);
  return response;
}

function forwardedHeaders(request: NextRequest, requestId: string): { headers: Headers; csp: string } {
  const nonce = btoa(crypto.randomUUID());
  const csp = contentSecurityPolicy(nonce);
  const headers = new Headers(request.headers);
  headers.set('x-request-id', requestId);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  return { headers, csp };
}

function unauthenticated(request: NextRequest, requestId: string, csp: string): NextResponse {
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const response = NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Authentication required.', request_id: requestId } },
      { status: 401 },
    );
    applySecurityHeaders(response.headers, requestId, csp);
    return response;
  }
  const redirectUrl = new URL('/', request.url);
  redirectUrl.searchParams.set('sign_in', 'required');
  const response = NextResponse.redirect(redirectUrl);
  applySecurityHeaders(response.headers, requestId, csp);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
