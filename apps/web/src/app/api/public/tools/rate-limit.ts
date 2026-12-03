const WINDOW_MS = 60_000;

type BucketStore = Map<string, number[]>;

const buckets: Map<string, BucketStore> = new Map();

export type RateLimitOutcome =
  | { allowed: true }
  | { allowed: false; retryAfterSec: number };

export function resetPublicRateLimits(): void {
  buckets.clear();
}

export function clientKeyFromRequest(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'anonymous';
}

export function consumePublicRateLimit(
  toolId: string,
  clientKey: string,
  maxPerMinute: number,
): RateLimitOutcome {
  const now = Date.now();
  const store = bucketFor(toolId);
  const hits = prune(store.get(clientKey) ?? [], now);
  if (hits.length >= maxPerMinute) {
    const oldest = hits[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    store.set(clientKey, hits);
    return { allowed: false, retryAfterSec };
  }
  hits.push(now);
  store.set(clientKey, hits);
  return { allowed: true };
}

function bucketFor(toolId: string): BucketStore {
  let store = buckets.get(toolId);
  if (!store) {
    store = new Map();
    buckets.set(toolId, store);
  }
  return store;
}

function prune(timestamps: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS;
  return timestamps.filter((stamp) => stamp > cutoff);
}

export function rateLimitedResponse(retryAfterSec: number): Response {
  return Response.json(
    { error: { code: 'RATE_LIMITED', message: 'Too many requests', retry_after_sec: retryAfterSec } },
    { status: 429, headers: { 'retry-after': String(retryAfterSec) } },
  );
}

export function guardPublicTool(
  request: Request,
  toolId: string,
  maxPerMinute: number,
): Response | null {
  const key = clientKeyFromRequest(request);
  const outcome = consumePublicRateLimit(toolId, key, maxPerMinute);
  if (outcome.allowed) return null;
  return rateLimitedResponse(outcome.retryAfterSec);
}