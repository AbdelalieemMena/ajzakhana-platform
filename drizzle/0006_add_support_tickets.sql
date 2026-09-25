-- In-app support tickets (admin "الدعم والشكاوى").
--
-- Entirely in-database by necessity: NFR-CST-01 rules out a helpdesk SaaS and
-- there is no mail provider, so a ticket is a row a student writes and an
-- operator reads in the panel. Nothing is sent anywhere.
--
-- NOTE ON SCOPE: this migration deliberately does NOT create an
-- "admin_activity_log" table. "business_audit_logs" already exists and is
-- already written by every admin mutation that matters — confirm_order and
-- reject_order (business.db.ts reviewSubscriptionOrder), grant_access and
-- grant_scholarship (saveAccessGrant), revoke_access, promote_admin. A second
-- log would split one audit trail across two tables and leave the newer one
-- thinner than the older. The activity feed reads business_audit_logs.

CREATE TABLE IF NOT EXISTS "support_tickets" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "subject" varchar(120) NOT NULL,
  "body" text NOT NULL,
  "status" varchar(20) DEFAULT 'open' NOT NULL,
  "adminNote" text,
  "resolvedBy" integer REFERENCES "users"("id") ON DELETE set null,
  "resolvedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- The admin list is always "tickets of one status, newest first", so the index
-- carries the sort as well as the filter.
CREATE INDEX IF NOT EXISTS "support_tickets_status_idx" ON "support_tickets" ("status","createdAt" DESC);

-- A student opening "تواصل معنا" reads their own tickets back.
CREATE INDEX IF NOT EXISTS "support_tickets_user_idx" ON "support_tickets" ("userId","createdAt" DESC);
