-- Telegram bot: account linking.
--
-- The bot is a free channel (bot API, no paid tier), which is what lets it
-- exist at all under NFR-CST-01 — the reminders in FR-NTF-03 are still dark
-- because every other delivery route costs money.

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "telegramUserId" text,
  ADD COLUMN IF NOT EXISTS "telegramLinkedAt" timestamp;

-- Partial unique: one Telegram account maps to at most one Ajzakhana account,
-- while the many unlinked users keep their NULLs.
CREATE UNIQUE INDEX IF NOT EXISTS "users_telegram_user_id_idx"
  ON "users" ("telegramUserId")
  WHERE "telegramUserId" IS NOT NULL;

-- Single-use link credentials.
--
-- Deliberately a table and not a derived value. The tempting shortcut is to
-- deep-link the user id (base64 or otherwise) and match on it, but that makes
-- every account linkable by anyone who can count — base64('5') is 'NQ=='.
-- Whoever guessed it would capture that student's Telegram link and could read
-- their streak back through /me. A token that grants access to an account is a
-- credential: random, short-lived, and spent on first use.
CREATE TABLE IF NOT EXISTS "telegram_link_tokens" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "token" varchar(64) NOT NULL UNIQUE,
  "expiresAt" timestamp NOT NULL,
  "usedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "telegram_link_tokens_user_idx"
  ON "telegram_link_tokens" ("userId","createdAt" DESC);

-- Redeeming looks a token up by value and checks it is neither spent nor stale.
CREATE INDEX IF NOT EXISTS "telegram_link_tokens_expiry_idx"
  ON "telegram_link_tokens" ("expiresAt");
