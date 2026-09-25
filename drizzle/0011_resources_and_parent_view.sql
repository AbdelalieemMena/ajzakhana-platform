-- Feature 7: shared resources inside a study room.
-- Feature 9: read-only parent links.

CREATE TABLE IF NOT EXISTS "room_resources" (
  "id" serial PRIMARY KEY NOT NULL,
  "roomId" integer NOT NULL REFERENCES "study_rooms"("id") ON DELETE cascade,
  "addedByUserId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "title" text NOT NULL,
  "url" text NOT NULL,
  "type" text DEFAULT 'link' NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "room_resources_room_idx"
  ON "room_resources" ("roomId","createdAt" DESC);

-- Feature 9. The token is the credential: whoever holds the link sees the
-- page, so it is 32 random bytes rather than anything derived from the user.
-- Revoking deletes the row, which is why there is no "revoked" flag — a
-- revoked link must stop working, not merely be marked.
CREATE TABLE IF NOT EXISTS "parent_view_tokens" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "token" text NOT NULL UNIQUE,
  "label" text DEFAULT 'ولي الأمر' NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "lastViewedAt" timestamp
);

CREATE INDEX IF NOT EXISTS "parent_view_tokens_user_idx"
  ON "parent_view_tokens" ("userId","createdAt" DESC);
