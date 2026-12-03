import { tailorSse } from '@ja/core/tailoring';

export const runtime = 'nodejs';

type Context = { params: Promise<{ runId: string }> };

export function GET(_req: Request, context: Context): Promise<Response> {
  return context.params.then((params) => {
    return new Response(tailorSse(params.runId), {
      status: 200,
      headers: { 'content-type': 'text/event-stream' },
    });
  });
}
