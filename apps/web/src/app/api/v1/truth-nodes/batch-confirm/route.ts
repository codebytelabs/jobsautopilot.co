import { proxyTruth } from "../forward";

export const runtime = "nodejs";

export function POST(req: Request): Promise<Response> {
  return proxyTruth(req, "/internal/truth-nodes/confirm");
}
