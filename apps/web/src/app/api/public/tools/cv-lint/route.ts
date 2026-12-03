import { lintResumeAgainstCountryPack } from '@ja/country-packs';
import type { CountryPackId } from '@ja/core/types';
import { guardPublicTool } from '../rate-limit';

export const runtime = 'nodejs';

const LIMIT_PER_MIN = 5;

const PACK_IDS: ReadonlySet<string> = new Set([
  'us',
  'uk',
  'de_dach',
  'nl_eu',
  'sg_apac',
  'au',
  'in',
  'gulf_mena',
]);

export async function POST(request: Request): Promise<Response> {
  const blocked = guardPublicTool(request, 'cv-lint', LIMIT_PER_MIN);
  if (blocked) return blocked;

  const body = (await readJsonBody(request)) as CvLintBody | null;
  const country = normalizePack(body?.country);
  if (!country) {
    return Response.json({ error: { code: 'INVALID_COUNTRY', message: 'Unknown country pack' } }, { status: 400 });
  }

  const resume = buildResumeInput(body);
  discardEphemeralUpload(body?.file_base64);

  const lint = lintResumeAgainstCountryPack(resume, country);
  const score = lintScore(lint.errors.length, lint.warnings.length);

  return Response.json({
    country,
    score,
    passed: lint.passed,
    errors: lint.errors,
    warnings: lint.warnings,
    auto_stripped_fields: lint.auto_stripped_fields,
    retention: 'none',
  });
}

type CvLintBody = {
  country?: string;
  photo?: unknown;
  fields?: Record<string, unknown>;
  file_base64?: string;
};

function buildResumeInput(body: CvLintBody | null): Record<string, unknown> {
  const photo = body?.photo ?? body?.fields?.photo;
  const fields = { ...(body?.fields ?? {}) };
  if (photo !== undefined) fields.photo = photo;
  return { ...fields, photo };
}

function discardEphemeralUpload(encoded: string | undefined): number {
  if (!encoded) return 0;
  const bytes = Buffer.from(encoded, 'base64');
  const length = bytes.length;
  bytes.fill(0);
  return length;
}

function lintScore(errors: number, warnings: number): number {
  const penalty = errors * 15 + warnings * 5;
  return Math.max(0, Math.min(100, 100 - penalty));
}

function normalizePack(raw: string | undefined): CountryPackId | null {
  const id = (raw ?? '').trim().toLowerCase();
  if (!PACK_IDS.has(id)) return null;
  return id as CountryPackId;
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}