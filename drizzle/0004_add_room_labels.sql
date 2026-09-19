-- Specialization labels on a room. Stored as a JSON string like blocksJson, so
-- an existing room simply starts with an empty list.
ALTER TABLE "study_rooms" ADD COLUMN IF NOT EXISTS "labelsJson" text DEFAULT '[]' NOT NULL;
