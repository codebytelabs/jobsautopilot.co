import { z } from 'zod';
import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BodySchema = z.object({
  job_id: z.string().uuid(),
  adapter_id: z.string().min(1),
  duration_ms: z.number().int().nonnegative(),
  field_count: z.number().int().nonnegative(),
  filled_count: z.number().int().nonnegative(),
  skipped_honeypot_count: z.number().int().nonnegative(),
  skipped_sensitive_count: z.number().int().nonnegative(),
});

const FORBIDDEN_KEYS = new Set(['field_values', 'values', 'payload']);

export async function POST(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, async (ctx) => {
    const raw = await readJson(request);
    if (raw && typeof raw === 'object') {
      for (const key of Object.keys(raw as Record<string, unknown>)) {
        if (FORBIDDEN_KEYS.has(key)) {
          return jsonError(400, 'VALIDATION_FAILED', 'Field values are not allowed.', ctx.requestId);
        }
      }
    }
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) {
      return jsonError(400, 'VALIDATION_FAILED', 'Invalid run report.', ctx.requestId);
    }
    return jsonOk(
      {
        recorded: true,
        adapter_id: parsed.data.adapter_id,
        counts: {
          field_count: parsed.data.field_count,
          filled_count: parsed.data.filled_count,
          skipped_honeypot_count: parsed.data.skipped_honeypot_count,
          skipped_sensitive_count: parsed.data.skipped_sensitive_count,
          duration_ms: parsed.data.duration_ms,
        },
      },
      ctx.requestId,
    );
  });
}