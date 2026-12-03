import { z } from 'zod';
import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { resolveRequestId } from '../../../../../lib/auth/request-guard';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const QuerySchema = z.object({
  job_id: z.string().uuid(),
  url: z.string().url(),
});

export async function GET(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, async (ctx) => {
    const parsed = QuerySchema.safeParse(parseQuery(request));
    if (!parsed.success) {
      return jsonError(400, 'VALIDATION_FAILED', 'Invalid query.', ctx.requestId);
    }
    const safeName = `resume-${parsed.data.job_id.slice(0, 8)}.pdf`;
    return jsonOk(
      {
        job_id: parsed.data.job_id,
        filename: safeName,
        content_type: 'application/pdf',
        signed_url: null,
        expires_in_sec: 300,
      },
      ctx.requestId,
    );
  });
}

export async function POST(request: Request): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const body = z.object({ job_id: z.string().uuid() }).safeParse(await readJson(request));
  if (!body.success) return jsonError(400, 'VALIDATION_FAILED', 'Invalid body.', requestId);
  return jsonError(405, 'METHOD_NOT_ALLOWED', 'Use GET for payload.', requestId);
}

function parseQuery(request: Request): Record<string, string> {
  const url = new URL(request.url);
  return {
    job_id: url.searchParams.get('job_id') ?? '',
    url: url.searchParams.get('url') ?? '',
  };
}