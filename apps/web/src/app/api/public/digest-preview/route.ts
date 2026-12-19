import { buildMatchDigestEmail, type DigestJobItem } from '../../../../lib/email/digest-builder';
import { getLiveJobs } from '../../../../lib/jobs/live-ats';
import type { LiveJobDto } from '../../../../lib/jobs/live-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_AGE_DAYS = 45;
const PREVIEW_JOB_LIMIT = 5;

export interface DigestPreviewPayload {
  ok: true;
  subject: string;
  html: string;
  text: string;
  jobsCount: number;
  timestamp: string;
}

function mapLiveJobToDigest(job: LiveJobDto): DigestJobItem {
  const skillBonus = Math.min(12, job.skills.length * 2);
  const freshnessBonus = /today|just|1d|2d|h ago/i.test(job.postedAgo) ? 4 : 0;
  return {
    title: job.title,
    company: job.company,
    location: job.location,
    matchScore: Math.min(98, 82 + skillBonus + freshnessBonus),
    sourceUrl: job.sourceUrl,
    postedAgo: job.postedAgo,
  };
}

export async function GET(): Promise<Response> {
  let jobs: DigestJobItem[] = [];
  try {
    const liveData = await getLiveJobs({ maxAgeDays: MAX_AGE_DAYS });
    jobs = liveData.jobs.slice(0, PREVIEW_JOB_LIMIT).map(mapLiveJobToDigest);
  } catch {
    jobs = [];
  }

  const digest = buildMatchDigestEmail({
    roleTitle: 'Candidate Preview',
    jobs,
  });

  const payload: DigestPreviewPayload = {
    ok: true,
    subject: digest.subject,
    html: digest.html,
    text: digest.text,
    jobsCount: digest.jobCount,
    timestamp: new Date().toISOString(),
  };

  return Response.json(payload, {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=120, stale-while-revalidate=300' },
  });
}
