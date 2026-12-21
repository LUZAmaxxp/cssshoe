const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

// Cleanup stale entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitMap.entries()) {
    if (now > record.resetAt) {
      rateLimitMap.delete(key);
    }
  }
}, 5 * 60 * 1000).unref?.();

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  keyPrefix?: string;
}

type RateLimitResult = { allowed: boolean; remaining: number; resetAt: number };

function memoryRateLimit(identifier: string, config: Required<RateLimitConfig>): RateLimitResult {
  const { maxRequests, windowMs, keyPrefix } = config;
  const key = `${keyPrefix}:${identifier}`;
  const now = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || now > record.resetAt) {
    const resetAt = now + windowMs;
    rateLimitMap.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: maxRequests - 1, resetAt };
  }

  if (record.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: record.resetAt };
  }

  record.count++;
  return { allowed: true, remaining: maxRequests - record.count, resetAt: record.resetAt };
}

async function upstashRateLimit(identifier: string, config: Required<RateLimitConfig>): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const { maxRequests, windowMs, keyPrefix } = config;
  const key = `rl:${keyPrefix}:${identifier}`;
  const windowSeconds = Math.ceil(windowMs / 1000);

  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["PTTL", key],
      ]),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: number; error?: string }>;
    const count = Number(data?.[0]?.result);
    const pttl = Number(data?.[1]?.result);
    if (!Number.isFinite(count)) return null;

    // Ensure key expires (first hit or missing TTL).
    if (count === 1 || !Number.isFinite(pttl) || pttl < 0) {
      await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([["PEXPIRE", key, windowMs]]),
        cache: "no-store",
      }).catch(() => null);
    }

    const resetAt = Date.now() + (Number.isFinite(pttl) && pttl > 0 ? pttl : windowMs);
    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      resetAt,
    };
  } catch {
    return null;
  }
}

export async function rateLimit(
  identifier: string,
  config: RateLimitConfig = { maxRequests: 60, windowMs: 60000 }
): Promise<RateLimitResult> {
  const full: Required<RateLimitConfig> = {
    maxRequests: config.maxRequests,
    windowMs: config.windowMs,
    keyPrefix: config.keyPrefix ?? "global",
  };
  const distributed = await upstashRateLimit(identifier, full);
  if (distributed) return distributed;
  return memoryRateLimit(identifier, full);
}

export function getRateLimitHeaders(
  result: { remaining: number; resetAt: number },
  maxRequests: number
): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(maxRequests),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
}

// Pre-configured rate limiters for different route types
export const rateLimiters = {
  // General API: 60 requests per minute
  api: (ip: string) =>
    rateLimit(ip, { maxRequests: 60, windowMs: 60000, keyPrefix: "api" }),

  // Auth endpoints: 10 attempts per 15 minutes
  auth: (ip: string) =>
    rateLimit(ip, { maxRequests: 10, windowMs: 15 * 60000, keyPrefix: "auth" }),

  // Upload: 20 per minute
  upload: (ip: string) =>
    rateLimit(ip, { maxRequests: 20, windowMs: 60000, keyPrefix: "upload" }),

  // Orders: 10 per minute
  orders: (ip: string) =>
    rateLimit(ip, { maxRequests: 10, windowMs: 60000, keyPrefix: "orders" }),

  // Like: 30 per minute
  like: (ip: string) =>
    rateLimit(ip, { maxRequests: 30, windowMs: 60000, keyPrefix: "like" }),
};

export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
