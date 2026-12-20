export type RateBucket = { count: number; resetAt: number };

export function consumeRateLimit(
  bucket: RateBucket | undefined,
  now: number,
  windowMs: number,
  max: number
): { allowed: boolean; retryAfterMs: number; bucket: RateBucket } {
  if (!bucket || now >= bucket.resetAt) {
    return { allowed: true, retryAfterMs: 0, bucket: { count: 1, resetAt: now + windowMs } };
  }
  if (bucket.count >= max) {
    return { allowed: false, retryAfterMs: Math.max(0, bucket.resetAt - now), bucket };
  }
  return { allowed: true, retryAfterMs: 0, bucket: { count: bucket.count + 1, resetAt: bucket.resetAt } };
}

export function rateLimitScope(url: string): "auth" | "checkout" | null {
  const path = url.split("?")[0] ?? url;
  if (
    path.includes("/api/oauth") ||
    path.includes("/api/dev/owner-login") ||
    path.includes("/api/cms/auth/login") ||
    path.includes("/api/auth/login") ||
    path.includes("/api/auth/register") ||
    path.includes("/api/auth/request-reset") ||
    path.includes("/api/auth/reset-password") ||
    path.includes("/api/auth/change-password")
  ) return "auth";
  if (path.includes("checkout.submit") || path.includes("checkout.create")) return "checkout";
  return null;
}

export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "X-DNS-Prefetch-Control": "off",
};

export function readLimitEnv(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}
