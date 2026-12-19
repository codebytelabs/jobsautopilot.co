import { resolveRequestId } from '../../../../../lib/auth/request-guard';
import { getSystemReadiness, getTractionSnapshot } from '../../../../../lib/telemetry/funnel-store';
import type { TractionApiResponse } from '../../../../../lib/telemetry/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const payload: TractionApiResponse = {
    ok: true,
    generatedAt: new Date().toISOString(),
    readiness: getSystemReadiness(),
    metrics: getTractionSnapshot(),
  };

  return Response.json(payload, {
    status: 200,
    headers: {
      'x-request-id': requestId,
      'cache-control': 'no-store',
    },
  });
}
