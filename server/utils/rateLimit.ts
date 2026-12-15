// server/utils/rateLimit.ts
// Limitador de frecuencia en memoria por IP y ruta para proteger autenticación y API.

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now()
  let bucket = buckets.get(key)
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 1, resetAt: now + windowMs }
    buckets.set(key, bucket)
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000)
    }
  }

  bucket.count++
  const allowed = bucket.count <= maxRequests
  return {
    allowed,
    remaining: Math.max(0, maxRequests - bucket.count),
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
  }
}

export function clearRateLimits(): void {
  buckets.clear()
}
