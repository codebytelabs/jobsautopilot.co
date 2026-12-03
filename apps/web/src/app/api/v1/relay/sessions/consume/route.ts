import { z } from 'zod';
import { consumeRelaySession } from '../../../../../../components/apply-relay/relay-session-store';
import { jsonError, jsonOk, readJson } from '../../../../../../lib/auth/http';
import { resolveRequestId } from '../../../../../../lib/auth/request-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VERIFIER_RE = /^[A-Za-z0-9_-]{43,128}$/;

const ConsumeBodySchema = z.object({
  token: z.string().min(16).max(64),
  code_verifier: z.string().min(43).max(128),
});

export async function POST(request: Request): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const parsed = ConsumeBodySchema.safeParse(await readJson(request));
  if (!parsed.success || !VERIFIER_RE.test(parsed.data.code_verifier)) {
    return jsonError(400, 'VALIDATION_FAILED', 'Invalid consume request.', requestId);
  }
  const result = consumeRelaySession(parsed.data.token, parsed.data.code_verifier);
  if (result.status === 'gone') {
    return jsonError(410, 'RELAY_GONE', 'Relay session expired or already used.', requestId);
  }
  if (result.status === 'not_found') {
    return jsonError(404, 'RELAY_NOT_FOUND', 'Relay session not found.', requestId);
  }
  if (result.status === 'pkce_mismatch') {
    return jsonError(400, 'PKCE_MISMATCH', 'Code verifier does not match.', requestId);
  }
  return jsonOk(
    {
      session_id: result.session.id,
      user_id: result.session.userId,
      job_ids: result.session.jobIds,
    },
    requestId,
  );
}