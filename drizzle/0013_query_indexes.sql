-- Indexes for queries that were scanning whole tables. No data changes.
--
-- academic_exams: every "upcoming exams" read filters on the owner and orders
-- by date; the only index started with subjectId.
-- study_rooms: room discovery lists active rooms newest first.
-- subscription_orders: checkout refuses a transfer reference that was already
-- used, which is a lookup on the reference alone. Not unique: rows written
-- before that check existed may already repeat one, and the check, not the
-- index, is what enforces it.
-- academic_profiles: discovery matches the viewer's college on
-- lower(btrim(college)), which a plain column index cannot serve.
--
-- Plain CREATE INDEX (not CONCURRENTLY): drizzle runs each migration inside a
-- transaction, and these tables are small enough that the brief write lock is
-- not noticed.

CREATE INDEX IF NOT EXISTS "academic_exams_user_date_idx"
  ON "academic_exams" ("userId","scheduledFor");

CREATE INDEX IF NOT EXISTS "study_rooms_active_created_idx"
  ON "study_rooms" ("isActive","createdAt");

CREATE INDEX IF NOT EXISTS "subscription_orders_transfer_reference_idx"
  ON "subscription_orders" ("transferReference");

CREATE INDEX IF NOT EXISTS "academic_profiles_college_normalized_idx"
  ON "academic_profiles" (lower(btrim("college")));
