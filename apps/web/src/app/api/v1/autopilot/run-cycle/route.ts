import { AutopilotWorkspaceStateSchema } from '@ja/core/types';
import { z } from 'zod';
import { readJson } from '../../../../../lib/auth/http';
import { executeAutopilotBatch } from '../../../../../lib/autopilot/engine-runner';
import {
  assertAutopilotEligible,
  assertProfileLimit,
  resolveOptionalUserId,
} from '../../../../../lib/billing/entitlement-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RunCycleRequestSchema = z.object({
  state: AutopilotWorkspaceStateSchema,
});

export async function POST(request: Request): Promise<Response> {
  const rawBody = await readJson(request);
  const parsed = RunCycleRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: 'VALIDATION_FAILED', details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const userId = await resolveOptionalUserId(request);
  const { state } = parsed.data;
  const profileGate = await assertProfileLimit({ userId, roleProfilesCount: state.loops.length });
  if (!profileGate.allowed) {
    return Response.json(profileGate.errorBody, { status: profileGate.status });
  }
  const autopilotGate = await assertAutopilotEligible({
    userId,
    activeLoopsCount: state.loops.filter((loop) => loop.isActive).length,
    masterAutopilotEnabled: state.settings.masterAutopilotEnabled,
  });
  if (!autopilotGate.allowed) {
    return Response.json(autopilotGate.errorBody, { status: autopilotGate.status });
  }
  const { nextState, summary } = executeAutopilotBatch(state);
  return Response.json({ ok: true, data: nextState, summary }, { status: 200 });
}
