-- Optional public share link token for flashcard decks so classmates can
-- preview and import a shared deck into their own account (organic growth).

ALTER TABLE "flashcard_decks"
  ADD COLUMN IF NOT EXISTS "shareToken" varchar(64);

CREATE UNIQUE INDEX IF NOT EXISTS "flashcard_decks_share_token_idx"
  ON "flashcard_decks" ("shareToken")
  WHERE "shareToken" IS NOT NULL;
