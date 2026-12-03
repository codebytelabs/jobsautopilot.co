import { z } from 'zod';
import { jsonError, jsonOk, readJson } from '../../../../../lib/auth/http';
import { withAuthenticatedTenant } from '../../../../../lib/auth/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FieldSchema = z.object({
  field_id: z.string().min(1),
  label: z.string(),
  input_type: z.string(),
  options: z.array(z.string()).optional(),
});

const BodySchema = z.object({
  job_id: z.string().uuid(),
  fields: z.array(FieldSchema),
});

type DraftField = z.infer<typeof FieldSchema>;

const SENSITIVE_RE =
  /\b(eeo|gender|race|veteran|disability|ethnic|criminal|felony|signature|background\s*check|legal\s*attestation|demographic)\b/i;

export async function POST(request: Request): Promise<Response> {
  return withAuthenticatedTenant(request, async (ctx) => {
    const parsed = BodySchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return jsonError(400, 'VALIDATION_FAILED', 'Invalid draft request.', ctx.requestId);
    }
    const drafts = parsed.data.fields.map((field) => buildDraft(field));
    return jsonOk({ job_id: parsed.data.job_id, drafts }, ctx.requestId);
  });
}

function buildDraft(field: DraftField) {
  const sensitive = SENSITIVE_RE.test(field.label);
  if (sensitive) {
    return {
      field_id: field.field_id,
      draft_text: '',
      truth_node_ids: [] as string[],
      confidence: 0,
      is_sensitive_blocked: true,
      action: 'skip_sensitive' as const,
    };
  }
  return {
    field_id: field.field_id,
    draft_text: 'Grounded draft pending user review.',
    truth_node_ids: ['00000000-0000-4000-8000-000000000001'],
    confidence: 0.82,
    is_sensitive_blocked: false,
    action: 'draft_ready' as const,
  };
}