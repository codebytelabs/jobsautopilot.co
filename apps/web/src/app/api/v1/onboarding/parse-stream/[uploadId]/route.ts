import {
  signInternalEngineJwt,
  withAuthenticatedTenant,
} from "../../../../../../lib/auth/tenant-context";

export const runtime = "nodejs";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Tenant = { userId: string; requestId: string };
type RouteContext = { params: Promise<{ uploadId: string }> };
type ParseStreamPayload = {
  draft_nodes: unknown[];
  detected_gaps: string[];
  parser_tier: string;
};

export function GET(req: Request, context: RouteContext): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => streamParse(context, ctx));
}

async function streamParse(context: RouteContext, ctx: Tenant): Promise<Response> {
  const { uploadId } = await context.params;
  if (!UUID_RE.test(uploadId)) {
    return jsonError("invalid_upload_id", 400);
  }
  const token = signInternalEngineJwt(ctx.userId, ctx.requestId);
  const upstream = await fetchParsed(uploadId, token);
  if (!upstream.ok) {
    return jsonError("engine_rejected", upstream.status);
  }
  const fields = readStreamFields(await readJson(upstream));
  if (fields === null) {
    return jsonError("invalid_engine_payload", 502);
  }
  return sse(fields);
}

async function fetchParsed(uploadId: string, token: string): Promise<Response> {
  try {
    return await fetch(`${engineBaseUrl()}/internal/resumes/parse`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ upload_id: uploadId }),
    });
  } catch {
    return jsonError("engine_unreachable", 502);
  }
}

function readStreamFields(payload: unknown): ParseStreamPayload | null {
  if (!isRecord(payload) || typeof payload.parser_tier !== "string") {
    return null;
  }
  const draftNodes = unknownList(payload.draft_nodes);
  const gaps = stringList(payload.detected_gaps);
  if (draftNodes === null || gaps === null) {
    return null;
  }
  return { draft_nodes: draftNodes, detected_gaps: gaps, parser_tier: payload.parser_tier };
}

function unknownList(value: unknown): unknown[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const items: unknown[] = [];
  for (const item of value) {
    items.push(item);
  }
  return items;
}

function stringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const items: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") {
      return null;
    }
    items.push(item);
  }
  return items;
}

function sse(payload: ParseStreamPayload): Response {
  const frame = `event: parsed\ndata: ${JSON.stringify(payload)}\n\n`;
  return new Response(frame, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}

function engineBaseUrl(): string {
  const configured = process.env.ENGINE_BASE_URL;
  if (configured && configured.trim().length > 0) {
    return configured.replace(/\/$/, "");
  }
  return "http://127.0.0.1:8000";
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return JSON.parse(await response.text()) as unknown;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status });
}
