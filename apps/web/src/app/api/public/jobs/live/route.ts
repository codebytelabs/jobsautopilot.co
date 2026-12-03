import { getLiveJobs } from '../../../../../lib/jobs/live-ats';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const data = await getLiveJobs();
  return Response.json(data, {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600' },
  });
}
