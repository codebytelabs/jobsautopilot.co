import { rewriteBulletsWithFactLock } from '@ja/core/tailoring';
import { BaseCvProfileSchema, PortalJobSchema, ProfileLoopSchema } from '@ja/core/types';
import { z } from 'zod';
import { guardPublicTool } from '../tools/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TailorRequestSchema = z.object({
  baseCv: BaseCvProfileSchema,
  loop: ProfileLoopSchema,
  job: PortalJobSchema,
});

export async function POST(request: Request): Promise<Response> {
  const blocked = guardPublicTool(request, 'public-tailor', 20);
  if (blocked) return blocked;

  try {
    const body: unknown = await request.json();
    const parsed = TailorRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'VALIDATION_FAILED', details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const output = await rewriteBulletsWithFactLock(parsed.data);
    return Response.json({ ok: true, ...output }, { status: 200 });
  } catch {
    return Response.json({ ok: false, error: 'TAILOR_FAILED' }, { status: 400 });
  }
}
