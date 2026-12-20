import type { CanonicalArchetypeId } from '@ja/core/country';
import { DocxResumePayloadSchema, generateDocxBuffer } from '@ja/core/server/docx';
import { verifyDocumentClaimsBeforeExport } from '@ja/core/tailoring';
import {
  AnswerVaultSchema,
  AppliedApplicationSchema,
  BaseCvProfileSchema,
  CountryPackIdSchema,
  CvArchetypeIdSchema,
  CvVisualThemeSchema,
  type CvVisualTheme,
} from '@ja/core/types';
import { z } from 'zod';
import { gateExport } from '../../../../lib/billing/export-gate';
import {
  buildTailoredCvDocument,
  type TailoredDocxOptions,
} from '../../../../lib/cv/build-docx-payload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const AnyThemeSchema = z.union([
  CvVisualThemeSchema,
  z.enum(['harvard_classic', 'minimalist_clean', 'sb2nov', 'engineeringresumes', 'classic', 'harvard', 'ink']),
]);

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

const ApplicationExportSchema = z.object({
  application: AppliedApplicationSchema,
  baseCv: BaseCvProfileSchema,
  countryPack: CountryPackIdSchema.optional(),
  archetype: CvArchetypeIdSchema.optional(),
  answerVault: AnswerVaultSchema.optional(),
  vault: AnswerVaultSchema.optional(),
  theme: AnyThemeSchema.optional(),
});

const CanonicalDocShapeSchema = z.object({
  archetype: z.string().min(1),
  countryPack: CountryPackIdSchema,
  paperSize: z.enum(['letter', 'A4']),
  theme: AnyThemeSchema.optional(),
  rtl: z.boolean().optional(),
  summaryHeading: z.string().min(1),
  summary: z.string().optional(),
  skillsPosition: z.enum(['top', 'bottom']),
  complianceItems: z.array(z.string()).default([]),
  skillGroups: z.array(z.object({ category: z.string(), skills: z.array(z.string()) }).passthrough()).default([]),
  experiences: z.array(z.object({
    id: z.string().optional(),
    roleTitle: z.string().min(1),
    company: z.string().min(1),
    location: z.string().default(''),
    period: z.string().default(''),
    bullets: z.array(z.string()).default([]),
  }).passthrough()),
  education: z.string().default(''),
  refereesText: z.string().optional(),
  contact: z.object({
    fullName: z.string().min(1),
    headline: z.string().default(''),
    location: z.string().min(1),
    email: z.string().optional(),
    phone: z.string().optional(),
    linkedinUrl: z.string().optional(),
    githubUrl: z.string().optional(),
    portfolioUrl: z.string().optional(),
  }).passthrough(),
}).passthrough();

const PayloadEnvelopeSchema = z.object({
  payload: DocxResumePayloadSchema,
  theme: AnyThemeSchema.optional(),
});

const DocumentEnvelopeSchema = z.object({
  document: CanonicalDocShapeSchema.optional(),
  canonicalDocument: CanonicalDocShapeSchema.optional(),
  theme: AnyThemeSchema.optional(),
});

function resolveArchetype(value: z.infer<typeof CvArchetypeIdSchema> | undefined): CanonicalArchetypeId | undefined {
  if (!value || value === 'auto') return undefined;
  return value;
}

function buildApplicationDocxResult(parsed: z.infer<typeof ApplicationExportSchema>) {
  const archetype = resolveArchetype(parsed.archetype);
  const vault = parsed.answerVault ?? parsed.vault;
  const normTheme = normalizeThemeInput(parsed.theme);
  const options: TailoredDocxOptions = {
    ...(parsed.countryPack ? { countryPack: parsed.countryPack } : {}),
    ...(archetype ? { archetype } : {}),
    ...(normTheme ? { theme: normTheme } : {}),
    ...(vault ? { vault } : {}),
  };
  const doc = buildTailoredCvDocument(parsed.application, parsed.baseCv, options);
  const b = parsed.baseCv;
  const sourceFacts = [b.fullName, b.headline, b.location, b.summary, b.education, ...b.skills, ...b.languages, ...b.experiences.flatMap((e) => [e.roleTitle, e.company, e.period, e.location, ...e.bullets])].filter((s) => s.trim().length > 0);
  const claimCheck = verifyDocumentClaimsBeforeExport({ doc, sourceFacts, attestedSkills: b.skills });
  if (!claimCheck.ok) {
    return { input: doc, theme: normTheme, slugSource: parsed.application.company, blockedResponse: Response.json({ ok: false, error: claimCheck.code, unverified: claimCheck.unverified, message: claimCheck.reason }, { status: 422 }) };
  }
  return { input: doc, theme: normTheme, slugSource: parsed.application.company };
}

function resolveDocxExportInput(body: unknown): { readonly input: unknown; readonly theme?: CvVisualTheme | undefined; readonly slugSource: string; readonly blockedResponse?: Response } | null {
  const appParsed = ApplicationExportSchema.safeParse(body);
  if (appParsed.success) return buildApplicationDocxResult(appParsed.data);
  const envParsed = DocumentEnvelopeSchema.safeParse(body);
  const canonicalDoc = envParsed.success ? (envParsed.data.document ?? envParsed.data.canonicalDocument) : undefined;
  if (envParsed.success && canonicalDoc) {
    const theme = normalizeThemeInput(envParsed.data.theme ?? canonicalDoc.theme);
    return { input: canonicalDoc, theme, slugSource: canonicalDoc.contact.fullName };
  }
  const payloadParsed = PayloadEnvelopeSchema.safeParse(body);
  if (payloadParsed.success) {
    return { input: payloadParsed.data.payload, theme: normalizeThemeInput(payloadParsed.data.theme), slugSource: payloadParsed.data.payload.contact.full_name };
  }
  const rawPayload = DocxResumePayloadSchema.safeParse(body);
  if (rawPayload.success) {
    return { input: rawPayload.data, theme: normalizeThemeInput(rawPayload.data.theme), slugSource: rawPayload.data.contact.full_name };
  }
  const rawDoc = CanonicalDocShapeSchema.safeParse(body);
  if (rawDoc.success) {
    return { input: rawDoc.data, theme: normalizeThemeInput(rawDoc.data.theme), slugSource: rawDoc.data.contact.fullName };
  }
  return null;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await request.json();
    const resolved = resolveDocxExportInput(body);
    if (!resolved) {
      return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
    }
    if (resolved.blockedResponse) return resolved.blockedResponse;
    const buf = await generateDocxBuffer(resolved.input, resolved.theme ? { theme: resolved.theme } : undefined);
    const slug = resolved.slugSource.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const gate = await gateExport(request, 'docx', new Uint8Array(buf));
    if (!gate.ok) return gate.response;
    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        ...gate.headers,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${slug || 'tailored'}-cv.docx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json({ ok: false, error: 'EXPORT_FAILED' }, { status: 400 });
  }
}
