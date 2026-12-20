-- Per-user Telegram delivery mode switcher (in_app / bot / room) with
-- room-leader approval required before routing a student's messages to a room group.
--
-- Using plain nullable integer for telegramTargetRoomId avoids a circular
-- foreign key order issue since study_rooms references users.

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "telegramDeliveryMode" varchar(12) DEFAULT 'bot' NOT NULL,
  ADD COLUMN IF NOT EXISTS "telegramTargetRoomId" integer,
  ADD COLUMN IF NOT EXISTS "telegramRoomApproval" varchar(12) DEFAULT 'none' NOT NULL;

CREATE INDEX IF NOT EXISTS "users_telegram_target_room_idx"
  ON "users" ("telegramTargetRoomId", "telegramRoomApproval")
  WHERE "telegramTargetRoomId" IS NOT NULL;
