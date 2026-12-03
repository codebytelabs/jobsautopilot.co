import { z } from 'zod';

export const CountryPackIdSchema = z.enum([
  'us',
  'uk',
  'de_dach',
  'nl_eu',
  'sg_apac',
  'au',
  'in',
  'gulf_mena',
]);
export type CountryPackId = z.infer<typeof CountryPackIdSchema>;

export const WorkModeSchema = z.enum(['remote', 'hybrid', 'onsite', 'any', 'unknown']);
export type WorkMode = z.infer<typeof WorkModeSchema>;

export const ApplyTierSchema = z.enum(['T0', 'T1', 'T2', 'T3']);
export type ApplyTier = z.infer<typeof ApplyTierSchema>;

export const ApiErrorCodeSchema = z.enum([
  'VALIDATION_FAILED',
  'UNAUTHORIZED',
  'CONSENT_REQUIRED',
  'QUOTA_EXCEEDED',
  'EXPORT_BLOCKED_UNVERIFIED_CLAIM',
  'RATE_LIMIT_EXCEEDED',
  'ADAPTER_KILL_SWITCHED',
  'INTERNAL_ERROR',
]);
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export const ApiErrorDetailSchema = z.object({
  field: z.string().min(1),
  reason: z.string().min(1),
});
export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;

export const ApiErrorEnvelopeSchema = z.object({
  error: z.object({
    code: ApiErrorCodeSchema,
    message: z.string().min(1),
    request_id: z.string().min(1),
    details: z.array(ApiErrorDetailSchema).optional(),
  }),
});
export type ApiErrorEnvelope = z.infer<typeof ApiErrorEnvelopeSchema>;
