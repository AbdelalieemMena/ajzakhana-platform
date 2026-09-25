-- Feature 4: GPA tracker. Feature 5: weekly university schedule.
-- Both are small, per-user and land together.

CREATE TABLE IF NOT EXISTS "gpa_semesters" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "name" text NOT NULL,
  "year" integer NOT NULL,
  "semesterGpa" real,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "gpa_semesters_user_idx"
  ON "gpa_semesters" ("userId","year");

CREATE TABLE IF NOT EXISTS "gpa_courses" (
  "id" serial PRIMARY KEY NOT NULL,
  "semesterId" integer NOT NULL REFERENCES "gpa_semesters"("id") ON DELETE cascade,
  "name" text NOT NULL,
  "creditHours" integer NOT NULL,
  "grade" text,
  "gradePoints" real,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "gpa_courses_semester_idx"
  ON "gpa_courses" ("semesterId");

-- Feature 5. dayOfWeek is 0=Sunday..6=Saturday, matching getUTCDay, and the
-- times are plain "HH:MM" strings: a lecture is a wall-clock slot in a
-- timetable, not an instant, so a timestamp would drift across timezones for
-- no benefit.
CREATE TABLE IF NOT EXISTS "university_schedule" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "dayOfWeek" integer NOT NULL,
  "startTime" text NOT NULL,
  "endTime" text NOT NULL,
  "subject" text NOT NULL,
  "location" text,
  "type" text DEFAULT 'lecture' NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "university_schedule_user_day_idx"
  ON "university_schedule" ("userId","dayOfWeek","startTime");
