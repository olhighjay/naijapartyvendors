/**
 * Best-effort, in-memory sliding-window rate limiter (per server process).
 * Good enough for a single-instance deployment; swap for Redis if the app
 * is ever scaled horizontally.
 */
type Bucket = number[];

const globalForLimiter = globalThis as unknown as {
  __npvRateBuckets?: Map<string, Bucket>;
};
const buckets = (globalForLimiter.__npvRateBuckets ??= new Map<string, Bucket>());

export type RateLimitResult = { ok: boolean; retryAfterSeconds: number };

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);

  if (recent.length >= limit) {
    buckets.set(key, recent);
    return {
      ok: false,
      retryAfterSeconds: Math.ceil((windowMs - (now - recent[0])) / 1000),
    };
  }

  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
    }
  }
  return { ok: true, retryAfterSeconds: 0 };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}
