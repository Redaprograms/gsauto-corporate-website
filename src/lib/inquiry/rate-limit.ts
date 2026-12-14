/**
 * Minimal in-memory sliding-window rate limiter.
 *
 * Good enough to stop accidental double submits and casual abuse. On
 * serverless platforms each instance has its own memory, so for stronger
 * guarantees replace this with a shared store (e.g. Upstash Redis / Vercel KV)
 * or enable the hosting provider's firewall rate limiting.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

const hits = new Map<string, number[]>();

export function rateLimit(key: string, now = Date.now(), max = MAX_REQUESTS): { allowed: boolean; retryAfterSeconds: number } {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) {
    const retry = Math.ceil((WINDOW_MS - (now - recent[0]!)) / 1000);
    hits.set(key, recent);
    return { allowed: false, retryAfterSeconds: retry };
  }
  recent.push(now);
  hits.set(key, recent);
  // Opportunistic cleanup so the map cannot grow without bound.
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return { allowed: true, retryAfterSeconds: 0 };
}
