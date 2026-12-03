export const runtime = 'nodejs';

type Context = { params: Promise<{ id: string }> };

export function POST(_req: Request, context: Context): Promise<Response> {
  return context.params.then((params) =>
    Response.json({ run_id: params.id, status: 'accepted' }, { status: 202 }),
  );
}
