import { proxyTruth } from "./forward";

export const runtime = "nodejs";

export function GET(req: Request): Promise<Response> {
  return proxyTruth(req, "/internal/truth-nodes");
}

export function POST(req: Request): Promise<Response> {
  return proxyTruth(req, "/internal/truth-nodes");
}
