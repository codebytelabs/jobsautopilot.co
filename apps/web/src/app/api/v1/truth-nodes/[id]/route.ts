import { proxyTruth } from "../forward";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export function PATCH(req: Request, context: Context): Promise<Response> {
  return context.params.then((params) => proxyTruth(req, `/internal/truth-nodes/${params.id}`));
}

export function DELETE(req: Request, context: Context): Promise<Response> {
  return context.params.then((params) => proxyTruth(req, `/internal/truth-nodes/${params.id}`));
}
