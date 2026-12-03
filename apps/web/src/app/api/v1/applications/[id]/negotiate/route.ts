import { jsonError, jsonOk, readJson } from '../../../../../../lib/auth/http';
import {
  signInternalEngineJwt,
  withAuthenticatedTenant,
} from '../../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';

export function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  return withAuthenticatedTenant(req, (tenant) => forwardNegotiate(req, tenant, ctx.params));
}

async function forwardNegotiate(
  req: Request,
  tenant: { userId: string; requestId: string },
  params: Promise<{ id: string }>,
): Promise<Response> {
  const { id } = await params;
  const body = (await readJson(req)) as { offers?: unknown[]; ask?: string } | null;
  const token = signInternalEngineJwt(tenant.userId, tenant.requestId);
  const upstream = await fetch(`${engineBaseUrl()}/internal/career/offer-compare`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ offers: body?.offers ?? [] }),
  });
  if (!upstream.ok) {
    return jsonError(upstream.status, 'NEGOTIATE_FAILED', await upstream.text(), tenant.requestId);
  }
  const compared = await upstream.json();
  const script = counterScript(body?.ask ?? '', id);
  return jsonOk({ ...compared, negotiation_script: script }, tenant.requestId);
}

function counterScript(ask: string, applicationId: string): string {
  const line = ask.trim() || 'a competitive base aligned with verified scope';
  return (
    `Application ${applicationId}: Thanks for the offer. Based on ESTIMATE net math and scope, ` +
    `I'd appreciate movement on ${line}. Happy to share verified impact from my Truth Ledger.`
  );
}

function engineBaseUrl(): string {
  const configured = process.env.ENGINE_BASE_URL;
  if (configured && configured.trim().length > 0) return configured.replace(/\/$/, '');
  return 'http://127.0.0.1:8000';
}