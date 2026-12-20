import {
  BetaFeedbackSchema,
  TELEMETRY_EVENTS,
  TelemetryEventInputSchema,
  TelemetryEventNameSchema,
  type BetaFeedbackEntry,
  type BetaFeedbackInput,
  type SystemReadiness,
  type TelemetryEventName,
  type TelemetryEventRecord,
  type TractionSnapshot,
} from './types';

export { BetaFeedbackSchema, TELEMETRY_EVENTS, TelemetryEventInputSchema, TelemetryEventNameSchema };
export type {
  BetaFeedbackEntry,
  BetaFeedbackInput,
  SystemReadiness,
  TelemetryEventName,
  TelemetryEventRecord,
  TractionSnapshot,
};

const MAX_EVENTS = 500;
const MAX_FEEDBACK = 200;
const RECENT_FEEDBACK_LIMIT = 15;
const STORE_KEY = '__ja_v12_funnel_telemetry_store__';
const PII_KEY_RE = /email|phone|name|token|secret|password|auth|cookie|address|ip/i;
const EMAIL_VALUE_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_VALUE_RE = /\+?\d[\d\s\-()]{7,}\d/g;

interface FunnelStoreState {
  counts: Record<TelemetryEventName, number>;
  events: TelemetryEventRecord[];
  feedback: BetaFeedbackEntry[];
}

export function createEmptyTelemetryCounts(): Record<TelemetryEventName, number> {
  return {
    cv_uploaded: 0,
    cv_parsed_ok: 0,
    export_pdf: 0,
    export_docx: 0,
    export_cover_letter: 0,
    guided_apply_opened: 0,
    packet_prepared: 0,
    submission_recorded: 0,
    application_submitted: 0,
    paywall_hit: 0,
    signup_completed: 0,
    beta_feedback_submitted: 0,
  };
}

function getStore(): FunnelStoreState {
  const g = globalThis as Record<string, unknown>;
  const existing = g[STORE_KEY] as FunnelStoreState | undefined;
  if (existing) return existing;
  const fresh: FunnelStoreState = { counts: createEmptyTelemetryCounts(), events: [], feedback: [] };
  g[STORE_KEY] = fresh;
  return fresh;
}

function sanitizeText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .trim()
    .replace(EMAIL_VALUE_RE, '[redacted]')
    .replace(PHONE_VALUE_RE, '[redacted]')
    .slice(0, maxLen)
    .trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeMeta(
  meta: Record<string, string | number | boolean> | undefined,
): Record<string, string | number | boolean> | undefined {
  if (!meta) return undefined;
  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (PII_KEY_RE.test(key)) continue;
    if (typeof value === 'string') {
      const clean = sanitizeText(value, 120);
      if (clean !== undefined) out[key] = clean;
    } else {
      out[key] = value;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function pushBounded<T>(list: T[], item: T, cap: number): void {
  if (list.length >= cap) {
    list.splice(0, list.length - cap + 1);
  }
  list.push(item);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function recordTelemetryEvent(
  event: TelemetryEventName,
  meta?: Record<string, string | number | boolean>,
): TelemetryEventRecord {
  const store = getStore();
  store.counts[event] = (store.counts[event] ?? 0) + 1;
  const cleanMeta = sanitizeMeta(meta);
  const record: TelemetryEventRecord = {
    id: globalThis.crypto.randomUUID(),
    event,
    timestamp: new Date().toISOString(),
    ...(cleanMeta ? { meta: cleanMeta } : {}),
  };
  pushBounded(store.events, record, MAX_EVENTS);
  return record;
}

export function recordBetaFeedback(input: BetaFeedbackInput): BetaFeedbackEntry {
  const parsed = BetaFeedbackSchema.parse(input);
  const store = getStore();
  const roleCategory = sanitizeText(parsed.roleCategory, 60);
  const market = sanitizeText(parsed.market, 40);
  const note = sanitizeText(parsed.note, 280);
  const entry: BetaFeedbackEntry = {
    id: globalThis.crypto.randomUUID(),
    rating: parsed.rating,
    betterThanOriginal: parsed.betterThanOriginal,
    ...(roleCategory ? { roleCategory } : {}),
    ...(market ? { market } : {}),
    ...(note ? { note } : {}),
    timestamp: new Date().toISOString(),
  };
  pushBounded(store.feedback, entry, MAX_FEEDBACK);
  recordTelemetryEvent('beta_feedback_submitted', {
    rating: entry.rating,
    betterThanOriginal: entry.betterThanOriginal,
  });
  return entry;
}

export function buildTractionSnapshot(input: {
  counts: Record<TelemetryEventName, number>;
  feedbackCount: number;
  yesCount: number;
  ratingSum: number;
  recentFeedback: BetaFeedbackEntry[];
  bufferedEventCount: number;
}): TractionSnapshot {
  const { counts, feedbackCount, yesCount, ratingSum, recentFeedback, bufferedEventCount } = input;
  const totalExports = counts.export_pdf + counts.export_docx + counts.export_cover_letter;
  const cvUploadToExportPct =
    counts.cv_uploaded > 0 ? Math.min(100, round2((totalExports / counts.cv_uploaded) * 100)) : 0;
  const guidedApplyConversionPct =
    counts.guided_apply_opened > 0
      ? Math.min(100, round2((counts.application_submitted / counts.guided_apply_opened) * 100))
      : 0;
  return {
    counts,
    totalExports,
    cvUploadToExportPct,
    guidedApplyConversionPct,
    pmfBetterThanOriginalPct: feedbackCount > 0 ? round2((yesCount / feedbackCount) * 100) : 0,
    avgBetaRating: feedbackCount > 0 ? round2(ratingSum / feedbackCount) : 0,
    feedbackCount,
    recentFeedback,
    bufferedEventCount,
  };
}

export function getTractionSnapshot(): TractionSnapshot {
  const store = getStore();
  const counts = { ...store.counts };
  const feedbackCount = store.feedback.length;
  const yesCount = store.feedback.filter((item) => item.betterThanOriginal === 'yes').length;
  const ratingSum = store.feedback.reduce((sum, item) => sum + item.rating, 0);
  return buildTractionSnapshot({
    counts,
    feedbackCount,
    yesCount,
    ratingSum,
    recentFeedback: store.feedback.slice(-RECENT_FEEDBACK_LIMIT).reverse(),
    bufferedEventCount: store.events.length,
  });
}

export function getSystemReadiness(): SystemReadiness {
  const authSecret = process.env.BETTER_AUTH_SECRET?.trim() ?? '';
  const hasRazorpay = Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim(),
  );
  return {
    database: Boolean(process.env.DATABASE_URL?.trim()),
    openrouter: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    resend: Boolean(process.env.RESEND_API_KEY?.trim()),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    razorpay: hasRazorpay,
    cronSecret: Boolean(process.env.CRON_SECRET?.trim()),
    rendercvSandbox: Boolean(
      process.env.RENDERCV_SANDBOX_URL?.trim() || process.env.ENABLE_LOCAL_RENDERCV === 'true',
    ),
    betterAuth: authSecret.length >= 32,
  };
}

export function resetTelemetryStoreForTests(): void {
  const store = getStore();
  store.counts = createEmptyTelemetryCounts();
  store.events = [];
  store.feedback = [];
}
