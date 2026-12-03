import { z } from 'zod';
import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BodySchema = z.object({
  application_id: z.string().uuid(),
  source: z.literal('human_submit'),
  confirmed_at: z.string().datetime().optional(),
  adapter_id: z.string().min(1).optional(),
});

export async function POST(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, async (ctx) => {
    const parsed = BodySchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return jsonError(400, 'VALIDATION_FAILED', 'Invalid confirmation.', ctx.requestId);
    }
    const confirmedAt = parsed.data.confirmed_at ?? new Date().toISOString();
    return jsonOk(
      {
        application_id: parsed.data.application_id,
        status: 'applied',
        confirmed_at: confirmedAt,
        source: parsed.data.source,
        adapter_id: parsed.data.adapter_id ?? null,
      },
      ctx.requestId,
    );
  });
}