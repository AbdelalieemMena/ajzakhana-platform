-- Feature 2: exam countdown and the generated study plan.
--
-- The plan is materialised as rows rather than recomputed on read, because a
-- student ticks days off: a derived plan would lose every tick the moment the
-- exam date or the daily hours changed.

CREATE TABLE IF NOT EXISTS "exam_entries" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "subject" text NOT NULL,
  "examDate" date NOT NULL,
  "hoursPerDay" real DEFAULT 2 NOT NULL,
  "totalHours" integer,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

-- Every read is "this student's exams, soonest first".
CREATE INDEX IF NOT EXISTS "exam_entries_user_date_idx"
  ON "exam_entries" ("userId","examDate");

CREATE TABLE IF NOT EXISTS "study_plan_days" (
  "id" serial PRIMARY KEY NOT NULL,
  "examId" integer NOT NULL REFERENCES "exam_entries"("id") ON DELETE cascade,
  "date" date NOT NULL,
  "hoursPlanned" real NOT NULL,
  "topic" text,
  "completed" boolean DEFAULT false NOT NULL
);

CREATE INDEX IF NOT EXISTS "study_plan_days_exam_idx"
  ON "study_plan_days" ("examId","date");

-- One row per exam per day: regenerating a plan upserts rather than duplicating.
CREATE UNIQUE INDEX IF NOT EXISTS "study_plan_days_exam_date_unique"
  ON "study_plan_days" ("examId","date");
