import { jsonOk, readJson } from '../../../../lib/auth/http';
import { resolveRequestId } from '../../../../lib/auth/request-guard';
import {
  recordTelemetryEvent,
  TelemetryEventInputSchema,
} from '../../../../lib/telemetry/funnel-store';
import { persistTelemetryEvent } from '../../../../lib/telemetry/pg-persistence';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const raw = await readJson(request);
  const parsed = TelemetryEventInputSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: 'INVALID_TELEMETRY_PAYLOAD', request_id: requestId },
      { status: 400, headers: { 'x-request-id': requestId } },
    );
  }

  const record = recordTelemetryEvent(parsed.data.event, parsed.data.meta);
  await persistTelemetryEvent(record).catch(() => false);
  return jsonOk({ ok: true, event: record.event }, requestId, 200);
}
