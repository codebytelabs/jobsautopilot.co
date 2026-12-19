import { buildMatchDigestEmail, type DigestJobItem } from '../../../../lib/email/digest-builder';
import { isResendConfigured, sendTransactionalEmail } from '../../../../lib/email/resend-client';
import { getLiveJobs } from '../../../../lib/jobs/live-ats';
import type { LiveJobDto } from '../../../../lib/jobs/live-types';

export const dynamic = 'force-dynamic';

function constantTimeMatch(actual: string, expected: string): boolean {
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i += 1) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

function isCronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim() ?? '';
  if (!secret) return true;
  const authHeader = request.headers.get('authorization')?.trim() ?? '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  return constantTimeMatch(token, secret);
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

async function dispatchDigestIfConfigured(
  dryRun: boolean,
  digest: ReturnType<typeof buildMatchDigestEmail>,
): Promise<{ deliveryMode: 'live' | 'stub'; digestsDispatched: number; error?: string }> {
  const defaultMode: 'live' | 'stub' = isResendConfigured() ? 'live' : 'stub';
  if (dryRun || digest.jobCount === 0) {
    return { deliveryMode: defaultMode, digestsDispatched: 0 };
  }
  const recipient = process.env.DIGEST_RECIPIENT_EMAIL?.trim() ?? '';
  if (!recipient) {
    return { deliveryMode: defaultMode, digestsDispatched: 0 };
  }
  const result = await sendTransactionalEmail({
    to: recipient,
    subject: digest.subject,
    html: digest.html,
    text: digest.text,
  });
  if (!result.ok) {
    return {
      deliveryMode: result.deliveryMode,
      digestsDispatched: 0,
      error: result.error ?? 'Digest delivery failed',
    };
  }
  return { deliveryMode: result.deliveryMode, digestsDispatched: 1 };
}

export async function GET(request: Request): Promise<Response> {
  if (!isCronAuthorized(request)) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const url = new URL(request.url);
  const dryRunParam = url.searchParams.get('dryRun');
  const dryRun = dryRunParam === '1' || dryRunParam === 'true';

  const liveData = await getLiveJobs({ vertical: 'all' });
  const topJobs = liveData.jobs.slice(0, 5).map(mapLiveJobToDigest);
  const digest = buildMatchDigestEmail({
    roleTitle: 'Fresh High-Signal Matches',
    jobs: topJobs,
  });

  const dispatch = await dispatchDigestIfConfigured(dryRun, digest);
  if (dispatch.error) {
    return Response.json({ ok: false, error: dispatch.error }, { status: 502 });
  }

  return Response.json({
    ok: true,
    deliveryMode: dispatch.deliveryMode,
    dryRun,
    freshJobsEvaluated: liveData.jobs.length,
    digestsDispatched: dispatch.digestsDispatched,
    timestamp: new Date().toISOString(),
  });
}
