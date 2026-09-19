-- FR-SUB-04: the confirmed InstaPay and Vodafone Cash identifiers live here as
-- seed data, not in application source. After this migration they are edited
-- from the admin panel (business.admin.savePaymentMethod), never in code.
INSERT INTO "business_payment_methods" ("provider", "displayName", "accountNumber", "isEnabled", "notes")
VALUES ('instapay', 'InstaPay', '01154061733', true, 'حوّل المبلغ ثم أرسل رقم العملية من داخل أجزخانة.')
ON CONFLICT ("provider") DO UPDATE
  SET "accountNumber" = EXCLUDED."accountNumber",
      "isEnabled" = true
  WHERE "business_payment_methods"."accountNumber" = '';--> statement-breakpoint
INSERT INTO "business_payment_methods" ("provider", "displayName", "accountNumber", "isEnabled", "notes")
VALUES ('vodafone_cash', 'Vodafone Cash', '01032868503', true, 'حوّل المبلغ ثم أرسل رقم العملية من داخل أجزخانة.')
ON CONFLICT ("provider") DO UPDATE
  SET "accountNumber" = EXCLUDED."accountNumber",
      "isEnabled" = true
  WHERE "business_payment_methods"."accountNumber" = '';
