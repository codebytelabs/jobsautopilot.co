import { scoreJobAgainstLoop } from '@ja/core/scoring';
import {
  BaseCvProfileSchema,
  PortalJobSchema,
  ProfileLoopSchema,
  type PortalJob,
} from '@ja/core/types';
import { z } from 'zod';
import { readJson } from '../../../../../lib/auth/http';
import { buildApplicationFromJob } from '../../../../../lib/autopilot/engine-runner';
import { SEED_PORTAL_JOBS } from '../../../../../lib/autopilot/seed-jobs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ApplyRequestSchema = z.object({
  jobId: z.string().min(1),
  baseCv: BaseCvProfileSchema,
  loop: ProfileLoopSchema,
  mode: z.enum(['autopilot_24_7', '1click_approved', 'browser_companion']).default('1click_approved'),
  job: PortalJobSchema.optional(),
});

export async function POST(request: Request): Promise<Response> {
  const rawBody = await readJson(request);
  const parsed = ApplyRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: 'VALIDATION_FAILED', details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { jobId, baseCv, loop, mode, job } = parsed.data;
  const targetJob = job ?? SEED_PORTAL_JOBS.find((item) => item.id === jobId);
  if (!targetJob) {
    return Response.json({ ok: false, error: 'JOB_NOT_FOUND' }, { status: 404 });
  }
  const match = scoreJobAgainstLoop(baseCv, loop, targetJob);
  const scoredJob: PortalJob = {
    ...targetJob,
    matchScore: match.score,
    matchReasons: match.reasons,
    status: 'applied',
  };
  const application = buildApplicationFromJob(baseCv, loop, scoredJob, mode);
  return Response.json(
    {
      ok: true,
      application,
      packet: application.restitchedPacket,
    },
    { status: 200 },
  );
}
