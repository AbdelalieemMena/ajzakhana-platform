// Feature 1: flashcard decks, cards, and SM-2 review.
//
// Every query is scoped by the owning user. A deck id is a guessable integer,
// so a read that trusted it would hand any student any other student's cards.
import { randomBytes } from "node:crypto";
import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";

import { getDb } from "./db.js";
import { flashcardCards, flashcardDecks, users } from "../drizzle/schema.js";
import { reviewCard, type Sm2State } from "../shared/sm2.js";

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  return db;
}

/** Throws unless the deck belongs to this user. Every entry point goes through it. */
async function assertDeckOwner(userId: number, deckId: number) {
  const db = await requireDb();
  const deck = (await db.select().from(flashcardDecks)
    .where(and(eq(flashcardDecks.id, deckId), eq(flashcardDecks.userId, userId)))
    .limit(1))[0];
  if (!deck) throw new Error("هذه المجموعة غير متاحة لحسابك.");
  return deck;
}

export async function createDeck(input: { userId: number; title: string; subject?: string | null }) {
  const db = await requireDb();
  const inserted = await db.insert(flashcardDecks).values({
    userId: input.userId,
    title: input.title.trim(),
    subject: input.subject?.trim() || null,
  }).returning({ id: flashcardDecks.id });
  return { id: inserted[0]?.id ?? null };
}

/**
 * Decks with their true card count and how many are due now.
 *
 * cardCount on the row is kept updated on insert, but the due count has to be
 * counted per read — it changes with the clock, not with a write.
 */
export async function listDecks(userId: number) {
  const db = await requireDb();
  const decks = await db.select().from(flashcardDecks)
    .where(eq(flashcardDecks.userId, userId))
    .orderBy(asc(flashcardDecks.createdAt));
  if (!decks.length) return [];

  const counts = await db.select({
    deckId: flashcardCards.deckId,
    total: sql<number>`count(*)::int`,
    // Same clock as getDueCards, or the badge and the session disagree.
    due: sql<number>`count(*) filter (where ${flashcardCards.nextReviewAt} <= now())::int`,
  })
    .from(flashcardCards)
    .where(inArray(flashcardCards.deckId, decks.map((deck) => deck.id)))
    .groupBy(flashcardCards.deckId);

  const byDeck = new Map(counts.map((row) => [row.deckId, row]));
  return decks.map((deck) => ({
    ...deck,
    cardCount: byDeck.get(deck.id)?.total ?? 0,
    dueCount: byDeck.get(deck.id)?.due ?? 0,
  }));
}

export async function createCard(input: { userId: number; deckId: number; front: string; back: string }) {
  await assertDeckOwner(input.userId, input.deckId);
  const db = await requireDb();
  return db.transaction(async (tx) => {
    const inserted = await tx.insert(flashcardCards).values({
      deckId: input.deckId,
      front: input.front.trim(),
      back: input.back.trim(),
    }).returning({ id: flashcardCards.id });
    // Denormalised count, kept honest in the same transaction as the insert.
    await tx.update(flashcardDecks)
      .set({ cardCount: sql`${flashcardDecks.cardCount} + 1` })
      .where(eq(flashcardDecks.id, input.deckId));
    return { id: inserted[0]?.id ?? null };
  });
}

export async function listDeckCards(userId: number, deckId: number) {
  await assertDeckOwner(userId, deckId);
  const db = await requireDb();
  return db.select().from(flashcardCards)
    .where(eq(flashcardCards.deckId, deckId))
    .orderBy(asc(flashcardCards.createdAt));
}

/** Cards whose next review has come due, soonest first. */
export async function getDueCards(userId: number, deckId: number, limit = 50) {
  await assertDeckOwner(userId, deckId);
  const db = await requireDb();
  // Compared against the database's clock, not this process's.
  //
  // nextReviewAt defaults to the DB now(), so comparing it to a JS Date makes
  // "is this due" depend on the skew between two machines. Measured here at
  // 0.7s with Node behind, which was enough to hide a card a student had just
  // created and immediately tried to study.
  return db.select().from(flashcardCards)
    .where(and(eq(flashcardCards.deckId, deckId), lte(flashcardCards.nextReviewAt, sql`now()`)))
    .orderBy(asc(flashcardCards.nextReviewAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}

export async function reviewFlashcard(input: { userId: number; cardId: number; quality: number }) {
  const db = await requireDb();
  const card = (await db.select().from(flashcardCards)
    .where(eq(flashcardCards.id, input.cardId)).limit(1))[0];
  if (!card) throw new Error("هذه البطاقة غير موجودة.");
  // Ownership is on the deck, so it is checked there rather than assumed here.
  await assertDeckOwner(input.userId, card.deckId);

  const state: Sm2State = {
    interval: card.interval,
    easeFactor: card.easeFactor,
    repetitions: card.repetitions,
  };
  const next = reviewCard(state, input.quality);

  await db.update(flashcardCards).set({
    interval: next.interval,
    easeFactor: next.easeFactor,
    repetitions: next.repetitions,
    nextReviewAt: next.nextReviewAt,
  }).where(eq(flashcardCards.id, input.cardId));

  const remaining = await getDueCards(input.userId, card.deckId, 1);
  return {
    interval: next.interval,
    easeFactor: next.easeFactor,
    repetitions: next.repetitions,
    nextReviewAt: next.nextReviewAt,
    remainingDue: remaining.length,
    nextCard: remaining[0] ?? null,
  };
}

export async function deleteDeck(userId: number, deckId: number) {
  await assertDeckOwner(userId, deckId);
  const db = await requireDb();
  await db.delete(flashcardDecks).where(eq(flashcardDecks.id, deckId));
  return { id: deckId };
}

export async function setDeckSharing(userId: number, deckId: number, enabled: boolean) {
  const deck = await assertDeckOwner(userId, deckId);
  const db = await requireDb();
  if (!enabled) {
    await db.update(flashcardDecks).set({ shareToken: null }).where(eq(flashcardDecks.id, deckId));
    return { shareToken: null };
  }
  const shareToken = deck.shareToken || randomBytes(24).toString("base64url");
  if (!deck.shareToken) {
    await db.update(flashcardDecks).set({ shareToken }).where(eq(flashcardDecks.id, deckId));
  }
  return { shareToken };
}

/** Public preview for a shared deck — never exposes owner id, email, or SM-2 progress. */
export async function getSharedDeck(shareToken: string) {
  const db = await requireDb();
  const row = (await db.select({
    id: flashcardDecks.id,
    title: flashcardDecks.title,
    subject: flashcardDecks.subject,
    authorName: users.name,
  })
    .from(flashcardDecks)
    .leftJoin(users, eq(users.id, flashcardDecks.userId))
    .where(eq(flashcardDecks.shareToken, shareToken))
    .limit(1))[0];
  if (!row) return null;

  const cards = await db.select({
    front: flashcardCards.front,
    back: flashcardCards.back,
  })
    .from(flashcardCards)
    .where(eq(flashcardCards.deckId, row.id))
    .orderBy(asc(flashcardCards.createdAt))
    .limit(200);

  return {
    title: row.title,
    subject: row.subject,
    authorName: row.authorName?.trim().split(/\s+/)[0] || "طالب أجزخانة",
    cardCount: cards.length,
    cards,
  };
}

export async function importSharedDeck(userId: number, shareToken: string) {
  const db = await requireDb();
  const source = await getSharedDeck(shareToken);
  if (!source) throw new Error("رابط المشاركة غير متاح أو تم إلغاؤه.");

  return db.transaction(async (tx) => {
    const inserted = await tx.insert(flashcardDecks).values({
      userId,
      title: source.title,
      subject: source.subject,
      cardCount: source.cards.length,
    }).returning({ id: flashcardDecks.id });
    const deckId = inserted[0]?.id;
    if (!deckId) throw new Error("تعذّر استيراد المجموعة الآن.");
    if (source.cards.length) {
      await tx.insert(flashcardCards).values(
        source.cards.map((card) => ({
          deckId,
          front: card.front,
          back: card.back,
        }))
      );
    }
    return { deckId, cardCount: source.cards.length };
  });
}
