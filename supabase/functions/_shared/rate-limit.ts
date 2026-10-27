/**
 * A per-isolate rate limiter.
 *
 * Edge functions may run in several isolates at once, so this bounds abuse of
 * one instance rather than enforcing a global quota. That is the right size of
 * defence for a feature whose real cost ceiling is the Anthropic spend cap, and
 * it is stated plainly so nobody mistakes it for a distributed limiter. If a
 * hard global cap is needed later, move the counter into Postgres.
 */

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 6;
const hits = new Map<string, number[]>();

export function checkRateLimit(key: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    return { allowed: false, retryAfter: Math.ceil((WINDOW_MS - (now - Math.min(...recent))) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return { allowed: true, retryAfter: 0 };
}

export function clientKey(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}
