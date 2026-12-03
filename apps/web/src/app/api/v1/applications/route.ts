import { ApplicationStatusSchema } from '@ja/core/types';
import { z } from 'zod';
import { jsonError, jsonOk, readJson } from '../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../lib/auth/tenant-context';
import {
  appendApplication,
  baseApp,
  listTrackerApplications,
  toPublicApplication,
  type TrackerRow,
} from './store';

export const runtime = 'nodejs';

const CreateBody = z.object({
  job_id: z.string().uuid(),
  status: ApplicationStatusSchema.optional(),
});

export function GET(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, (ctx) => {
    const rows = listTrackerApplications().map(toPublicApplication);
    return Promise.resolve(jsonOk({ applications: rows }, ctx.requestId));
  });
}

export async function POST(req: Request): Promise<Response> {
  return withAuthenticatedTenant(req, async (ctx) => {
    const parsed = CreateBody.safeParse(await readJson(req));
    if (!parsed.success) {
      return jsonError(422, 'APPLICATION_INVALID', 'Invalid application payload.', ctx.requestId);
    }
    const id = crypto.randomUUID();
    const row: TrackerRow = {
      ...baseApp(id, parsed.data.status ?? 'approved', 'New role', 'Employer', null),
      job_id: parsed.data.job_id,
    };
    appendApplication(row);
    return jsonOk({ application: toPublicApplication(row) }, ctx.requestId, 201);
  });
}
