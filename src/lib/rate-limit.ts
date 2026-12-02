import { RATE_LIMITS } from "@/types/database";

const memoryBuckets = new Map<string, number[]>();

/**
 * Pure sliding-window check used both as an in-memory fast path and in unit tests.
 */
export function checkSlidingWindow(
  timestamps: number[],
  nowMs: number,
  windowMs: number,
  limit: number
): { allowed: boolean; nextTimestamps: number[]; retryAfterSeconds: number } {
  const cutoff = nowMs - windowMs;
  const active = timestamps.filter((ts) => ts > cutoff);

  if (active.length >= limit) {
    const oldest = active[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000)
    );
    return { allowed: false, nextTimestamps: active, retryAfterSeconds };
  }

  return {
    allowed: true,
    nextTimestamps: [...active, nowMs],
    retryAfterSeconds: 0,
  };
}

export function checkMemoryRateLimit(
  key: string,
  windowMs: number,
  limit: number,
  nowMs = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  const existing = memoryBuckets.get(key) ?? [];
  const result = checkSlidingWindow(existing, nowMs, windowMs, limit);
  memoryBuckets.set(key, result.nextTimestamps);
  return {
    allowed: result.allowed,
    retryAfterSeconds: result.retryAfterSeconds,
  };
}

export function getRateLimitConfig() {
  return {
    requestsPerHour: RATE_LIMITS.REQUESTS_PER_HOUR,
    messagesPerMinute: RATE_LIMITS.MESSAGES_PER_MINUTE,
  };
}
