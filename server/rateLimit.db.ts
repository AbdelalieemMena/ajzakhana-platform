// Persistent rate limiting backed by Postgres (`rate_limit_buckets`).
//
// Vercel serverless functions do not share process memory across invocations,
// so an in-memory Map resets on cold starts and lets concurrent bursts bypass
// auth/checkout limits. This uses a single atomic upsert per request.
//
// If Postgres is unreachable or migration 0014 has not been applied yet, the
// caller falls back to the in-memory bucket so sign-in and checkout stay up
// during rollout (with a single warning logged to make the fallback visible).
import { lt, sql } from "drizzle-orm";
import { rateLimitBuckets } from "../drizzle/schema.js";
import { getDb } from "./db.js";
import { consumeRateLimit, type RateBucket } from "./httpLimits.js";

const fallbackBuckets = new Map<string, RateBucket>();
let warnedFallback = false;

export type RateLimitDecision = {
  allowed: boolean;
  retryAfterMs: number;
  source: "postgres" | "memory";
};

export async function consumePersistentRateLimit(input: {
  key: string;
  now: number;
  windowMs: number;
  max: number;
}): Promise<RateLimitDecision> {
  const key = input.key.slice(0, 160);
  const nowDate = new Date(input.now);
  const nextResetAt = new Date(input.now + input.windowMs);

  const memoryFallback = (): RateLimitDecision => {
    const result = consumeRateLimit(fallbackBuckets.get(key), input.now, input.windowMs, input.max);
    fallbackBuckets.set(key, result.bucket);
    if (fallbackBuckets.size > 5_000) fallbackBuckets.clear();
    return { allowed: result.allowed, retryAfterMs: result.retryAfterMs, source: "memory" };
  };

  try {
    const db = await getDb();
    if (!db) return memoryFallback();

    const nowIso = nowDate.toISOString();
    const nextResetIso = nextResetAt.toISOString();

    const [row] = await db
      .insert(rateLimitBuckets)
      .values({ key, count: 1, resetAt: nextResetAt })
      .onConflictDoUpdate({
        target: rateLimitBuckets.key,
        set: {
          count: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= ${nowIso}::timestamp THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
          resetAt: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= ${nowIso}::timestamp THEN ${nextResetIso}::timestamp ELSE ${rateLimitBuckets.resetAt} END`,
        },
      })
      .returning({ count: rateLimitBuckets.count, resetAt: rateLimitBuckets.resetAt });

    if (!row) return memoryFallback();

    // Opportunistic cleanup so expired windows never accumulate.
    if (Math.random() < 0.02) {
      void db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.resetAt, nowDate)).catch(() => {});
    }

    const allowed = row.count <= input.max;
    const retryAfterMs = allowed ? 0 : Math.max(0, new Date(row.resetAt).getTime() - input.now);
    return { allowed, retryAfterMs, source: "postgres" };
  } catch (error) {
    if (!warnedFallback) {
      warnedFallback = true;
      console.warn(
        "[RateLimit] Postgres bucket unavailable; falling back to in-memory limiter (run pnpm db:migrate for 0014_rate_limit_buckets).",
        error instanceof Error ? error.message : error
      );
    }
    return memoryFallback();
  }
}
