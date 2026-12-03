import { z } from 'zod';
import { jsonError, jsonOk, readJson } from '../../../../../../lib/auth/http';
import { getExtensionPairStore } from '../../../../../../lib/auth/pair-store';
import { issuePairCode } from '../../../../../../lib/auth/pkce';
import { withAuthenticatedTenant } from '../../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;

const PairBodySchema = z.object({
  code_challenge: z.string().min(43).max(128),
  device_label: z.string().max(120).optional(),
});

export async function POST(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, (ctx) => createPair(request, ctx));
}

async function createPair(
  request: Request,
  ctx: { userId: string; requestId: string },
): Promise<Response> {
  const parsed = PairBodySchema.safeParse(await readJson(request));
  if (!parsed.success || !CHALLENGE_RE.test(parsed.data.code_challenge)) {
    return jsonError(400, 'VALIDATION_FAILED', 'Invalid pairing request.', ctx.requestId);
  }
  const issued = await issuePairCode(getExtensionPairStore(), {
    userId: ctx.userId,
    codeChallenge: parsed.data.code_challenge,
    deviceLabel: (parsed.data.device_label ?? '').trim(),
    now: new Date(),
  });
  return jsonOk(issued, ctx.requestId);
}
