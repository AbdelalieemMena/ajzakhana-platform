-- Extends academic_profiles to support student (high school or university)
-- and graduate onboarding with university, track, job title, workplace and bio.

ALTER TABLE "academic_profiles"
  ADD COLUMN IF NOT EXISTS "userCategory" varchar(20) DEFAULT 'student' NOT NULL,
  ADD COLUMN IF NOT EXISTS "studentLevel" varchar(20),
  ADD COLUMN IF NOT EXISTS "university" varchar(180),
  ADD COLUMN IF NOT EXISTS "highSchoolTrack" varchar(80),
  ADD COLUMN IF NOT EXISTS "jobTitle" varchar(160),
  ADD COLUMN IF NOT EXISTS "workplace" varchar(180),
  ADD COLUMN IF NOT EXISTS "bio" text;
