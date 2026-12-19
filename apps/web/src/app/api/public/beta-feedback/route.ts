import { jsonOk, readJson } from '../../../../lib/auth/http';
import { resolveRequestId } from '../../../../lib/auth/request-guard';
import { BetaFeedbackSchema, recordBetaFeedback } from '../../../../lib/telemetry/funnel-store';
import {
  persistBetaFeedback,
  persistTelemetryEvent,
} from '../../../../lib/telemetry/pg-persistence';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const raw = await readJson(request);
  const parsed = BetaFeedbackSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: 'INVALID_FEEDBACK_PAYLOAD', request_id: requestId },
      { status: 400, headers: { 'x-request-id': requestId } },
    );
  }

  const entry = recordBetaFeedback(parsed.data);
  await Promise.allSettled([
    persistBetaFeedback(entry),
    persistTelemetryEvent({
      id: globalThis.crypto.randomUUID(),
      event: 'beta_feedback_submitted',
      timestamp: entry.timestamp,
      meta: { rating: entry.rating, betterThanOriginal: entry.betterThanOriginal },
    }),
  ]);
  return jsonOk({ ok: true, id: entry.id }, requestId, 200);
}
