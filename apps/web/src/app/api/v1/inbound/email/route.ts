import { jsonError, jsonOk } from '../../../../../lib/auth/http';
import {
  createInboundDedupeStore,
  inboundDedupeKey,
  isWithinReplayWindow,
  parseWebhookBody,
  passesEmailAuth,
  resolveInboundUserId,
  verifyWebhookHmac,
} from './verifier';

export const runtime = 'nodejs';

const dedupeStore = createInboundDedupeStore();

export async function POST(req: Request): Promise<Response> {
  const requestId = crypto.randomUUID();
  const secret = process.env.INBOUND_WEBHOOK_HMAC_SECRET;
  if (!secret) {
    return jsonError(503, 'INBOUND_WEBHOOK_MISCONFIGURED', 'Webhook secret is not configured.', requestId);
  }
  const rawBody = await req.text();
  const signature = req.headers.get('x-ja-inbound-signature');
  const hmacOk = await verifyWebhookHmac(rawBody, signature, secret);
  if (!hmacOk) {
    return jsonError(401, 'INBOUND_HMAC_INVALID', 'HMAC signature verification failed.', requestId);
  }
  return acceptVerifiedBody(rawBody, requestId);
}

async function acceptVerifiedBody(rawBody: string, requestId: string): Promise<Response> {
  const parsed = parseWebhookBody(rawBody);
  if (!parsed.ok) return jsonError(parsed.status, parsed.code, parsed.message, requestId);
  if (!isWithinReplayWindow(parsed.data.webhook_timestamp, Date.now())) {
    return jsonError(401, 'INBOUND_REPLAY', 'Webhook timestamp is outside the replay window.', requestId);
  }
  if (!passesEmailAuth(parsed.data.spf_pass, parsed.data.dkim_pass)) {
    return jsonError(403, 'INBOUND_AUTH_FAILED', 'SPF and DKIM both failed.', requestId);
  }
  const userId = await resolveInboundUserId(parsed.data.uid_token);
  if (!userId) {
    return jsonError(404, 'INBOUND_TOKEN_UNKNOWN', 'Inbound token is not resolved.', requestId);
  }
  return storeInbound(userId, parsed.data.message_id, parsed.data.classification ?? null, requestId);
}

function storeInbound(
  userId: string,
  messageId: string,
  classification: string | null,
  requestId: string,
): Response {
  const key = inboundDedupeKey(userId, messageId);
  if (dedupeStore.has(key)) {
    return jsonOk({ status: 'duplicate_ignored', user_id: userId }, requestId, 200);
  }
  dedupeStore.add(key);
  return jsonOk({ status: 'accepted', user_id: userId, classification }, requestId, 202);
}
