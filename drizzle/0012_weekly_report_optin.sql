-- Feature 8: the weekly progress report.
--
-- Delivered over Telegram, not SMTP. Two reasons, both standing constraints
-- rather than preferences: FEATURES.md lists SMTP as out of operational scope,
-- and registration here never verifies an address — "البريد معرّف للتفرقة بين
-- الحسابات لا قناة موثوقة... لا يُرسل إليه شيء". Mailing unverified addresses
-- is the documented reason FR-NTF-03 was deferred in the first place.
--
-- The bot is already a free, consented channel: linking it is an explicit act,
-- and the link card already promises a daily message.

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "weeklyReportEnabled" boolean DEFAULT true NOT NULL;
