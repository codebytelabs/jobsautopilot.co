import { jsonError, jsonOk, readJson } from "../../../../../lib/auth/http";
import {
  signInternalEngineJwt,
  withAuthenticatedTenant,
} from "../../../../../lib/auth/tenant-context";

export const runtime = "nodejs";

type Tenant = { userId: string; requestId: string };

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => forwardImport(req, ctx));
}

async function forwardImport(req: Request, ctx: Tenant): Promise<Response> {
  const body = await readJson(req);
  const token = signInternalEngineJwt(ctx.userId, ctx.requestId);
  const upstream = await fetch(`${engineBaseUrl()}/internal/jobs/import`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  if (!upstream.ok) return jsonError(upstream.status, "IMPORT_REJECTED", await upstream.text(), ctx.requestId);
  return jsonOk(await upstream.json(), ctx.requestId);
}

function engineBaseUrl(): string {
  const configured = process.env.ENGINE_BASE_URL;
  if (configured && configured.trim().length > 0) return configured.replace(/\/$/, "");
  return "http://127.0.0.1:8000";
}
