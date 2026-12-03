import { getRelaySession } from '../../../../../components/apply-relay/relay-session-store';
import { jsonError } from '../../../../../lib/auth/http';
import { resolveRequestId } from '../../../../../lib/auth/request-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET(request: Request): Response {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const token = new URL(request.url).searchParams.get('token')?.trim() ?? '';
  if (!token) return jsonError(400, 'VALIDATION_FAILED', 'Missing relay token.', requestId);
  const session = getRelaySession(token);
  if (session === 'gone') {
    return jsonError(410, 'RELAY_GONE', 'Relay session expired or already used.', requestId);
  }
  const payload = JSON.stringify({ type: 'relay.sync', job_ids: session.jobIds });
  const body = `event: sync\ndata: ${payload}\n\n`;
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      'x-request-id': requestId,
    },
  });
}