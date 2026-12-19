import { CV_ARCHETYPES } from '@ja/core/country';
import { getLiveJobs } from '../../../../lib/jobs/live-ats';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_AGE_DAYS = 45;
const THEME_COUNT = 5;
const ARCHETYPE_COUNT = Object.keys(CV_ARCHETYPES).length;

export interface PublicStatusPayload {
  ok: true;
  service: 'jobsautopilot';
  liveBoards: number;
  freshRolesCount: number;
  staleFilteredCount: number;
  maxAgeDays: number;
  themes: number;
  archetypes: number;
  timestamp: string;
}

export async function GET(): Promise<Response> {
  let liveBoards = 0;
  let freshRolesCount = 0;
  let staleFilteredCount = 0;

  try {
    const data = await getLiveJobs({ maxAgeDays: MAX_AGE_DAYS });
    liveBoards = data.totalCatalogBoards ?? data.boards.length;
    freshRolesCount = data.freshCount;
    staleFilteredCount = data.staleFilteredCount;
  } catch {
    liveBoards = 0;
    freshRolesCount = 0;
    staleFilteredCount = 0;
  }

  const payload: PublicStatusPayload = {
    ok: true,
    service: 'jobsautopilot',
    liveBoards,
    freshRolesCount,
    staleFilteredCount,
    maxAgeDays: MAX_AGE_DAYS,
    themes: THEME_COUNT,
    archetypes: ARCHETYPE_COUNT,
    timestamp: new Date().toISOString(),
  };

  return Response.json(payload, {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=120, stale-while-revalidate=300' },
  });
}
