import { withTenantContext } from '@ja/db';
import { UserPreferencesSchema } from '@ja/core/types';
import { jsonError, jsonOk, readJson } from '../../../../lib/auth/http';
import { enqueuePreferenceRescore, readPreferences, writePreferences } from '../../../../lib/auth/preferences';
import { withAuthenticatedTenant } from '../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, (ctx) => loadPreferences(ctx.userId, ctx.requestId));
}

export async function PUT(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, (ctx) => savePreferences(request, ctx));
}

async function loadPreferences(userId: string, requestId: string): Promise<Response> {
  try {
    const preferences = await withTenantContext(userId, (tx) => readPreferences(tx, userId));
    return jsonOk({ preferences, rescore_enqueued: false }, requestId);
  } catch {
    return jsonError(500, 'INTERNAL_ERROR', 'Could not load preferences.', requestId);
  }
}

async function savePreferences(
  request: Request,
  ctx: { userId: string; requestId: string },
): Promise<Response> {
  const parsed = UserPreferencesSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return jsonError(400, 'VALIDATION_FAILED', 'Invalid preferences.', ctx.requestId);
  }
  try {
    const preferences = await withTenantContext(ctx.userId, (tx) =>
      writePreferences(tx, ctx.userId, parsed.data),
    );
    const rescore = enqueuePreferenceRescore(ctx.userId, ctx.requestId);
    return jsonOk({ preferences, rescore_enqueued: true, rescore }, ctx.requestId);
  } catch {
    return jsonError(500, 'INTERNAL_ERROR', 'Could not save preferences.', ctx.requestId);
  }
}
