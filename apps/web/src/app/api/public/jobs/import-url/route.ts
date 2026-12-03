import { z } from 'zod';
import { parseAllowedAtsUrl, resolvePublicJobFromUrl } from '../../../../../lib/jobs/import-url';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ImportUrlBodySchema = z.object({
  url: z.string().url(),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const parsed = ImportUrlBodySchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ ok: false, error: 'INVALID_URL', message: 'Enter a valid HTTPS career URL.' }, { status: 400 });
    }
    if (!parseAllowedAtsUrl(parsed.data.url)) {
      return Response.json(
        { ok: false, error: 'MANUAL_FILL_REQUIRED', message: 'Auto-fill supports Greenhouse, Lever, and Ashby job URLs — fill details manually below.' },
        { status: 422 },
      );
    }
    const fields = await resolvePublicJobFromUrl(parsed.data.url);
    if (!fields) {
      return Response.json({ ok: false, error: 'JOB_UNREACHABLE', message: 'Could not read posting details from that URL.' }, { status: 404 });
    }
    return Response.json({ ok: true, fields }, { status: 200 });
  } catch {
    return Response.json({ ok: false, error: 'IMPORT_FAILED', message: 'Failed to inspect that job URL.' }, { status: 400 });
  }
}
