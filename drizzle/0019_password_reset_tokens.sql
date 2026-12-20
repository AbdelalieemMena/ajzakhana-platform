-- Single-use password reset tokens delivered over Telegram (free, no SMTP).
-- Stores SHA-256 hashes only so reading the table never leaks a live link.

CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "tokenHash" varchar(64) NOT NULL UNIQUE,
  "expiresAt" timestamp NOT NULL,
  "usedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "password_reset_tokens_user_idx"
  ON "password_reset_tokens" ("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "password_reset_tokens_expiry_idx"
  ON "password_reset_tokens" ("expiresAt");
