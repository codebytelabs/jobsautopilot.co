import { z } from 'zod';
import { createRelaySession } from '../../../../../components/apply-relay/relay-session-store';
import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;

const CreateBodySchema = z.object({
  code_challenge: z.string().min(43).max(128),
  job_ids: z.array(z.string().uuid()).min(1).max(50),
});

export async function POST(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, (ctx) => createSession(request, ctx));
}

async function createSession(
  request: Request,
  ctx: { userId: string; requestId: string },
): Promise<Response> {
  const parsed = CreateBodySchema.safeParse(await readJson(request));
  if (!parsed.success || !CHALLENGE_RE.test(parsed.data.code_challenge)) {
    return jsonError(400, 'VALIDATION_FAILED', 'Invalid relay session request.', ctx.requestId);
  }
  const issued = createRelaySession({
    userId: ctx.userId,
    codeChallenge: parsed.data.code_challenge,
    jobIds: parsed.data.job_ids,
  });
  return jsonOk(
    { token: issued.token, expires_at: issued.expiresAt.toISOString(), relay_path: issued.relayPath },
    ctx.requestId,
    201,
  );
}