import { jsonError, jsonOk, readJson } from "../../../../../lib/auth/http";
import { withAuthenticatedTenant } from "../../../../../lib/auth/tenant-context";
import { z } from "zod";

export const runtime = "nodejs";

const ConsentBody = z.object({
  age_confirmed_18: z.boolean(),
  grants: z.array(z.object({ purpose: z.string().min(1), granted: z.boolean(), policy_version: z.string().min(1) })),
});

export function GET(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) =>
    Promise.resolve(jsonOk({ age_confirmed_18: false, grants: [] }, ctx.requestId)),
  );
}

export function PUT(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => saveConsent(req, ctx.requestId));
}

async function saveConsent(req: Request, requestId: string): Promise<Response> {
  const parsed = ConsentBody.safeParse(await readJson(req));
  if (!parsed.success || !parsed.data.age_confirmed_18 || missingMandatory(parsed.data.grants)) {
    return jsonError(422, "CONSENT_REQUIRED", "Confirm you are 18 and accept the required notices.", requestId);
  }
  return jsonOk({ age_confirmed_18: true, grants: parsed.data.grants }, requestId);
}

function missingMandatory(grants: { purpose: string; granted: boolean }[]): boolean {
  const granted = new Set(grants.filter((grant) => grant.granted).map((grant) => grant.purpose));
  return !granted.has("core_ai_scoring_and_tailoring") || !granted.has("cross_border_llm_processing");
}
