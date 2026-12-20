-- Shared rate-limit counters across Vercel serverless instances.
-- Keeps auth and checkout throttling effective across cold starts without
-- adding Redis or any paid service (NFR-CST-01).

CREATE TABLE IF NOT EXISTS "rate_limit_buckets" (
  "key" varchar(160) PRIMARY KEY NOT NULL,
  "count" integer NOT NULL,
  "resetAt" timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS "rate_limit_buckets_reset_idx"
  ON "rate_limit_buckets" ("resetAt");
