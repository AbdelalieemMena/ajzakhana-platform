-- The support contact number joins the identifiers the operator configures,
-- as its own kind. It is a contact route, not somewhere to transfer money, so
-- `kind` keeps the two apart in every read.
ALTER TABLE "business_payment_methods" ALTER COLUMN "provider" TYPE varchar(24);--> statement-breakpoint
ALTER TABLE "business_payment_methods" ADD COLUMN IF NOT EXISTS "kind" varchar(16) DEFAULT 'payment' NOT NULL;--> statement-breakpoint
UPDATE "business_payment_methods" SET "kind" = 'payment' WHERE "provider" IN ('instapay', 'vodafone_cash');--> statement-breakpoint
-- Seeded with the number already in use, so nothing changes for a student on
-- the day this runs; the admin can correct it afterwards without a deploy.
INSERT INTO "business_payment_methods" ("provider", "kind", "displayName", "accountNumber", "isEnabled", "notes")
VALUES ('support_contact', 'contact', 'رقم الدعم والواتساب', '201154061733', true, 'الرقم الدولي بصيغة واتساب، بلا علامة +.')
ON CONFLICT ("provider") DO NOTHING;
