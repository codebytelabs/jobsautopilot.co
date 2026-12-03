import { generateDocxBuffer } from '@ja/core/server/docx';
import { AppliedApplicationSchema, BaseCvProfileSchema, CountryPackIdSchema } from '@ja/core/types';
import { z } from 'zod';
import { buildTailoredDocxPayload } from '../../../../lib/cv/build-docx-payload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ExportDocxRequestSchema = z.object({
  application: AppliedApplicationSchema,
  baseCv: BaseCvProfileSchema,
  countryPack: CountryPackIdSchema.optional(),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const parsed = ExportDocxRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    }
    const payload = buildTailoredDocxPayload(parsed.data.application, parsed.data.baseCv, parsed.data.countryPack);
    const buf = await generateDocxBuffer(payload);
    const slug = parsed.data.application.company.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${slug || 'tailored'}-cv.docx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json({ ok: false, error: 'EXPORT_FAILED' }, { status: 400 });
  }
}
