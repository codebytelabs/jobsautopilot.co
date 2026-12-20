import { z } from 'zod';
import { isValidExternalProfileUrl } from './quick-fill-origins';

export const QUICK_FILL_PROTOCOL_VERSION = 1 as const;
export const QUICK_FILL_SOURCE_WEB = 'jobsautopilot-web' as const;
export const QUICK_FILL_TTL_MS = 5 * 60 * 1000;
export const QUICK_FILL_FORM_WAIT_MS = 10_000;

export const QUICK_FILL_PAGE_MSG = {
  STAGE: 'JA_QUICK_FILL_STAGE',
  STATUS_QUERY: 'JA_QUICK_FILL_STATUS_QUERY',
  STATUS_RESULT: 'JA_QUICK_FILL_STATUS',
  SIGN_OUT: 'JA_QUICK_FILL_SIGN_OUT',
  ACK: 'JA_QUICK_FILL_ACK',
} as const;

export const QUICK_FILL_RUNTIME_MSG = {
  STAGE: 'ja/qf/stage',
  CLAIM_PAYLOAD: 'ja/qf/claim-payload',
  REPORT_ACK: 'ja/qf/report-ack',
  QUERY_STATUS: 'ja/qf/query-status',
  SIGN_OUT: 'ja/qf/sign-out',
  ACK_RELAY: 'ja/qf/ack-relay',
} as const;

const OptionalHttpsUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => isValidExternalProfileUrl(val), 'Expected HTTPS URL')
  .optional();

export const MinimalBasicsSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().max(40).optional(),
    linkedinUrl: OptionalHttpsUrlSchema,
    githubUrl: OptionalHttpsUrlSchema,
    portfolioUrl: OptionalHttpsUrlSchema,
  })
  .strict();

export type MinimalCandidateBasics = z.infer<typeof MinimalBasicsSchema>;

export const QuickFillAckStatusSchema = z.enum([
  'filled',
  'no_fields',
  'blocked',
  'unsupported',
  'expired',
  'error',
]);

export type QuickFillAckStatus = z.infer<typeof QuickFillAckStatusSchema>;

export const QuickFillStageRequestSchema = z
  .object({
    source: z.literal(QUICK_FILL_SOURCE_WEB),
    type: z.literal(QUICK_FILL_PAGE_MSG.STAGE),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
    correlationId: z.string().trim().min(6).max(128),
    jobId: z.string().trim().min(1).max(128),
    targetUrl: z.string().trim().min(1).max(2048),
    basics: MinimalBasicsSchema,
  })
  .strict();

export type QuickFillStageRequest = z.infer<typeof QuickFillStageRequestSchema>;

export const QuickFillStatusQuerySchema = z
  .object({
    source: z.literal(QUICK_FILL_SOURCE_WEB),
    type: z.literal(QUICK_FILL_PAGE_MSG.STATUS_QUERY),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
    nonce: z.string().trim().min(1).max(128),
    jobId: z.string().trim().min(1).max(128).optional(),
    targetUrl: z.string().trim().min(1).max(2048).optional(),
  })
  .strict();

export type QuickFillStatusQuery = z.infer<typeof QuickFillStatusQuerySchema>;

export const QuickFillSignOutSchema = z
  .object({
    source: z.literal(QUICK_FILL_SOURCE_WEB),
    type: z.literal(QUICK_FILL_PAGE_MSG.SIGN_OUT),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
  })
  .strict();

export const QuickFillAckPayloadSchema = z
  .object({
    type: z.literal(QUICK_FILL_PAGE_MSG.ACK),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
    correlationId: z.string().trim().min(1).max(128),
    jobId: z.string().trim().min(1).max(128),
    status: QuickFillAckStatusSchema,
    filledCount: z.number().int().nonnegative(),
    skippedCount: z.number().int().nonnegative(),
    reason: z.string().trim().max(64).optional(),
  })
  .strict();

export type QuickFillAckPayload = z.infer<typeof QuickFillAckPayloadSchema>;

export const WorkerStageMessageSchema = z
  .object({
    type: z.literal(QUICK_FILL_RUNTIME_MSG.STAGE),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
    correlationId: z.string().trim().min(6).max(128),
    jobId: z.string().trim().min(1).max(128),
    targetUrl: z.string().trim().min(1).max(2048),
    basics: MinimalBasicsSchema,
  })
  .strict();

export type WorkerStageMessage = z.infer<typeof WorkerStageMessageSchema>;

export const WorkerClaimMessageSchema = z
  .object({
    type: z.literal(QUICK_FILL_RUNTIME_MSG.CLAIM_PAYLOAD),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
    pageUrl: z.string().trim().min(1).max(2048),
  })
  .strict();

export type WorkerClaimMessage = z.infer<typeof WorkerClaimMessageSchema>;

export const WorkerReportAckMessageSchema = z
  .object({
    type: z.literal(QUICK_FILL_RUNTIME_MSG.REPORT_ACK),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
    correlationId: z.string().trim().min(1).max(128),
    jobId: z.string().trim().min(1).max(128),
    status: QuickFillAckStatusSchema,
    filledCount: z.number().int().nonnegative(),
    skippedCount: z.number().int().nonnegative(),
    reason: z.string().trim().max(64).optional(),
  })
  .strict();

export type WorkerReportAckMessage = z.infer<typeof WorkerReportAckMessageSchema>;

export const WorkerQueryStatusMessageSchema = z
  .object({
    type: z.literal(QUICK_FILL_RUNTIME_MSG.QUERY_STATUS),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
    jobId: z.string().trim().min(1).max(128).optional(),
    targetUrl: z.string().trim().min(1).max(2048).optional(),
  })
  .strict();

export const WorkerSignOutMessageSchema = z
  .object({
    type: z.literal(QUICK_FILL_RUNTIME_MSG.SIGN_OUT),
    version: z.literal(QUICK_FILL_PROTOCOL_VERSION),
  })
  .strict();

export type ClaimPayloadResponse =
  | {
      ok: true;
      correlationId: string;
      jobId: string;
      basics: MinimalCandidateBasics;
    }
  | {
      ok: false;
      status: Exclude<QuickFillAckStatus, 'filled'>;
      reason: string;
      correlationId?: string;
      jobId?: string;
    };

export type QuickFillUiState =
  | { kind: 'not_installed'; label: 'Not installed' }
  | { kind: 'unavailable'; label: 'Unavailable'; reason: string }
  | { kind: 'unsupported'; label: 'Unsupported'; reason: string }
  | { kind: 'ready_for_job'; label: 'Ready for this job'; jobId: string }
  | { kind: 'filled'; label: string; filledCount: number; skippedCount: number };

export function deriveQuickFillUiState(input: {
  installed: boolean;
  configOk: boolean;
  configReason?: string;
  targetSupported: boolean;
  targetReason?: string;
  jobId?: string;
  lastAck?: Pick<QuickFillAckPayload, 'status' | 'filledCount' | 'skippedCount' | 'reason'> | null;
}): QuickFillUiState {
  if (!input.installed) return { kind: 'not_installed', label: 'Not installed' };
  if (input.lastAck?.status === 'filled' && input.lastAck.filledCount > 0) {
    const noun = input.lastAck.filledCount === 1 ? 'field' : 'fields';
    return {
      kind: 'filled',
      label: `filled ${input.lastAck.filledCount} ${noun}`,
      filledCount: input.lastAck.filledCount,
      skippedCount: input.lastAck.skippedCount,
    };
  }
  if (!input.configOk) {
    return { kind: 'unavailable', label: 'Unavailable', reason: input.configReason ?? 'config_unavailable' };
  }
  if (!input.targetSupported) {
    return { kind: 'unsupported', label: 'Unsupported', reason: input.targetReason ?? 'unsupported_target' };
  }
  if (input.jobId) {
    return { kind: 'ready_for_job', label: 'Ready for this job', jobId: input.jobId };
  }
  return { kind: 'unavailable', label: 'Unavailable', reason: 'no_job_selected' };
}

export function sanitizeAck(input: {
  correlationId: string;
  jobId: string;
  status: QuickFillAckStatus;
  filledCount: number;
  skippedCount: number;
  reason?: string;
}): QuickFillAckPayload {
  const filledCount = Math.max(0, Math.floor(input.filledCount));
  const skippedCount = Math.max(0, Math.floor(input.skippedCount));
  return {
    type: QUICK_FILL_PAGE_MSG.ACK,
    version: QUICK_FILL_PROTOCOL_VERSION,
    correlationId: input.correlationId,
    jobId: input.jobId,
    status: input.status,
    filledCount,
    skippedCount,
    ...(input.reason ? { reason: input.reason.slice(0, 64) } : {}),
  };
}
