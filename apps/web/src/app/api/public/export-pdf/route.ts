import { CV_ARCHETYPES, type CanonicalArchetypeId } from '@ja/core/country';
import { generatePdfBuffer } from '@ja/core/server/pdf';
import {
  AnswerVaultSchema,
  AppliedApplicationSchema,
  BaseCvProfileSchema,
  CountryPackIdSchema,
  CvArchetypeIdSchema,
  CvVisualThemeSchema,
} from '@ja/core/types';
import { z } from 'zod';
import {
  buildTailoredDocxPayload,
  type TailoredDocxOptions,
} from '../../../../lib/cv/build-docx-payload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ExportPdfRequestSchema = z.object({
  application: AppliedApplicationSchema,
  baseCv: BaseCvProfileSchema,
  countryPack: CountryPackIdSchema.optional(),
  archetype: CvArchetypeIdSchema.optional(),
  theme: CvVisualThemeSchema.optional(),
  answerVault: AnswerVaultSchema.optional(),
});

function resolveArchetype(
  value: z.infer<typeof CvArchetypeIdSchema> | undefined,
): CanonicalArchetypeId | undefined {
  if (!value || value === 'auto') return undefined;
  return value;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await request.json();
    const parsed = ExportPdfRequestSchema.safeParse(body);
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
    const paperSize = archetype ? CV_ARCHETYPES[archetype].paperSize : 'A4';
    const pdfBytes = await generatePdfBuffer(payload, {
      paperSize,
      theme: parsed.data.theme ?? 'classic_engineering',
    });
    const slug = parsed.data.application.company.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return new Response(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${slug || 'tailored'}-cv.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json({ ok: false, error: 'EXPORT_FAILED' }, { status: 400 });
  }
}
