import { decideExport, type ExportClaim } from '@ja/core/tailoring';

export const runtime = 'nodejs';

type Context = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: Context): Promise<Response> {
  const params = await context.params;
  const claim = parseClaim(await readBody(req));
  const decision = decideExport(claim ? [claim] : []);
  return Response.json(
    { document_id: params.id, error: decision.allowed ? undefined : decision.code },
    { status: decision.httpStatus },
  );
}

async function readBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

function parseClaim(value: unknown): ExportClaim | null {
  if (!isRecord(value)) return null;
  const ids = value.truthNodeIds;
  if (typeof value.verified !== 'boolean' || typeof value.factStatus !== 'string' || !isStringList(ids)) {
    return null;
  }
  return { verified: value.verified, factStatus: value.factStatus, truthNodeIds: ids };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}
