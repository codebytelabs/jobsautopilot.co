import { z } from 'zod';
import { ApplyTierSchema, CountryPackIdSchema } from '../types/common';
import { MatchGradeSchema } from '../types/jobs';
import { DocumentKindSchema } from '../types/tailoring';

export const WORKFLOW_EVENT_NAMES = [
  'resume.uploaded',
  'profile.parsed',
  'fact.confirmed',
  'job.ingested',
  'job.extracted',
  'job.scored',
  'document.generated',
  'document.verified',
  'application.approved',
  'application.submitted',
  'adapter.run',
  'billing.paid',
  'account.purged',
] as const;

export const WorkflowEventNameSchema = z.enum(WORKFLOW_EVENT_NAMES);
export type WorkflowEventName = z.infer<typeof WorkflowEventNameSchema>;

export const ATS_RATE_LIMIT_KEYS = [
  'ats:greenhouse',
  'ats:lever',
  'ats:ashby',
  'ats:smartrecruiters',
  'ats:personio',
  'ats:recruitee',
  'ats:workable',
] as const;

export const AtsRateLimitKeySchema = z.enum(ATS_RATE_LIMIT_KEYS);
export type AtsRateLimitKey = z.infer<typeof AtsRateLimitKeySchema>;

export interface AtsRateLimitConfig {
  readonly key: AtsRateLimitKey;
  readonly limit: number;
  readonly duration: 'SECOND' | 'MINUTE' | 'HOUR';
}

export const ATS_RATE_LIMIT_DEFAULTS: Readonly<Record<AtsRateLimitKey, AtsRateLimitConfig>> = {
  'ats:greenhouse': { key: 'ats:greenhouse', limit: 20, duration: 'MINUTE' },
  'ats:lever': { key: 'ats:lever', limit: 15, duration: 'MINUTE' },
  'ats:ashby': { key: 'ats:ashby', limit: 15, duration: 'MINUTE' },
  'ats:smartrecruiters': { key: 'ats:smartrecruiters', limit: 15, duration: 'MINUTE' },
  'ats:personio': { key: 'ats:personio', limit: 12, duration: 'MINUTE' },
  'ats:recruitee': { key: 'ats:recruitee', limit: 15, duration: 'MINUTE' },
  'ats:workable': { key: 'ats:workable', limit: 12, duration: 'MINUTE' },
};

const TraceIdField = z.string().regex(/^[0-9a-f]{32}$/).optional();

export const ResumeUploadedPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    document_id: z.string().uuid(),
    storage_key: z.string().min(1),
    mime_type: z.enum([
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]),
    sha256: z.string().length(64),
    size_bytes: z.number().int().positive(),
    trace_id: TraceIdField,
  })
  .strict();

export const ProfileParsedPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    document_id: z.string().uuid(),
    extracted_node_count: z.number().int().nonnegative(),
    parser_engine: z.enum(['pdfplumber', 'mammoth', 'docling']),
    trace_id: TraceIdField,
  })
  .strict();

export const FactConfirmedPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    node_ids: z.array(z.string().uuid()).min(1),
    confirmed_count: z.number().int().positive(),
    trace_id: TraceIdField,
  })
  .strict();

export const JobIngestedPayloadSchema = z
  .object({
    job_id: z.string().uuid(),
    source: z.string().min(1),
    external_job_id: z.string().min(1),
    ats_host: z.string().min(1),
    trace_id: TraceIdField,
  })
  .strict();

export const JobExtractedPayloadSchema = z
  .object({
    job_id: z.string().uuid(),
    prompt_injection_detected: z.boolean(),
    confidence: z.number().min(0).max(1),
    trace_id: TraceIdField,
  })
  .strict();

export const JobScoredPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    job_id: z.string().uuid(),
    score_card_id: z.string().uuid(),
    total_score: z.number().min(0).max(100),
    grade: MatchGradeSchema,
    trace_id: TraceIdField,
  })
  .strict();

export const DocumentGeneratedPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    job_id: z.string().uuid(),
    document_id: z.string().uuid(),
    kind: DocumentKindSchema,
    country_pack: CountryPackIdSchema,
    trace_id: TraceIdField,
  })
  .strict();

export const DocumentVerifiedPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    document_id: z.string().uuid(),
    export_verified: z.boolean(),
    page_count: z.number().int().positive(),
    ats_parse_score: z.number().min(0).max(100),
    trace_id: TraceIdField,
  })
  .strict();

export const ApplicationApprovedPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    application_id: z.string().uuid(),
    job_id: z.string().uuid(),
    document_id: z.string().uuid(),
    tier: ApplyTierSchema,
    trace_id: TraceIdField,
  })
  .strict();

export const ApplicationSubmittedPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    application_id: z.string().uuid(),
    job_id: z.string().uuid(),
    adapter_id: z.string().min(1),
    submitted_at: z.string().datetime(),
    trace_id: TraceIdField,
  })
  .strict();

export const AdapterRunPayloadSchema = z
  .object({
    adapter_id: z.string().min(1),
    ats_host: z.string().min(1),
    rate_limit_key: AtsRateLimitKeySchema,
    success: z.boolean(),
    duration_ms: z.number().int().nonnegative(),
    trace_id: TraceIdField,
  })
  .strict();

export const BillingPaidPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    provider: z.enum(['stripe', 'razorpay']),
    plan_code: z.string().min(1),
    event_id: z.string().min(1),
    amount_minor: z.number().int().nonnegative(),
    currency: z.string().length(3),
    trace_id: TraceIdField,
  })
  .strict();

export const AccountPurgedPayloadSchema = z
  .object({
    user_id: z.string().uuid(),
    purge_request_id: z.string().uuid(),
    storage_objects_deleted: z.number().int().nonnegative(),
    db_rows_deleted: z.number().int().nonnegative(),
    completed_at: z.string().datetime(),
    trace_id: TraceIdField,
  })
  .strict();

export const WorkflowEventPayloadSchemas = {
  'resume.uploaded': ResumeUploadedPayloadSchema,
  'profile.parsed': ProfileParsedPayloadSchema,
  'fact.confirmed': FactConfirmedPayloadSchema,
  'job.ingested': JobIngestedPayloadSchema,
  'job.extracted': JobExtractedPayloadSchema,
  'job.scored': JobScoredPayloadSchema,
  'document.generated': DocumentGeneratedPayloadSchema,
  'document.verified': DocumentVerifiedPayloadSchema,
  'application.approved': ApplicationApprovedPayloadSchema,
  'application.submitted': ApplicationSubmittedPayloadSchema,
  'adapter.run': AdapterRunPayloadSchema,
  'billing.paid': BillingPaidPayloadSchema,
  'account.purged': AccountPurgedPayloadSchema,
} as const;

export type WorkflowEventPayloadMap = {
  [K in WorkflowEventName]: z.infer<(typeof WorkflowEventPayloadSchemas)[K]>;
};

export function parseWorkflowEventPayload<K extends WorkflowEventName>(
  eventName: K,
  payload: unknown,
): WorkflowEventPayloadMap[K] {
  const schema = WorkflowEventPayloadSchemas[eventName];
  return schema.parse(payload) as WorkflowEventPayloadMap[K];
}

const HOST_TO_RATE_LIMIT: ReadonlyArray<readonly [RegExp, AtsRateLimitKey]> = [
  [/greenhouse/i, 'ats:greenhouse'],
  [/lever/i, 'ats:lever'],
  [/ashby/i, 'ats:ashby'],
  [/smartrecruiters/i, 'ats:smartrecruiters'],
  [/personio/i, 'ats:personio'],
  [/recruitee/i, 'ats:recruitee'],
  [/workable/i, 'ats:workable'],
];

export function resolveAtsRateLimitKey(atsHostOrAdapter: string): AtsRateLimitKey | null {
  const normalized = atsHostOrAdapter.trim().toLowerCase();
  if (normalized.length === 0) return null;
  for (const [pattern, key] of HOST_TO_RATE_LIMIT) {
    if (pattern.test(normalized)) return key;
  }
  return null;
}
