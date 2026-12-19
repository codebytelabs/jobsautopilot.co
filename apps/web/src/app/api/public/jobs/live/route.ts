import { getLiveJobs, parseCustomBoardsParam } from '../../../../../lib/jobs/live-ats';
import { normalizeMaxAgeDays } from '../../../../../lib/jobs/live-freshness';
import { isIndustryVertical } from '../../../../../lib/jobs/live-types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawVertical = url.searchParams.get('vertical');
  const vertical = isIndustryVertical(rawVertical) ? rawVertical : 'all';
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
  const customBoards = parseCustomBoardsParam(url.searchParams.get('custom'));
  const force = url.searchParams.get('refresh') === '1';
  const maxAgeDays = normalizeMaxAgeDays(url.searchParams.get('maxAgeDays'));

  const data = await getLiveJobs({ force, vertical, q, customBoards, maxAgeDays });
  return Response.json(data, {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600' },
  });
}
