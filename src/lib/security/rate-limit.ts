interface RateLimitBucket {
  count: number;
  resetAt: number;
  lockedUntil?: number;
}

const buckets = new Map<string, RateLimitBucket>();

export interface RateLimitCheck {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000
): RateLimitCheck {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }

  if (bucket.lockedUntil && now < bucket.lockedUntil) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil((bucket.lockedUntil - now) / 1000),
    };
  }

  bucket.count += 1;
  if (bucket.count > maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, remaining: maxRequests - bucket.count, retryAfterSec: 0 };
}

export function recordFailedLogin(key: string): { locked: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { count: 0, resetAt: now + 15 * 60_000 };
  bucket.count += 1;
  if (bucket.count >= 5) {
    bucket.lockedUntil = now + 5 * 60_000;
    buckets.set(key, bucket);
    return { locked: true, retryAfterSec: 300 };
  }
  buckets.set(key, bucket);
  return { locked: false, retryAfterSec: 0 };
}

export function clearLoginFailures(key: string) {
  buckets.delete(key);
}
