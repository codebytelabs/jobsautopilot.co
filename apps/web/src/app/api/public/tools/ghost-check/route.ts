import { guardPublicTool } from '../rate-limit';

export const runtime = 'nodejs';

const LIMIT_PER_MIN = 5;

const EVERGREEN = ['talent pool', 'always hiring', 'future opportunities'] as const;

export async function POST(request: Request): Promise<Response> {
  const blocked = guardPublicTool(request, 'ghost-check', LIMIT_PER_MIN);
  if (blocked) return blocked;

  const body = (await readJsonBody(request)) as { text?: string } | null;
  const text = (body?.text ?? '').trim();
  if (text.length < 40) {
    return Response.json(
      { error: { code: 'TEXT_TOO_SHORT', message: 'Paste at least 40 characters of job text' } },
      { status: 400 },
    );
  }

  const assessed = assessGhostText(text);
  return Response.json({
    risk: assessed.risk,
    score: assessed.score,
    signals: assessed.signals,
    confidence_note: 'Public check uses transparent wording signals only. It does not name employers.',
  });
}

type GhostAssessment = {
  risk: 'low' | 'medium' | 'high';
  score: number;
  signals: string[];
};

function assessGhostText(text: string): GhostAssessment {
  const lower = text.toLowerCase();
  let points = 0;
  const signals: string[] = [];

  if (EVERGREEN.some((phrase) => lower.includes(phrase))) {
    points += 35;
    signals.push('Evergreen hiring language detected');
  }
  if (!hasCompanyMarker(text)) {
    points += 30;
    signals.push('No clear hiring company named in the posting');
  }
  if (hasVagueApply(lower) && !hasDirectAts(lower)) {
    points += 25;
    signals.push('Vague apply instructions without a direct ATS link');
  }

  const score = Math.min(100, points);
  const risk = score >= 55 ? 'high' : score >= 25 ? 'medium' : 'low';
  return { risk, score, signals };
}

function hasCompanyMarker(text: string): boolean {
  return /\b(ltd|llc|inc|gmbh|pty|limited|corporation|plc)\b/i.test(text);
}

function hasVagueApply(lower: string): boolean {
  return /apply (now|today)|send (your )?(cv|resume)|email your (cv|resume)/i.test(lower);
}

function hasDirectAts(lower: string): boolean {
  return /greenhouse|lever\.co|workday|ashby|smartrecruiters|myworkdayjobs|recruitee/i.test(lower);
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}