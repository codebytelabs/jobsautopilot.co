import {
  compileLatexCvFromDoc,
  compileRenderCvYaml,
  type CanonicalCvDocument,
} from '@ja/core/tailoring';
import { z } from 'zod';
import { gateExport } from '../../../../../lib/billing/export-gate';
import { isSourceExportEnabled } from '../../../../../lib/release-mode';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BodySchema = z.object({
  format: z.enum(['tex', 'yaml']),
  document: z.object({ contact: z.object({ fullName: z.string().min(1) }).passthrough() }).passthrough(),
});

function compile(format: 'tex' | 'yaml', doc: CanonicalCvDocument): string {
  return format === 'tex' ? compileLatexCvFromDoc(doc) : compileRenderCvYaml(doc);
}

export async function POST(request: Request): Promise<Response> {
  if (!isSourceExportEnabled()) {
    return Response.json(
      { ok: false, error: 'SOURCE_EXPORT_DISABLED', message: 'LaTeX and RenderCV YAML exports are disabled in the invite-only pilot.' },
      { status: 403 },
    );
  }
  try {
    const parsed = BodySchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    const { format, document } = parsed.data;
    const text = compile(format, document as unknown as CanonicalCvDocument);
    const gate = await gateExport(request, format, text);
    if (!gate.ok) return gate.response;
    const type = format === 'tex' ? 'application/x-tex' : 'application/x-yaml';
    return new Response(text, {
      status: 200,
      headers: { ...gate.headers, 'Content-Type': `${type}; charset=utf-8`, 'Content-Disposition': `attachment; filename="cv.${format}"`, 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ ok: false, error: 'EXPORT_FAILED' }, { status: 400 });
  }
}
