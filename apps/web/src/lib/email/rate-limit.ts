export interface RateLimitCheck {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS_PER_WINDOW = 5;
const MAX_BUCKET_KEYS = 1000;
const buckets = new Map<string, number[]>();

function pruneHits(hits: readonly number[], now: number): number[] {
  return hits.filter((ts) => now - ts < WINDOW_MS);
}

function pruneOldBuckets(now: number): void {
  if (buckets.size < MAX_BUCKET_KEYS) return;
  for (const [key, hits] of buckets.entries()) {
    if (pruneHits(hits, now).length === 0) buckets.delete(key);
  }
}

function evaluateBucket(key: string, now: number): RateLimitCheck {
  const active = pruneHits(buckets.get(key) ?? [], now);
  if (active.length >= MAX_HITS_PER_WINDOW) {
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    buckets.set(key, active);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }
  const updated = [...active, now];
  buckets.set(key, updated);
  return { allowed: true, remaining: Math.max(0, MAX_HITS_PER_WINDOW - updated.length), retryAfterSeconds: 0 };
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp && realIp.length > 0 ? realIp : 'unknown';
}

export function checkTestEmailRateLimit(email: string, clientIp: string, now = Date.now()): RateLimitCheck {
  pruneOldBuckets(now);
  const emailKey = `email:${email.trim().toLowerCase()}`;
  const emailCheck = evaluateBucket(emailKey, now);
  if (!emailCheck.allowed) return emailCheck;

  if (clientIp !== 'unknown') {
    const ipCheck = evaluateBucket(`ip:${clientIp}`, now);
    if (!ipCheck.allowed) return ipCheck;
  }
  return emailCheck;
}

export function clearEmailRateLimit(): void {
  buckets.clear();
}
