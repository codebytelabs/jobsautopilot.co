import { generateCoverLetterDocxBuffer, type CoverLetterDocxInput } from '@ja/core/server/docx';
import { CountryPackIdSchema, CoverNoteDraftSchema, CvVisualThemeInputSchema } from '@ja/core/types';
import { z } from 'zod';
import { gateExport } from '../../../../lib/billing/export-gate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ExportCoverDocxSchema = z.object({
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
  countryPack: CountryPackIdSchema.optional(),
  rtl: z.boolean().optional(),
});

type ParsedBody = z.infer<typeof ExportCoverDocxSchema>;

function toCoverDocxInput(data: ParsedBody): CoverLetterDocxInput | null {
  const body = data.body ?? data.draft?.coverLetterBody;
  if (!body || !body.trim()) return null;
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
    ...(data.paperSize ? { paperSize: data.paperSize } : {}),
    ...(data.countryPack ? { countryPack: data.countryPack } : {}),
    ...(data.rtl !== undefined ? { rtl: data.rtl } : {}),
  };
}

export async function POST(request: Request): Promise<Response> {
  try {
    const raw: unknown = await request.json();
    const parsed = ExportCoverDocxSchema.safeParse(raw);
    if (!parsed.success) return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    const input = toCoverDocxInput(parsed.data);
    if (!input) return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    const buf = await generateCoverLetterDocxBuffer(input);
    const gate = await gateExport(request, 'docx', new Uint8Array(buf));
    if (!gate.ok) return gate.response;
    const slug = parsed.data.company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cover-letter';
    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        ...gate.headers,
        'X-CV-Renderer': 'docx-ooxml',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${slug}-cover-letter.docx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json({ ok: false, error: 'EXPORT_FAILED' }, { status: 400 });
  }
}
