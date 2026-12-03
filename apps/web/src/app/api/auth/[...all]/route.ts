import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '../../../../lib/auth/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type AuthHandlers = ReturnType<typeof toNextJsHandler>;

let handlers: AuthHandlers | null = null;

function authHandlers(): AuthHandlers {
  handlers ??= toNextJsHandler(getAuth());
  return handlers;
}

export function GET(request: Request): Promise<Response> {
  return authHandlers().GET(request);
}

export function POST(request: Request): Promise<Response> {
  return authHandlers().POST(request);
}

export function PATCH(request: Request): Promise<Response> {
  return authHandlers().PATCH(request);
}

export function PUT(request: Request): Promise<Response> {
  return authHandlers().PUT(request);
}

export function DELETE(request: Request): Promise<Response> {
  return authHandlers().DELETE(request);
}
