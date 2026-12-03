import { jsonError } from "../../../../lib/auth/http";
import {
  signInternalEngineJwt,
  withAuthenticatedTenant,
} from "../../../../lib/auth/tenant-context";

type Tenant = { userId: string; requestId: string };

export function proxyTruth(req: Request, path: string): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => send(req, ctx, path));
}

async function send(req: Request, ctx: Tenant, path: string): Promise<Response> {
  const token = signInternalEngineJwt(ctx.userId, ctx.requestId);
  const upstream = await fetch(`${engineBaseUrl()}${path}`, await requestInit(req, token));
  if (!upstream.ok) return jsonError(upstream.status, "TRUTH_NODE_FAILED", await upstream.text(), ctx.requestId);
  return new Response(upstream.body, { status: upstream.status, headers: { "x-request-id": ctx.requestId } });
}

async function requestInit(req: Request, token: string): Promise<RequestInit> {
  const init: RequestInit = {
    method: req.method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  };
  if (req.method !== "GET" && req.method !== "HEAD") init.body = await req.text();
  return init;
}

function engineBaseUrl(): string {
  const configured = process.env.ENGINE_BASE_URL;
  if (configured && configured.trim().length > 0) return configured.replace(/\/$/, "");
  return "http://127.0.0.1:8000";
}
