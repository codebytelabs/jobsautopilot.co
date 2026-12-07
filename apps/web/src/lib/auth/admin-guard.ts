import { jsonError } from './http';
import { verifyInternalEngineJwt } from './jwt';
import { authorizationBearer } from './request-guard';
import { getAuth } from './server';

export interface AdminTenantContext {
  userId: string;
  requestId: string;
}

export type AdminGuardResult =
  | { ok: true; email: string }
  | { ok: false; response: Response };

function parseAdminAllowlist(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  const emails = raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
  return new Set(emails);
}

function readJwtRole(token: string): { role?: string | undefined; email?: string | undefined } | null {
  if (!verifyInternalEngineJwt(token)) return null;
  const payloadSegment = token.split('.')[1];
  if (!payloadSegment) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadSegment, 'base64url').toString('utf8')) as {
      role?: unknown;
      email?: unknown;
    };
    return {
      role: typeof parsed.role === 'string' ? parsed.role : undefined,
      email: typeof parsed.email === 'string' ? parsed.email : undefined,
    };
  } catch {
    return null;
  }
}

function forbidden(requestId: string): AdminGuardResult {
  return {
    ok: false,
    response: jsonError(403, 'FORBIDDEN', 'Platform admin role required.', requestId),
  };
}

export async function requireVerifiedAdmin(
  req: Request,
  ctx: AdminTenantContext,
): Promise<AdminGuardResult> {
  const bearer = authorizationBearer(req.headers.get('authorization'));
  if (bearer) {
    const jwtMeta = readJwtRole(bearer);
    if (jwtMeta?.role === 'platform_admin') {
      return { ok: true, email: jwtMeta.email ?? 'internal-platform-admin' };
    }
    return forbidden(ctx.requestId);
  }

  const allowlist = parseAdminAllowlist(process.env.PLATFORM_ADMIN_EMAILS);
  if (allowlist.size === 0) return forbidden(ctx.requestId);

  const session = await getAuth().api.getSession({ headers: req.headers });
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email || !allowlist.has(email)) return forbidden(ctx.requestId);
  return { ok: true, email };
}
