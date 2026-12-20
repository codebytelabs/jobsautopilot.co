export type LifecycleTelemetryEvent = 'packet_prepared' | 'submission_recorded';

export interface LifecycleTelemetryMeta {
  atsProvider?: string | undefined;
  source?: string | undefined;
  hasUrl?: boolean | undefined;
  stage?: string | undefined;
}

const ALLOWED_META_KEYS = new Set(['atsProvider', 'source', 'hasUrl', 'stage']);

function sanitizeLifecycleMeta(
  meta: LifecycleTelemetryMeta | undefined,
): Record<string, string | number | boolean> | undefined {
  if (!meta) return undefined;
  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (!ALLOWED_META_KEYS.has(key) || value === undefined) continue;
    if (typeof value === 'string') {
      const clean = value.trim().slice(0, 64);
      if (clean.length > 0) out[key] = clean;
    } else if (typeof value === 'boolean') {
      out[key] = value;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function emitLifecycleTelemetry(
  event: LifecycleTelemetryEvent,
  meta?: LifecycleTelemetryMeta,
): void {
  const cleanMeta = sanitizeLifecycleMeta(meta);
  const payload = cleanMeta ? { event, meta: cleanMeta } : { event };
  if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('ja:lifecycle-telemetry', { detail: payload }));
  }
  if (typeof fetch === 'function') {
    void fetch('/api/public/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => undefined);
  }
}
