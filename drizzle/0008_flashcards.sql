-- Feature 1: flashcards with SM-2 spaced repetition.
--
-- Scheduling state lives on the card, not in a separate review log: SM-2 needs
-- only the last interval, ease and repetition count to compute the next date,
-- and a history table would grow per review for data nothing reads.

CREATE TABLE IF NOT EXISTS "flashcard_decks" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "title" text NOT NULL,
  "subject" text,
  "cardCount" integer DEFAULT 0 NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "flashcard_decks_user_idx"
  ON "flashcard_decks" ("userId","createdAt" DESC);

CREATE TABLE IF NOT EXISTS "flashcard_cards" (
  "id" serial PRIMARY KEY NOT NULL,
  "deckId" integer NOT NULL REFERENCES "flashcard_decks"("id") ON DELETE cascade,
  "front" text NOT NULL,
  "back" text NOT NULL,
  "interval" integer DEFAULT 1 NOT NULL,
  "easeFactor" real DEFAULT 2.5 NOT NULL,
  "repetitions" integer DEFAULT 0 NOT NULL,
  "nextReviewAt" timestamp DEFAULT now() NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

-- Every read of this table is "the due cards in one deck, soonest first".
CREATE INDEX IF NOT EXISTS "flashcard_cards_due_idx"
  ON "flashcard_cards" ("deckId","nextReviewAt");
