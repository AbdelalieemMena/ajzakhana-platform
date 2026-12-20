-- Lets a room owner or leader hide a room from college-scoped suggestions.
-- Existing rooms stay discoverable by default; invite-code entry is unchanged.

ALTER TABLE "study_rooms"
  ADD COLUMN IF NOT EXISTS "isDiscoverable" boolean DEFAULT true NOT NULL;
