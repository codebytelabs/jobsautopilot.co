import { generateDocxBuffer } from '@ja/core/server/docx';
import type { CanonicalArchetypeId } from '@ja/core/country';
import {
  AnswerVaultSchema,
  AppliedApplicationSchema,
  BaseCvProfileSchema,
  CountryPackIdSchema,
  CvArchetypeIdSchema,
} from '@ja/core/types';
import { z } from 'zod';
import {
  buildTailoredDocxPayload,
  type TailoredDocxOptions,
} from '../../../../lib/cv/build-docx-payload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ExportDocxRequestSchema = z.object({
  application: AppliedApplicationSchema,
  baseCv: BaseCvProfileSchema,
  countryPack: CountryPackIdSchema.optional(),
  archetype: CvArchetypeIdSchema.optional(),
  answerVault: AnswerVaultSchema.optional(),
});

function resolveArchetype(value: z.infer<typeof CvArchetypeIdSchema> | undefined): CanonicalArchetypeId | undefined {
  if (!value || value === 'auto') return undefined;
  return value;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const parsed = ExportDocxRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    }
    const archetype = resolveArchetype(parsed.data.archetype);
    const options: TailoredDocxOptions = {
      ...(parsed.data.countryPack ? { countryPack: parsed.data.countryPack } : {}),
      ...(archetype ? { archetype } : {}),
      ...(parsed.data.answerVault ? { vault: parsed.data.answerVault } : {}),
    };
    const payload = buildTailoredDocxPayload(parsed.data.application, parsed.data.baseCv, options);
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