import { resolveCvArchetype, type CanonicalArchetypeId } from '@ja/core/country';
import type { DocxResumePayload } from '@ja/core/server/docx';
import { renderPdfExportResult, verifyExportedPdfAts, type PdfExportResult } from '@ja/core/server/pdf';
import { verifyDocumentClaimsBeforeExport, type CanonicalCvDocument } from '@ja/core/tailoring';
import {
  AnswerVaultSchema,
  AppliedApplicationSchema,
  BaseCvProfileSchema,
  CountryPackIdSchema,
  CvArchetypeIdSchema,
  CvVisualThemeSchema,
  type CountryPackId,
  type CvVisualTheme,
} from '@ja/core/types';
import { z } from 'zod';
import { gateExport } from '../../../../lib/billing/export-gate';
import { buildTailoredCvDocument, type TailoredDocxOptions } from '../../../../lib/cv/build-docx-payload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const AnyThemeSchema = z.union([
  CvVisualThemeSchema,
  z.enum(['harvard_classic', 'minimalist_clean', 'sb2nov', 'engineeringresumes', 'classic', 'harvard', 'ink']),
]);

const CanonicalDocumentInputSchema = z.object({
  paperSize: z.enum(['letter', 'A4']).optional(),
  theme: AnyThemeSchema.optional(),
  contact: z.object({ fullName: z.string().min(1) }).passthrough(),
  experiences: z.array(z.unknown()),
  skillGroups: z.array(z.unknown()),
}).passthrough();

const LegacyPayloadInputSchema = z.object({
  country_pack: CountryPackIdSchema,
  contact: z.object({
    full_name: z.string().min(1),
    email: z.string().default(''),
    phone: z.string().default(''),
    location: z.string().default(''),
  }),
  sections: z.array(z.object({
    key: z.string().min(1),
    heading: z.string().min(1),
    paragraphs: z.array(z.string()).default([]),
    entries: z.array(z.object({
      title: z.string().min(1),
      subtitle: z.string().optional(),
      meta: z.string().optional(),
      paragraphs: z.array(z.string()).default([]),
      bullets: z.array(z.string()).default([]),
    })).default([]),
  })).min(1),
});

const THEME_ALIAS_MAP: Record<string, CvVisualTheme> = {
  harvard_classic: 'harvard_finance',
  harvard: 'harvard_finance',
  minimalist_clean: 'modern_minimal',
  ink: 'modern_minimal',
  sb2nov: 'classic_engineering',
  engineeringresumes: 'engineering_ats',
  classic: 'executive_international',
};

function normalizeThemeInput(theme: string | undefined): CvVisualTheme | undefined {
  if (!theme) return undefined;
  return THEME_ALIAS_MAP[theme] ?? (CvVisualThemeSchema.safeParse(theme).success ? (theme as CvVisualTheme) : undefined);
}

const ExportPdfRequestSchema = z.union([
  z.object({
    document: CanonicalDocumentInputSchema,
    theme: AnyThemeSchema.optional(),
    paperSize: z.enum(['letter', 'A4']).optional(),
  }),
  z.object({
    payload: LegacyPayloadInputSchema,
    theme: AnyThemeSchema.optional(),
    paperSize: z.enum(['letter', 'A4']).optional(),
  }),
  z.object({
    application: AppliedApplicationSchema,
    baseCv: BaseCvProfileSchema,
    countryPack: CountryPackIdSchema.optional(),
    archetype: CvArchetypeIdSchema.optional(),
    theme: AnyThemeSchema.optional(),
    answerVault: AnswerVaultSchema.optional(),
  }),
]);

const PACK_TO_ARCHETYPE: Record<CountryPackId, CanonicalArchetypeId> = {
  us: 'americas_letter',
  uk: 'uk_commonwealth_a4',
  de_dach: 'eu_dach_a4',
  nl_eu: 'eu_nordic_benelux_a4',
  gulf_mena: 'mena_gcc_a4',
  sg_apac: 'apac_metrics_a4',
  in: 'apac_metrics_a4',
  au: 'oceania_a4',
};

function resolveArchetype(
  value: z.infer<typeof CvArchetypeIdSchema> | undefined,
  location: string,
  countryPack?: CountryPackId,
): CanonicalArchetypeId | undefined {
  if (value === 'auto') return resolveCvArchetype(location).id;
  if (value) return value;
  return countryPack ? PACK_TO_ARCHETYPE[countryPack] : undefined;
}

type ParsedExportRequest = z.infer<typeof ExportPdfRequestSchema>;

function collectBaseCvSourceFacts(baseCv: z.infer<typeof BaseCvProfileSchema>): string[] {
  return [
    baseCv.fullName, baseCv.headline, baseCv.location, baseCv.summary, baseCv.education,
    ...baseCv.skills, ...baseCv.languages,
    ...baseCv.experiences.flatMap((exp) => [exp.roleTitle, exp.company, exp.period, exp.location, ...exp.bullets]),
  ].filter((item) => item.trim().length > 0);
}

async function renderPdfFromRequest(data: ParsedExportRequest): Promise<
  | { readonly ok: true; readonly bytes: Uint8Array; readonly slug: string; readonly meta: PdfExportResult }
  | { readonly ok: false; readonly response: Response }
> {
  const normalizedTheme = normalizeThemeInput(data.theme);
  if ('document' in data) {
    const doc = data.document as unknown as CanonicalCvDocument;
    const meta = await renderPdfExportResult(doc, {
      ...(data.theme ? { theme: data.theme } : {}),
      ...(data.paperSize ? { paperSize: data.paperSize } : {}),
    });
    return { ok: true, bytes: meta.buffer, meta, slug: doc.contact.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-') };
  }
  if ('payload' in data) {
    const payload = data.payload as DocxResumePayload;
    const meta = await renderPdfExportResult(payload, {
      ...(data.theme ? { theme: data.theme } : {}),
      ...(data.paperSize ? { paperSize: data.paperSize } : {}),
    });
    return { ok: true, bytes: meta.buffer, meta, slug: payload.contact.full_name.toLowerCase().replace(/[^a-z0-9]+/g, '-') };
  }
  const archetype = resolveArchetype(data.archetype, data.baseCv.location, data.countryPack);
  const options: TailoredDocxOptions = {
    ...(data.countryPack ? { countryPack: data.countryPack } : {}),
    ...(archetype ? { archetype } : {}),
    ...(normalizedTheme ? { theme: normalizedTheme } : {}),
    ...(data.answerVault ? { vault: data.answerVault } : {}),
  };
  const doc = buildTailoredCvDocument(data.application, data.baseCv, options);
  const claimCheck = verifyDocumentClaimsBeforeExport({ doc, sourceFacts: collectBaseCvSourceFacts(data.baseCv), attestedSkills: data.baseCv.skills });
  if (!claimCheck.ok) {
    return { ok: false, response: Response.json({ ok: false, error: claimCheck.code, unverified: claimCheck.unverified, message: claimCheck.reason }, { status: 422 }) };
  }
  const meta = await renderPdfExportResult(doc, { theme: data.theme ?? doc.theme, paperSize: doc.paperSize });
  return { ok: true, bytes: meta.buffer, meta, slug: data.application.company.toLowerCase().replace(/[^a-z0-9]+/g, '-') };
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await request.json();
    const parsed = ExportPdfRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    }
    const rendered = await renderPdfFromRequest(parsed.data);
    if (!rendered.ok) return rendered.response;
    const { bytes, slug, meta } = rendered;
    const gate = await gateExport(request, 'pdf', bytes);
    if (!gate.ok) return gate.response;
    const ats = await verifyExportedPdfAts(bytes);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        ...gate.headers,
        'X-CV-Renderer': meta.renderer,
        'X-CV-Page-Count': String(meta.pageCount),
        'X-ATS-Verified': ats.status,
        'X-ATS-Parse-Score': String(ats.atsScore),
        'X-ATS-Page-Count': String(ats.pageCount),
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${slug || 'tailored'}-cv.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json({ ok: false, error: 'EXPORT_FAILED' }, { status: 400 });
  }
}
