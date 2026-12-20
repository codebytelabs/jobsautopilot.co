import { jsonError } from '../../../../../lib/auth/http';
import { resolveRequestId } from '../../../../../lib/auth/request-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function legacyDisabledResponse(req: Request): Response {
  const requestId = resolveRequestId(req.headers.get('x-request-id'));
  return jsonError(
    410,
    'LEGACY_TRACKER_DISABLED',
    'Legacy tracker API is disabled. Use /applications.',
    requestId,
  );
}

export function GET(req: Request): Response {
  return legacyDisabledResponse(req);
}

export function PATCH(req: Request): Response {
  return legacyDisabledResponse(req);
}
