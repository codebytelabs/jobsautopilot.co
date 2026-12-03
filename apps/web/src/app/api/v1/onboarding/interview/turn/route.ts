import { jsonError } from "../../../../../../lib/auth/http";
import {
  signInternalEngineJwt,
  withAuthenticatedTenant,
} from "../../../../../../lib/auth/tenant-context";

export const runtime = "nodejs";

type Tenant = { userId: string; requestId: string };

export function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => streamTurn(req, ctx));
}

async function streamTurn(req: Request, ctx: Tenant): Promise<Response> {
  const token = signInternalEngineJwt(ctx.userId, ctx.requestId);
  const upstream = await fetch(`${engineBaseUrl()}/internal/interview/turn`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: await req.text(),
  });
  if (!upstream.ok) {
    return jsonError(upstream.status, "INTERVIEW_FAILED", await upstream.text(), ctx.requestId);
  }
  return new Response(upstream.body, {
    status: 200,
    headers: { "content-type": "text/event-stream", "x-request-id": ctx.requestId },
  });
}

function engineBaseUrl(): string {
  const configured = process.env.ENGINE_BASE_URL;
  if (configured && configured.trim().length > 0) return configured.replace(/\/$/, "");
  return "http://127.0.0.1:8000";
}
