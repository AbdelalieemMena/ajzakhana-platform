-- FR-ROM-11..17: the cohort layer on top of study rooms.
--
-- Every date column here is a varchar(10) holding an Africa/Cairo YYYY-MM-DD,
-- matching daily_worship.dateKey. That is deliberate: the weekly and midnight
-- resets these features promise are then date comparisons at read time, so
-- nothing has to be scheduled. This project has no cron and NFR-CST-01 will not
-- buy one.

-- FR-ROM-11. On the session, not the room: a room outlives its sessions, so a
-- flag on the room would leave the board frozen after the timer that set it.
ALTER TABLE "study_room_sessions" ADD COLUMN IF NOT EXISTS "silentModeActive" boolean DEFAULT false NOT NULL;

-- FR-ROM-11. One row per member per session is what distinguishes "everyone has
-- answered" from "still waiting" without keeping a separate counter.
CREATE TABLE IF NOT EXISTS "room_session_reflections" (
  "id" serial PRIMARY KEY NOT NULL,
  "roomId" integer NOT NULL REFERENCES "study_rooms"("id") ON DELETE cascade,
  "sessionId" integer NOT NULL REFERENCES "study_room_sessions"("id") ON DELETE cascade,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "sessionDate" varchar(10) NOT NULL,
  "reflectionText" varchar(140) NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "room_session_reflections_session_user_unique" ON "room_session_reflections" ("sessionId","userId");
CREATE INDEX IF NOT EXISTS "room_session_reflections_room_idx" ON "room_session_reflections" ("roomId","sessionDate");

-- FR-ROM-14 stub. FR-ROM-11 appends reflections to a session summary, so the
-- record has to exist before the archived board page FR-ROM-14 describes does.
-- JSON body so completing FR-ROM-14 needs no second migration.
CREATE TABLE IF NOT EXISTS "room_session_summaries" (
  "id" serial PRIMARY KEY NOT NULL,
  "roomId" integer NOT NULL REFERENCES "study_rooms"("id") ON DELETE cascade,
  "sessionId" integer NOT NULL UNIQUE REFERENCES "study_room_sessions"("id") ON DELETE cascade,
  "sessionDate" varchar(10) NOT NULL,
  "summaryJson" text NOT NULL,
  "boardPageId" integer REFERENCES "study_room_board_pages"("id") ON DELETE set null,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "room_session_summaries_room_idx" ON "room_session_summaries" ("roomId","sessionDate");

-- FR-ROM-12. weekStart is the Monday of the ISO week in Africa/Cairo, so the
-- Monday 00:00 reset is a lookup for a different key, not a scheduled wipe.
CREATE TABLE IF NOT EXISTS "room_weekly_challenges" (
  "id" serial PRIMARY KEY NOT NULL,
  "roomId" integer NOT NULL REFERENCES "study_rooms"("id") ON DELETE cascade,
  "challengeText" varchar(220) NOT NULL,
  "weekStart" varchar(10) NOT NULL,
  "createdBy" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "room_weekly_challenges_room_week_unique" ON "room_weekly_challenges" ("roomId","weekStart");

CREATE TABLE IF NOT EXISTS "room_challenge_statuses" (
  "id" serial PRIMARY KEY NOT NULL,
  "challengeId" integer NOT NULL REFERENCES "room_weekly_challenges"("id") ON DELETE cascade,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "status" varchar(11) NOT NULL,
  "recordedDate" varchar(10) NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "room_challenge_statuses_challenge_user_date_unique" ON "room_challenge_statuses" ("challengeId","userId","recordedDate");
CREATE INDEX IF NOT EXISTS "room_challenge_statuses_challenge_date_idx" ON "room_challenge_statuses" ("challengeId","recordedDate");

-- FR-ROM-15. Unique on roomId: a room with two "next" sessions has no next
-- session, so scheduling upserts rather than inserting.
CREATE TABLE IF NOT EXISTS "room_scheduled_sessions" (
  "id" serial PRIMARY KEY NOT NULL,
  "roomId" integer NOT NULL UNIQUE REFERENCES "study_rooms"("id") ON DELETE cascade,
  "scheduledAt" timestamp with time zone NOT NULL,
  "createdBy" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "room_scheduled_sessions_at_idx" ON "room_scheduled_sessions" ("scheduledAt");

-- FR-ROM-16. A row means absent; no row means present. The midnight reset is
-- then a date comparison, with nothing to run and nothing to clean up.
CREATE TABLE IF NOT EXISTS "room_absences" (
  "id" serial PRIMARY KEY NOT NULL,
  "roomId" integer NOT NULL REFERENCES "study_rooms"("id") ON DELETE cascade,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "absenceDate" varchar(10) NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "room_absences_room_user_date_unique" ON "room_absences" ("roomId","userId","absenceDate");
CREATE INDEX IF NOT EXISTS "room_absences_room_date_idx" ON "room_absences" ("roomId","absenceDate");
