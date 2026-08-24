/**
 * A small in-process rate limiter.
 *
 * Deliberately not backed by Redis. Writing a dispatch costs real money and
 * real seconds, so the limit exists to stop obvious abuse of a single instance,
 * not to be a distributed quota system. A serverless deployment running many
 * instances needs a shared store before this means anything, and the comment is
 * here so nobody mistakes it for one.
 */

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 6;

const hits = new Map<string, number[]>();

export function checkRateLimit(key: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);

  if (recent.length >= MAX_PER_WINDOW) {
    const oldest = Math.min(...recent);
    return { allowed: false, retryAfter: Math.ceil((WINDOW_MS - (now - oldest)) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);

  // Opportunistic cleanup; the map would otherwise grow without bound.
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
  }
  return { allowed: true, retryAfter: 0 };
}

export function clientKey(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}
