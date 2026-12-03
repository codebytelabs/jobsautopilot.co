import { jsonError } from './http';
import { verifyInternalEngineJwt } from './jwt';
import { authorizationBearer, hasSessionCookie, resolveRequestId } from './request-guard';
import { getAuth } from './server';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export { internalEngineAuthHeaders, signInternalEngineJwt } from './jwt';

export async function withAuthenticatedTenant(
  req: Request,
  handler: (ctx: { userId: string; requestId: string }) => Promise<Response>,
): Promise<Response> {
  const requestId = resolveRequestId(req.headers.get('x-request-id'));
  const userId = await resolveUserId(req);
  if (!userId) return jsonError(401, 'UNAUTHORIZED', 'Authentication required.', requestId);
  return handler({ userId, requestId });
}

async function resolveUserId(req: Request): Promise<string | null> {
  const bearer = authorizationBearer(req.headers.get('authorization'));
  if (bearer) return verifyInternalEngineJwt(bearer)?.userId ?? null;
  if (!hasSessionCookie(req.headers.get('cookie'))) return null;
  const session = await getAuth().api.getSession({ headers: req.headers });
  const userId = session?.user.id;
  return userId && UUID_RE.test(userId) ? userId : null;
}
