import {
  AutopilotWorkspaceStateSchema,
  type AutopilotWorkspaceState,
  type ProfileLoop,
  type WorkArrangement,
} from '@ja/core/types';
import { profileLoops, withTenantContext } from '@ja/db';
import { eq } from '../../../../../lib/auth/drizzle';
import { readJson } from '../../../../../lib/auth/http';
import { hasSessionCookie } from '../../../../../lib/auth/request-guard';
import { getAuth } from '../../../../../lib/auth/server';
import { INITIAL_AUTOPILOT_STATE } from '../../../../../lib/autopilot/seed-state';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DbLoopRow = typeof profileLoops.$inferSelect;

async function resolveSessionUserId(request: Request): Promise<string | null> {
  if (!process.env['DATABASE_URL'] || !hasSessionCookie(request.headers.get('cookie'))) {
    return null;
  }
  try {
    const session = await getAuth().api.getSession({ headers: request.headers });
    const userId = session?.user.id;
    return userId && UUID_RE.test(userId) ? userId : null;
  } catch {
    return null;
  }
}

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

async function persistLoopsToDb(userId: string, loops: ProfileLoop[]): Promise<boolean> {
  try {
    await withTenantContext(userId, async (tx) => {
      for (const loop of loops) {
        if (!UUID_RE.test(loop.id)) continue;
        await tx
          .update(profileLoops)
          .set({
            name: loop.name,
            roleTitles: loop.roleTitles,
            targetCountries: loop.targetCountries,
            minSalaryUsd: loop.minSalaryUsd,
            stretchMode: loop.stretchMode,
            autopilotMode: loop.autopilotMode,
            dreamThreshold: loop.dreamThreshold,
            dailyLimit: loop.dailyLimit,
            visaSponsorshipNeeded: loop.visaSponsorshipNeeded,
            isActive: loop.isActive,
            highlightedSkills: loop.highlightedSkills,
            accentAngle: loop.accentAngle,
            updatedAt: new Date(),
          })
          .where(eq(profileLoops.id, loop.id));
      }
    });
    return true;
  } catch {
    return false;
  }
}

export async function GET(request: Request): Promise<Response> {
  const userId = await resolveSessionUserId(request);
  if (userId) {
    try {
      const rows = await withTenantContext(userId, (tx) =>
        tx.select().from(profileLoops).where(eq(profileLoops.userId, userId)),
      );
      if (rows.length > 0) {
        const data: AutopilotWorkspaceState = {
          ...INITIAL_AUTOPILOT_STATE,
          loops: rows.map(mapDbLoopToProfileLoop),
        };
        return Response.json({ ok: true, persistence: 'postgres', data }, { status: 200 });
      }
    } catch {
      // Fall back cleanly to offline/local workspace state.
    }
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
  const userId = await resolveSessionUserId(request);
  const savedToDb = userId ? await persistLoopsToDb(userId, parsed.data.loops) : false;
  return Response.json(
    {
      ok: true,
      persistence: savedToDb ? 'postgres' : 'local_workspace',
      data: parsed.data,
    },
    { status: 200 },
  );
}
