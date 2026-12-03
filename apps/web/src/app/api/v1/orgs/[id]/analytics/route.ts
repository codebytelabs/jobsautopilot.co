import { jsonOk } from '../../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../../lib/auth/tenant-context';
import { metrics } from '../../metrics';

export const runtime = 'nodejs';

const STAGE_KEYS = [
  'total_applications_submitted',
  'total_interviews',
  'total_offers',
  'interview_conversion_pct',
] as const;

export function GET(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, async (ctx) => buildAnalytics(req, ctx.requestId));
}

function buildAnalytics(req: Request, requestId: string): Response {
  const count = memberCountFromRequest(req);
  const raw = stageValuesFromRequest(req);
  const suppressed = metrics(count, raw);
  return jsonOk(
    {
      member_count: count,
      aggregate_only: true,
      metrics: suppressed,
      suppressed: count < 5,
    },
    requestId,
  );
}

function memberCountFromRequest(req: Request): number {
  const value = new URL(req.url).searchParams.get('member_count');
  const parsed = value ? Number.parseInt(value, 10) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

function stageValuesFromRequest(req: Request): Record<string, number> {
  const params = new URL(req.url).searchParams;
  return Object.fromEntries(
    STAGE_KEYS.map((key) => [key, Number.parseInt(params.get(key) ?? '0', 10) || 0]),
  );
}