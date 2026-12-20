import { z } from 'zod';

export const TELEMETRY_EVENTS = [
  'cv_uploaded',
  'cv_parsed_ok',
  'export_pdf',
  'export_docx',
  'export_cover_letter',
  'guided_apply_opened',
  'packet_prepared',
  'submission_recorded',
  'application_submitted',
  'paywall_hit',
  'signup_completed',
  'beta_feedback_submitted',
] as const;

export type TelemetryEventName = (typeof TELEMETRY_EVENTS)[number];

export const TelemetryEventNameSchema = z.enum(TELEMETRY_EVENTS);

export const TelemetryMetaValueSchema = z.union([z.string().max(120), z.number().finite(), z.boolean()]);

export const TelemetryEventInputSchema = z.object({
  event: TelemetryEventNameSchema,
  meta: z.record(z.string().min(1).max(64), TelemetryMetaValueSchema).optional(),
});

export type TelemetryEventInput = z.infer<typeof TelemetryEventInputSchema>;

export const BETTER_THAN_ORIGINAL_VALUES = ['yes', 'close', 'not_yet'] as const;
export type BetterThanOriginal = (typeof BETTER_THAN_ORIGINAL_VALUES)[number];

export const BetaFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  betterThanOriginal: z.enum(BETTER_THAN_ORIGINAL_VALUES),
  roleCategory: z.string().trim().max(60).optional(),
  market: z.string().trim().max(40).optional(),
  note: z.string().trim().max(280).optional(),
});

export type BetaFeedbackInput = z.infer<typeof BetaFeedbackSchema>;

export interface TelemetryEventRecord {
  id: string;
  event: TelemetryEventName;
  timestamp: string;
  meta?: Record<string, string | number | boolean>;
}

export interface BetaFeedbackEntry {
  id: string;
  rating: number;
  betterThanOriginal: BetterThanOriginal;
  roleCategory?: string;
  market?: string;
  note?: string;
  timestamp: string;
}

export interface SystemReadiness {
  database: boolean;
  openrouter: boolean;
  resend: boolean;
  stripe: boolean;
  razorpay: boolean;
  cronSecret: boolean;
  rendercvSandbox: boolean;
  betterAuth: boolean;
}

export interface TractionSnapshot {
  counts: Record<TelemetryEventName, number>;
  totalExports: number;
  cvUploadToExportPct: number;
  guidedApplyConversionPct: number;
  pmfBetterThanOriginalPct: number;
  avgBetaRating: number;
  feedbackCount: number;
  recentFeedback: BetaFeedbackEntry[];
  bufferedEventCount: number;
}

export interface TractionApiResponse {
  ok: true;
  generatedAt: string;
  readiness: SystemReadiness;
  metrics: TractionSnapshot;
}
