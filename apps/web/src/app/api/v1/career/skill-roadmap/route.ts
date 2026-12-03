import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import {
  signInternalEngineJwt,
  withAuthenticatedTenant,
} from '../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (tenant) => forwardRoadmap(req, tenant));
}

async function forwardRoadmap(
  req: Request,
  tenant: { userId: string; requestId: string },
): Promise<Response> {
  const body = await readJson(req);
  const token = signInternalEngineJwt(tenant.userId, tenant.requestId);
  const upstream = await fetch(`${engineBaseUrl()}/internal/career/skill-roadmap`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  if (!upstream.ok) {
    return jsonError(upstream.status, 'SKILL_ROADMAP_FAILED', await upstream.text(), tenant.requestId);
  }
  return jsonOk(await upstream.json(), tenant.requestId);
}

function engineBaseUrl(): string {
  const configured = process.env.ENGINE_BASE_URL;
  if (configured && configured.trim().length > 0) return configured.replace(/\/$/, '');
  return 'http://127.0.0.1:8000';
}