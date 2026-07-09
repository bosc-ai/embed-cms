/**
 * Best-effort in-memory rate limiter for login/upload (spec §11).
 *
 * DECISION: per-instance, not shared across serverless instances. That's the
 * right trade for v1 — it blunts credential-stuffing from a single instance with
 * zero infra. A globally-consistent limit would need the optional KV store; wire
 * that in if abuse becomes real.
 */

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/** Returns true if allowed, false if the limit is exceeded. */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  if (b.count > max) return false;
  return true;
}
