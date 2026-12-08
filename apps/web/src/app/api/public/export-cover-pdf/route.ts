import { renderCoverLetterPdf, type CoverLetterPdfInput } from '@ja/core/server/pdf';
import { CoverNoteDraftSchema, CvVisualThemeInputSchema } from '@ja/core/types';
import { z } from 'zod';
import { gateExport } from '../../../../lib/billing/export-gate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ExportCoverPdfSchema = z.object({
  candidateName: z.string().trim().min(1).default('Candidate'),
  headline: z.string().trim().optional(),
  contactLine: z.string().trim().optional(),
  email: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  location: z.string().trim().optional(),
  linkedinUrl: z.string().trim().optional(),
  githubUrl: z.string().trim().optional(),
  portfolioUrl: z.string().trim().optional(),
  company: z.string().trim().min(1),
  roleTitle: z.string().trim().optional(),
  dateLabel: z.string().trim().optional(),
  subjectLine: z.string().trim().optional(),
  body: z.string().trim().min(1).optional(),
  draft: CoverNoteDraftSchema.optional(),
  theme: CvVisualThemeInputSchema.optional(),
  paperSize: z.enum(['letter', 'A4', 'a4']).optional(),
});

type ParsedBody = z.infer<typeof ExportCoverPdfSchema>;

function toCoverPdfInput(data: ParsedBody): CoverLetterPdfInput | null {
  const body = data.body ?? data.draft?.coverLetterBody;
  if (!body || !body.trim()) return null;
  const paperSize = data.paperSize === 'a4' ? 'A4' : data.paperSize;
  const subjectLine = data.subjectLine ?? data.draft?.subjectLine;
  return {
    candidateName: data.candidateName,
    company: data.company,
    body,
    ...(data.headline ? { headline: data.headline } : {}),
    ...(data.contactLine ? { contactLine: data.contactLine } : {}),
    ...(data.email ? { email: data.email } : {}),
    ...(data.phone ? { phone: data.phone } : {}),
    ...(data.location ? { location: data.location } : {}),
    ...(data.linkedinUrl ? { linkedinUrl: data.linkedinUrl } : {}),
    ...(data.githubUrl ? { githubUrl: data.githubUrl } : {}),
    ...(data.portfolioUrl ? { portfolioUrl: data.portfolioUrl } : {}),
    ...(data.roleTitle ? { roleTitle: data.roleTitle } : {}),
    ...(data.dateLabel ? { dateLabel: data.dateLabel } : {}),
    ...(subjectLine ? { subjectLine } : {}),
    ...(data.theme ? { theme: data.theme } : {}),
    ...(paperSize ? { paperSize } : {}),
  };
}

export async function POST(request: Request): Promise<Response> {
  try {
    const raw: unknown = await request.json();
    const parsed = ExportCoverPdfSchema.safeParse(raw);
    if (!parsed.success) return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    const input = toCoverPdfInput(parsed.data);
    if (!input) return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    const result = await renderCoverLetterPdf(input);
    const gate = await gateExport(request, 'pdf', result.buffer);
    if (!gate.ok) return gate.response;
    const slug = parsed.data.company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cover-letter';
    return new Response(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        ...gate.headers,
        'X-CV-Renderer': result.renderer,
        'X-CV-Page-Count': String(result.pageCount),
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${slug}-cover-letter.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json({ ok: false, error: 'EXPORT_FAILED' }, { status: 400 });
  }
}
