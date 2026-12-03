import { NextResponse, type NextRequest } from 'next/server';
import { applySecurityHeaders, hasPresentedCredential, requiresAuth, resolveRequestId } from './lib/auth/request-guard';

export function middleware(request: NextRequest): NextResponse {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-request-id', requestId);
  if (requiresAuth(request.nextUrl.pathname) && !hasPresentedCredential(request.headers)) {
    return unauthenticated(request, requestId);
  }
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  applySecurityHeaders(response.headers, requestId);
  return response;
}

function unauthenticated(request: NextRequest, requestId: string): NextResponse {
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const response = NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Authentication required.', request_id: requestId } },
      { status: 401 },
    );
    applySecurityHeaders(response.headers, requestId);
    return response;
  }
  const redirectUrl = new URL('/', request.url);
  redirectUrl.searchParams.set('sign_in', 'required');
  const response = NextResponse.redirect(redirectUrl);
  applySecurityHeaders(response.headers, requestId);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
