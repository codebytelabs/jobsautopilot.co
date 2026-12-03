import { z } from 'zod';
import { ApplyTierSchema } from './common';

export const FieldStatusSchema = z.enum([
  'fill_verified',
  'attach_pdf',
  'draft_amber',
  'needs_user',
  'skip_honeypot',
  'skip_sensitive',
]);
export type FieldStatus = z.infer<typeof FieldStatusSchema>;

export const AdapterIdSchema = z.enum([
  'greenhouse',
  'lever',
  'ashby',
  'workday',
  'smartrecruiters',
  'recruitee',
  'personio',
  'generic_t2',
]);
export type AdapterId = z.infer<typeof AdapterIdSchema>;

export const FormFieldDescriptorSchema = z.object({
  elementRefId: z.string().min(1),
  tag: z.string().min(1),
  inputType: z.string().min(1),
  labelText: z.string(),
  ariaLabel: z.string().nullable(),
  automationId: z.string().nullable(),
  nameAttr: z.string().nullable(),
  required: z.boolean(),
  options: z.array(z.string()).optional(),
  inShadowDom: z.boolean(),
  isHoneypot: z.boolean(),
});
export type FormFieldDescriptor = z.infer<typeof FormFieldDescriptorSchema>;

export const FillPlanActionSchema = z.object({
  element_ref_id: z.string().min(1),
  status: FieldStatusSchema,
  answer_key: z.string().nullable(),
  value: z.string().nullable(),
  selected_option: z.string().nullable(),
  truth_node_ids: z.array(z.string().uuid()),
  confidence: z.number().min(0).max(1),
  review_note: z.string().nullable(),
});
export type FillPlanAction = z.infer<typeof FillPlanActionSchema>;

export const FillPlanSchema = z.object({
  adapter_id: AdapterIdSchema,
  adapter_version: z.string().min(1),
  job_id: z.string().uuid(),
  application_id: z.string().uuid(),
  actions: z.array(FillPlanActionSchema),
  pdf_target_ref_id: z.string().nullable(),
  submit_anchor_found: z.boolean(),
});
export type FillPlan = z.infer<typeof FillPlanSchema>;

export const FillReportSchema = z.object({
  adapter_id: AdapterIdSchema,
  adapter_version: z.string().min(1),
  ats_domain: z.string().min(1),
  tier: ApplyTierSchema,
  success: z.boolean(),
  failure_reason: z.string().nullable(),
  fields_total: z.number().int().nonnegative(),
  fields_filled: z.number().int().nonnegative(),
  honeypots_skipped: z.number().int().nonnegative(),
  pdf_attached: z.boolean(),
  duration_ms: z.number().int().nonnegative(),
});
export type FillReport = z.infer<typeof FillReportSchema>;

export const ExtensionDraftAnswersRequestSchema = z.object({
  job_id: z.string().uuid(),
  questions: z
    .array(
      z.object({
        field_id: z.string().min(1).max(128),
        label: z.string().min(1).max(500),
        input_type: z.enum(['text', 'textarea', 'select', 'radio', 'checkbox']),
        options: z.array(z.string().max(200)).max(50).optional(),
      }),
    )
    .min(1)
    .max(20),
});
export type ExtensionDraftAnswersRequest = z.infer<typeof ExtensionDraftAnswersRequestSchema>;

export const ExtensionDraftAnswerItemSchema = z.object({
  field_id: z.string().min(1),
  action: z.enum(['draft_ready', 'needs_user', 'skip_sensitive']),
  is_sensitive_blocked: z.boolean(),
  draft_text: z.string().nullable(),
  selected_option: z.string().nullable(),
  truth_node_ids: z.array(z.string().uuid()),
  confidence: z.number().min(0).max(1),
  review_note: z.string().min(1),
});
export type ExtensionDraftAnswerItem = z.infer<typeof ExtensionDraftAnswerItemSchema>;

export const ExtensionDraftAnswersResponseSchema = z.object({
  answers: z.array(ExtensionDraftAnswerItemSchema),
});
export type ExtensionDraftAnswersResponse = z.infer<typeof ExtensionDraftAnswersResponseSchema>;

export const ApplicationStatusSchema = z.enum([
  'approved',
  'applied',
  'screening',
  'assessment',
  'interview',
  'offer',
  'hired',
  'declined',
  'rejected',
  'ghosted',
  'withdrawn',
]);
export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;

export const ApplicationEventSourceSchema = z.enum([
  'web_ui',
  'extension_mv3',
  'cf_email_worker',
  'system_cron',
]);
export type ApplicationEventSource = z.infer<typeof ApplicationEventSourceSchema>;

export const ApplicationSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  job_id: z.string().uuid(),
  document_id: z.string().uuid().nullable(),
  tier: ApplyTierSchema,
  adapter_id: z.string().nullable(),
  status: ApplicationStatusSchema,
  submitted_at: z.string().datetime().nullable(),
  screening_qa_snapshot: z.array(
    z.object({
      field_id: z.string(),
      label: z.string(),
      answer_text: z.string().nullable(),
      truth_node_ids: z.array(z.string().uuid()),
    }),
  ),
  interview_dossier_md: z.string().nullable(),
  offer_comp_json: z.record(z.string(), z.unknown()).nullable(),
  follow_up_due_at: z.string().datetime().nullable(),
  last_status_change_at: z.string().datetime(),
  created_at: z.string().datetime(),
});
export type Application = z.infer<typeof ApplicationSchema>;

export const ApplicationEventSchema = z.object({
  id: z.number().int().positive(),
  user_id: z.string().uuid(),
  application_id: z.string().uuid(),
  event_type: z.string().min(1),
  source: ApplicationEventSourceSchema,
  payload: z.record(z.string(), z.unknown()),
  occurred_at: z.string().datetime(),
});
export type ApplicationEvent = z.infer<typeof ApplicationEventSchema>;

export const InboundEmailWebhookSchema = z.object({
  uid_token: z.string().regex(/^[a-f0-9]{24}$/),
  from_domain: z.string().min(3).max(255),
  from_name: z.string().max(255).default(''),
  subject: z.string().max(500),
  body_text: z.string().max(8000),
  message_id: z.string().min(1).max(500),
  spf_pass: z.boolean(),
  dkim_pass: z.boolean(),
  received_at: z.string().datetime(),
});
export type InboundEmailWebhook = z.infer<typeof InboundEmailWebhookSchema>;
