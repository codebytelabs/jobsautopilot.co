import { jsonOk } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';
import { evaluateRefund, getBillingStore } from '../../../../../lib/billing/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => handleRefund(ctx));
}

async function handleRefund(ctx: { userId: string; requestId: string }): Promise<Response> {
  const store = getBillingStore();
  const evaluation = evaluateRefund(store, ctx.userId, new Date());
  if (evaluation.outcome === 'refund') {
    return jsonOk(
      { outcome: 'refund', entitlement: evaluation.entitlement, live: false },
      ctx.requestId,
    );
  }
  return jsonOk(
    {
      outcome: 'ticket',
      ticket: evaluation.ticket,
      message: evaluation.message,
      live: false,
    },
    ctx.requestId,
  );
}