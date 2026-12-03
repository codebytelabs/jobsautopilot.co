import { z } from 'zod';
import { jsonError, jsonOk, readJson } from '../../../../../../lib/auth/http';
import { signInternalEngineJwt } from '../../../../../../lib/auth/jwt';
import { getExtensionPairStore } from '../../../../../../lib/auth/pair-store';
import { exchangePairCode, rotateRefreshToken, type PairExchangeResult } from '../../../../../../lib/auth/pkce';
import { resolveRequestId } from '../../../../../../lib/auth/request-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TokenBodySchema = z.object({
  pair_code: z.string().min(16).max(256).optional(),
  code_verifier: z.string().min(43).max(128).optional(),
  refresh_token: z.string().min(16).max(256).optional(),
});

const PAIR_MESSAGES = {
  PKCE_MISMATCH: 'PKCE code challenge did not match.',
  PAIR_CODE_INVALID: 'Pairing code is invalid.',
  PAIR_CODE_CONSUMED: 'Pairing code was already used.',
} as const;

export async function POST(request: Request): Promise<Response> {
  const requestId = resolveRequestId(request.headers.get('x-request-id'));
  const parsed = TokenBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, 'VALIDATION_FAILED', 'Invalid token request.', requestId);
  const now = new Date();
  const store = getExtensionPairStore();
  if (parsed.data.pair_code !== undefined) {
    if (parsed.data.code_verifier === undefined) {
      return jsonError(400, 'VALIDATION_FAILED', 'Invalid token request.', requestId);
    }
    const exchanged = await exchangePairCode(store, {
      pairCode: parsed.data.pair_code,
      verifier: parsed.data.code_verifier,
      now,
    });
    return tokenResponse(exchanged, requestId);
  }
  if (parsed.data.refresh_token === undefined) {
    return jsonError(400, 'VALIDATION_FAILED', 'Invalid token request.', requestId);
  }
  return tokenResponse(await rotateRefreshToken(store, parsed.data.refresh_token, now), requestId);
}

function tokenResponse(result: PairExchangeResult, requestId: string): Response {
  if (!result.ok) return jsonError(result.status, result.error, PAIR_MESSAGES[result.error], requestId);
  return jsonOk(
    {
      access_token: signInternalEngineJwt(result.userId, requestId),
      refresh_token: result.refreshToken,
      token_type: 'Bearer',
      expires_in: 900,
    },
    requestId,
  );
}
