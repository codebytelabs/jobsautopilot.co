import {
  AutopilotWorkspaceStateSchema,
  type AutopilotWorkspaceState,
  type ProfileLoop,
  type WorkArrangement,
} from '@ja/core/types';
import { profileLoops, profiles, withTenantContext, type TenantTransaction } from '@ja/db';
import { eq } from '../../../../../lib/auth/drizzle';
import { readJson } from '../../../../../lib/auth/http';
import { INITIAL_AUTOPILOT_STATE } from '../../../../../lib/autopilot/seed-state';
import {
  assertAutopilotEligible,
  assertProfileLimit,
  resolveOptionalUserId,
} from '../../../../../lib/billing/entitlement-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type DbLoopRow = typeof profileLoops.$inferSelect;

function normalizeWorkModes(modes: readonly string[]): WorkArrangement[] {
  const valid = modes.filter(
    (m): m is WorkArrangement => m === 'remote' || m === 'hybrid' || m === 'onsite',
  );
  return valid.length > 0 ? valid : ['remote', 'hybrid'];
}

function mapDbLoopToProfileLoop(row: DbLoopRow, index: number): ProfileLoop {
  const fallback = INITIAL_AUTOPILOT_STATE.loops[index];
  return {
    id: row.id,
    name: row.name,
    roleTitles: row.roleTitles.length > 0 ? row.roleTitles : [row.name],
    targetCountries: row.targetCountries.length > 0 ? row.targetCountries : ['Remote'],
    workModes: normalizeWorkModes(row.workModes),
    minSalaryUsd: row.minSalaryUsd,
    currency: row.currency.trim() || 'USD',
    stretchMode: row.stretchMode,
    autopilotMode: row.autopilotMode,
    dreamThreshold: row.dreamThreshold,
    dailyLimit: row.dailyLimit,
    visaSponsorshipNeeded: row.visaSponsorshipNeeded,
    isActive: row.isActive,
    highlightedSkills: row.highlightedSkills,
    accentAngle: row.accentAngle || row.name,
    stats: fallback?.stats ?? {
      matchedCount: 0,
      restitchedCount: 0,
      autoAppliedCount: 0,
      needsActionCount: 0,
      repliesCount: 0,
    },
  };
}

function extractCandidateState(body: unknown): unknown {
  if (typeof body === 'object' && body !== null && 'data' in body) {
    return (body as { data?: unknown }).data;
  }
  return body;
}

async function syncUuidLoops(tx: TenantTransaction, loops: ProfileLoop[]): Promise<void> {
  for (const loop of loops) {
    if (!UUID_RE.test(loop.id)) continue;
    await tx.update(profileLoops).set({
      name: loop.name, roleTitles: loop.roleTitles, targetCountries: loop.targetCountries,
      minSalaryUsd: loop.minSalaryUsd, stretchMode: loop.stretchMode, autopilotMode: loop.autopilotMode,
      dreamThreshold: loop.dreamThreshold, dailyLimit: loop.dailyLimit,
      visaSponsorshipNeeded: loop.visaSponsorshipNeeded, isActive: loop.isActive,
      highlightedSkills: loop.highlightedSkills, accentAngle: loop.accentAngle, updatedAt: new Date(),
    }).where(eq(profileLoops.id, loop.id));
  }
}

async function readWorkspaceFromDb(userId: string): Promise<AutopilotWorkspaceState | null> {
  if (!process.env['DATABASE_URL']) return null;
  try {
    return await withTenantContext(userId, async (tx) => {
      const profileRows = await tx.select({ jsonResume: profiles.jsonResume })
        .from(profiles).where(eq(profiles.userId, userId)).limit(1);
      const parsed = AutopilotWorkspaceStateSchema.safeParse(profileRows[0]?.jsonResume?.['autopilotWorkspace']);
      if (parsed.success) return parsed.data;
      const loopRows = await tx.select().from(profileLoops).where(eq(profileLoops.userId, userId));
      if (loopRows.length === 0) return null;
      return { ...INITIAL_AUTOPILOT_STATE, loops: loopRows.map(mapDbLoopToProfileLoop) };
    });
  } catch {
    return null;
  }
}

async function persistWorkspaceToDb(
  userId: string,
  state: AutopilotWorkspaceState,
): Promise<boolean> {
  if (!process.env['DATABASE_URL']) return false;
  try {
    await withTenantContext(userId, async (tx) => {
      const existingRows = await tx
        .select({ jsonResume: profiles.jsonResume })
        .from(profiles)
        .where(eq(profiles.userId, userId))
        .limit(1);
      const nextResume: Record<string, unknown> = {
        ...(existingRows[0]?.jsonResume ?? {}),
        autopilotWorkspace: state,
      };
      const updatedAt = new Date();
      await tx
        .insert(profiles)
        .values({ userId, jsonResume: nextResume, updatedAt })
        .onConflictDoUpdate({
          target: profiles.userId,
          set: { jsonResume: nextResume, updatedAt },
        });
      await syncUuidLoops(tx, state.loops);
    });
    return true;
  } catch {
    return false;
  }
}

export async function GET(request: Request): Promise<Response> {
  const userId = await resolveOptionalUserId(request);
  const dbState = userId ? await readWorkspaceFromDb(userId) : null;
  if (dbState) {
    return Response.json({ ok: true, persistence: 'postgres', data: dbState }, { status: 200 });
  }
  return Response.json(
    { ok: true, persistence: 'local_workspace', data: INITIAL_AUTOPILOT_STATE },
    { status: 200 },
  );
}

export async function PUT(request: Request): Promise<Response> {
  const rawBody = await readJson(request);
  const parsed = AutopilotWorkspaceStateSchema.safeParse(extractCandidateState(rawBody));
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: 'VALIDATION_FAILED', details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const userId = await resolveOptionalUserId(request);
  const profileGate = await assertProfileLimit({ userId, roleProfilesCount: parsed.data.loops.length });
  if (!profileGate.allowed) {
    return Response.json(profileGate.errorBody, { status: profileGate.status });
  }
  const activeLoopsCount = parsed.data.loops.filter((loop) => loop.isActive).length;
  const autopilotGate = await assertAutopilotEligible({
    userId,
    activeLoopsCount,
    masterAutopilotEnabled: parsed.data.settings.masterAutopilotEnabled,
  });
  if (!autopilotGate.allowed) {
    return Response.json(autopilotGate.errorBody, { status: autopilotGate.status });
  }
  const savedToDb = userId ? await persistWorkspaceToDb(userId, parsed.data) : false;
  return Response.json(
    {
      ok: true,
      persistence: savedToDb ? 'postgres' : 'local_workspace',
      data: parsed.data,
    },
    { status: 200 },
  );
}
