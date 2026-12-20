import { CV_ARCHETYPES, type CanonicalArchetypeId } from '@ja/core/country';
import {
  buildSampleCvCompilerInput,
  compileLatexCv,
  compilePrintHtmlCv,
} from '@ja/core/tailoring';
import { CvArchetypeIdSchema } from '@ja/core/types';
import { generateDocxBuffer } from '@ja/core/server/docx';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { buildSampleDocxPayload } from '../../../../../lib/cv/build-docx-payload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const QuerySchema = z.object({
  format: z.enum(['tex', 'html', 'docx']),
  archetype: CvArchetypeIdSchema,
});

const COMMUNITY_DIR = join(process.cwd(), '../../packages/country-packs/templates/community');

function resolveArchetype(raw: z.infer<typeof CvArchetypeIdSchema>): CanonicalArchetypeId {
  if (raw === 'auto') return CV_ARCHETYPES.global_universal_a4.id;
  return raw;
}

function readCommunityTemplate(name: string): string | null {
  const path = join(COMMUNITY_DIR, name);
  if (!existsSync(path)) return null;
  return readFileSync(path, 'utf8');
}

function texFilename(archetype: CanonicalArchetypeId): string | null {
  if (archetype === 'americas_letter') return 'jakes-engineering-ats.tex';
  return null;
}

const CACHE_HEADERS = { 'Cache-Control': 'public, max-age=3600' } as const;

function attachmentHeaders(filename: string, contentType: string): HeadersInit {
  return {
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename="${filename}"`,
    ...CACHE_HEADERS,
  };
}

function texTemplateResponse(archetype: CanonicalArchetypeId, sample: ReturnType<typeof buildSampleCvCompilerInput>): Response {
  const file = texFilename(archetype);
  const body = (file ? readCommunityTemplate(file) : null) ?? compileLatexCv(sample);
  return new Response(body, { headers: attachmentHeaders(`${archetype}-starter.tex`, 'application/x-tex; charset=utf-8') });
}

function htmlTemplateBody(archetype: CanonicalArchetypeId, sample: ReturnType<typeof buildSampleCvCompilerInput>): string {
  const template = readCommunityTemplate('universal-global-cv.html');
  if (!template) return compilePrintHtmlCv(sample);
  const paper = CV_ARCHETYPES[archetype].paperSize === 'letter' ? 'letter' : 'A4';
  const body = template
    .replaceAll('{{ARCHETYPE_ID}}', archetype)
    .replaceAll('{{PAPER_SIZE}}', paper)
    .replaceAll('{{FULL_NAME}}', 'Jordan Taylor')
    .replaceAll('{{TARGET_HEADLINE}}', 'Staff Platform Engineer');
  return body.length ? body : compilePrintHtmlCv(sample);
}

function htmlTemplateResponse(archetype: CanonicalArchetypeId, sample: ReturnType<typeof buildSampleCvCompilerInput>): Response {
  return new Response(htmlTemplateBody(archetype, sample), {
    headers: attachmentHeaders(`${archetype}-starter.html`, 'text/html; charset=utf-8'),
  });
}

async function docxTemplateResponse(archetype: CanonicalArchetypeId): Promise<Response> {
  const buf = await generateDocxBuffer(buildSampleDocxPayload(archetype));
  return new Response(new Uint8Array(buf), {
    headers: attachmentHeaders(
      `${archetype}-starter.docx`,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ),
  });
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const parsed = QuerySchema.safeParse({
    format: url.searchParams.get('format'),
    archetype: url.searchParams.get('archetype'),
  });
  if (!parsed.success) {
    return Response.json({ ok: false, error: 'VALIDATION_FAILED' }, { status: 400 });
  }
  const archetype = resolveArchetype(parsed.data.archetype);
  const sample = buildSampleCvCompilerInput(archetype);
  if (parsed.data.format === 'tex') return texTemplateResponse(archetype, sample);
  if (parsed.data.format === 'html') return htmlTemplateResponse(archetype, sample);
  return docxTemplateResponse(archetype);
}