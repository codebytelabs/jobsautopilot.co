import { auditScore } from '@ja/core/product';
import { guardPublicTool } from '../rate-limit';

export const runtime = 'nodejs';

const LIMIT_PER_MIN = 5;

const CRITERIA: readonly { label: string; test: (text: string) => boolean }[] = [
  { label: 'Includes an experience section', test: (t) => /experience/i.test(t) },
  { label: 'Includes an education section', test: (t) => /education|university|college/i.test(t) },
  { label: 'Includes a skills section', test: (t) => /skills?/i.test(t) },
  { label: 'Mentions a current role', test: (t) => /present|current/i.test(t) },
  { label: 'Uses quantified impact', test: (t) => /\d+%|\d+\s*(k|m|users|customers|revenue)/i.test(t) },
  { label: 'Lists certifications', test: (t) => /certif/i.test(t) },
  { label: 'Lists languages', test: (t) => /languages?/i.test(t) },
  { label: 'Includes volunteer work', test: (t) => /volunteer/i.test(t) },
  { label: 'Includes projects', test: (t) => /projects?/i.test(t) },
  { label: 'Has a custom profile URL', test: (t) => /linkedin\.com\/in\//i.test(t) },
  { label: 'Has a substantive summary', test: (t) => /summary|about/i.test(t) && t.length > 180 },
  { label: 'Mentions recommendations', test: (t) => /recommend/i.test(t) },
  { label: 'Avoids placeholder copy', test: (t) => !/lorem ipsum|sample profile/i.test(t) },
  { label: 'Uses enough detail for audit', test: (t) => t.trim().length >= 400 },
];

export async function POST(request: Request): Promise<Response> {
  const blocked = guardPublicTool(request, 'linkedin-audit', LIMIT_PER_MIN);
  if (blocked) return blocked;

  const body = (await readJsonBody(request)) as { text?: string } | null;
  const text = (body?.text ?? '').trim();
  if (text.length < 120) {
    return Response.json(
      { error: { code: 'TEXT_TOO_SHORT', message: 'Paste profile text or PDF extract (120+ chars)' } },
      { status: 400 },
    );
  }

  const breakdown = CRITERIA.map((criterion) => ({
    label: criterion.label,
    passed: criterion.test(text),
  }));
  const checks = breakdown.map((row) => row.passed);
  const score = auditScore(checks);

  return Response.json({
    score,
    max_score: CRITERIA.length,
    breakdown,
    retention: 'none',
    scraping: false,
  });
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}