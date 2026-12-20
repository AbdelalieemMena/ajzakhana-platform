-- Personal daily Telegram DM opt-in and per-room Telegram group linking.
-- Stops spamming the community group with daily morning messages by sending
-- them privately to each linked student, and lets room leaders link a
-- dedicated Telegram group for room alerts and session summaries.

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "dailyMessageEnabled" boolean DEFAULT true NOT NULL;

ALTER TABLE "study_rooms"
  ADD COLUMN IF NOT EXISTS "telegramChatId" text,
  ADD COLUMN IF NOT EXISTS "telegramLinkedAt" timestamp;

ALTER TABLE "telegram_link_tokens"
  ADD COLUMN IF NOT EXISTS "roomId" integer REFERENCES "study_rooms"("id") ON DELETE cascade;

CREATE INDEX IF NOT EXISTS "telegram_link_tokens_room_idx"
  ON "telegram_link_tokens" ("roomId", "createdAt")
  WHERE "roomId" IS NOT NULL;
