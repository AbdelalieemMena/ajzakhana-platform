// Integration / API coverage for the sprint features, through the real tRPC
// caller against a real Postgres.
//
// The unit tests prove SM-2 and the plan distribution are correct in the
// abstract. What they cannot prove is the part that actually breaks: that the
// numbers survive a round trip through drizzle, that a deck belongs to who it
// says it does, and that one student cannot reach another's cards by passing
// an id. A deck id is a small integer — guessing one is not an attack, it is
// arithmetic.
import "dotenv/config";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

import { hasPostgresDatabase } from "./test-db";
import { appRouter } from "./routers";
import { createContext } from "./_core/context";
import { createSessionToken } from "./_core/session";
import { COOKIE_NAME } from "@shared/const";
import { getDb, getUserByOpenId, upsertUser } from "./db";
import { users } from "../drizzle/schema";
import { cairoDateKey } from "../shared/roomCohort";
import { addDays } from "../shared/studyPlan";

const OPEN_IDS = ["e2e-sprint-a", "e2e-sprint-b"] as const;
const hasDatabase = hasPostgresDatabase();

async function callerFor(openId: string) {
  await upsertUser({ openId, name: openId, email: `${openId}@example.test`, loginMethod: "e2e", role: "user" });
  const token = await createSessionToken(openId, { name: openId });
  const ctx = await createContext({
    req: { headers: { cookie: `${COOKIE_NAME}=${token}` } } as any,
    res: {} as any,
    info: {},
  } as any);
  return appRouter.createCaller(ctx);
}

async function cleanup(openId: string) {
  const db = await getDb();
  if (!db) return;
  const user = await getUserByOpenId(openId);
  if (!user) return;
  // Decks, cards, exams and plan days all cascade from the user row.
  await db.delete(users).where(eq(users.id, user.id));
}

afterEach(async () => {
  for (const openId of OPEN_IDS) await cleanup(openId);
});

/**
 * A date N days from today, counted the way the server counts.
 *
 * Built from the Cairo date key, not from toISOString: the server computes
 * daysRemaining against cairoDateKey(), so a helper using the UTC date is off
 * by one for the three hours after 21:00 UTC, when Cairo is already tomorrow.
 * That is a real property of this app's date handling, and a test that only
 * passed before 9pm would be worse than no test.
 */
function futureDate(days: number) {
  return addDays(cairoDateKey(), days);
}

/** Today, in the same terms. */
function todayKey() {
  return cairoDateKey();
}

describe.skipIf(!hasDatabase)("flashcards, end to end", () => {
  it("creates a deck, adds a card, and counts it as due immediately", async () => {
    const student = await callerFor(OPEN_IDS[0]);

    const deck = await student.product.flashcards.createDeck({ title: "مصطلحات الأدوية", subject: "صيدلة" });
    expect(deck.id).toBeTruthy();

    const card = await student.product.flashcards.createCard({
      deckId: deck.id!,
      front: "ما هو نصف العمر؟",
      back: "الزمن اللازم لانخفاض التركيز للنصف",
    });
    expect(card.id).toBeTruthy();

    // nextReviewAt defaults to now(), so a new card is due the moment it exists.
    const due = await student.product.flashcards.getDueCards({ deckId: deck.id! });
    expect(due).toHaveLength(1);
    expect(due[0].front).toBe("ما هو نصف العمر؟");

    const decks = await student.product.flashcards.listDecks();
    expect(decks).toHaveLength(1);
    // cardCount is denormalised; dueCount is counted per read.
    expect(decks[0].cardCount).toBe(1);
    expect(decks[0].dueCount).toBe(1);
  });

  it("applies SM-2 through the round trip and stops showing the card as due", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const deck = await student.product.flashcards.createDeck({ title: "مجموعة" });
    const card = await student.product.flashcards.createCard({ deckId: deck.id!, front: "س", back: "ج" });

    const result = await student.product.flashcards.reviewCard({ cardId: card.id!, quality: 5 });
    expect(result.repetitions).toBe(1);
    expect(result.interval).toBe(1);
    // The real assertion: the float survived Postgres and came back a number.
    expect(typeof result.easeFactor).toBe("number");
    expect(result.easeFactor).toBeGreaterThan(2.5);

    // Scheduled for tomorrow, so it must drop out of today's due list.
    expect(result.remainingDue).toBe(0);
    expect(await student.product.flashcards.getDueCards({ deckId: deck.id! })).toHaveLength(0);
    expect((await student.product.flashcards.listDecks())[0].dueCount).toBe(0);
  });

  it("keeps a lapse due again rather than pushing it away", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const deck = await student.product.flashcards.createDeck({ title: "مجموعة" });
    const card = await student.product.flashcards.createCard({ deckId: deck.id!, front: "س", back: "ج" });

    const result = await student.product.flashcards.reviewCard({ cardId: card.id!, quality: 1 });
    expect(result.repetitions).toBe(0);
    expect(result.interval).toBe(1);
  });

  it("refuses a deck that belongs to someone else", async () => {
    const a = await callerFor(OPEN_IDS[0]);
    const b = await callerFor(OPEN_IDS[1]);
    const deck = await a.product.flashcards.createDeck({ title: "خاصة بأ" });
    await a.product.flashcards.createCard({ deckId: deck.id!, front: "س", back: "ج" });

    // Every entry point, not just the obvious one.
    await expect(b.product.flashcards.getDueCards({ deckId: deck.id! })).rejects.toThrow();
    await expect(b.product.flashcards.listCards({ deckId: deck.id! })).rejects.toThrow();
    await expect(b.product.flashcards.createCard({ deckId: deck.id!, front: "x", back: "y" })).rejects.toThrow();
    await expect(b.product.flashcards.deleteDeck({ deckId: deck.id! })).rejects.toThrow();

    // And B's own list stays empty rather than picking up A's deck.
    expect(await b.product.flashcards.listDecks()).toHaveLength(0);
  });

  it("refuses to review a card inside someone else's deck", async () => {
    const a = await callerFor(OPEN_IDS[0]);
    const b = await callerFor(OPEN_IDS[1]);
    const deck = await a.product.flashcards.createDeck({ title: "خاصة بأ" });
    const card = await a.product.flashcards.createCard({ deckId: deck.id!, front: "س", back: "ج" });

    // The card id is guessable; ownership lives on the deck, so this is the
    // path that would leak if the check were only on the card row.
    await expect(b.product.flashcards.reviewCard({ cardId: card.id!, quality: 5 })).rejects.toThrow();
  });

  it("rejects a grade outside SM-2's 0-5 range at the input boundary", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const deck = await student.product.flashcards.createDeck({ title: "مجموعة" });
    const card = await student.product.flashcards.createCard({ deckId: deck.id!, front: "س", back: "ج" });
    await expect(student.product.flashcards.reviewCard({ cardId: card.id!, quality: 9 })).rejects.toThrow();
    await expect(student.product.flashcards.reviewCard({ cardId: card.id!, quality: -1 })).rejects.toThrow();
  });
});

describe.skipIf(!hasDatabase)("exams and study plans, end to end", () => {
  it("generates a plan when the exam is created", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const exam = await student.product.exams.addExam({
      subject: "الرياضيات",
      examDate: futureDate(14),
      hoursPerDay: 2,
    });
    expect(exam.id).toBeTruthy();

    const plan = await student.product.exams.getPlan({ examId: exam.id });
    expect(plan.length).toBeGreaterThan(0);
    // Every planned day carries real time; a zero-hour row is noise.
    expect(plan.every((day) => day.hoursPlanned > 0)).toBe(true);
    // Dates come back ordered, which the timeline relies on.
    const dates = plan.map((day) => day.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it("computes days remaining and plan totals on the list", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    await student.product.exams.addExam({ subject: "الفيزياء", examDate: futureDate(10), hoursPerDay: 3 });

    const exams = await student.product.exams.listExams();
    expect(exams).toHaveLength(1);
    expect(exams[0].daysRemaining).toBe(10);
    expect(exams[0].totalHours).toBeGreaterThan(0);
    expect(exams[0].doneHours).toBe(0);
    expect(exams[0].percent).toBe(0);
  });

  it("marks a day done and moves the percentage", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const exam = await student.product.exams.addExam({ subject: "الكيمياء", examDate: futureDate(12) });
    const plan = await student.product.exams.getPlan({ examId: exam.id });

    await student.product.exams.markDayDone({ planDayId: plan[0].id, completed: true });
    const after = await student.product.exams.listExams();
    expect(after[0].doneHours).toBeGreaterThan(0);
    expect(after[0].percent).toBeGreaterThan(0);

    // And it un-ticks.
    await student.product.exams.markDayDone({ planDayId: plan[0].id, completed: false });
    expect((await student.product.exams.listExams())[0].doneHours).toBe(0);
  });

  it("does not hand one student another's exams or plan", async () => {
    const a = await callerFor(OPEN_IDS[0]);
    const b = await callerFor(OPEN_IDS[1]);
    const exam = await a.product.exams.addExam({ subject: "سرية", examDate: futureDate(9) });
    const plan = await a.product.exams.getPlan({ examId: exam.id });

    // listExams read the whole study_plan_days table before this was caught,
    // so B's list is the assertion that matters most here.
    expect(await b.product.exams.listExams()).toHaveLength(0);
    expect(await b.product.exams.todayPlan()).toHaveLength(0);
    await expect(b.product.exams.getPlan({ examId: exam.id })).rejects.toThrow();
    await expect(b.product.exams.markDayDone({ planDayId: plan[0].id, completed: true })).rejects.toThrow();
    await expect(b.product.exams.deleteExam({ examId: exam.id })).rejects.toThrow();
  });

  it("deletes the plan with the exam", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const exam = await student.product.exams.addExam({ subject: "أحياء", examDate: futureDate(8) });
    await student.product.exams.deleteExam({ examId: exam.id });
    expect(await student.product.exams.listExams()).toHaveLength(0);
    await expect(student.product.exams.getPlan({ examId: exam.id })).rejects.toThrow();
  });

  it("accepts an exam with no days left without producing a plan", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const exam = await student.product.exams.addExam({ subject: "النهارده", examDate: todayKey() });
    expect(await student.product.exams.getPlan({ examId: exam.id })).toHaveLength(0);
    expect((await student.product.exams.listExams())[0].daysRemaining).toBe(0);
  });

  it("rejects a malformed exam date at the input boundary", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    await expect(student.product.exams.addExam({ subject: "س", examDate: "25-09-2026" } as never)).rejects.toThrow();
  });
});

describe.skipIf(!hasDatabase)("the sprint procedures require a session", () => {
  it("refuses an anonymous caller", async () => {
    const ctx = await createContext({ req: { headers: {} } as any, res: {} as any, info: {} } as any);
    const anon = appRouter.createCaller(ctx);
    await expect(anon.product.flashcards.listDecks()).rejects.toThrow();
    await expect(anon.product.exams.listExams()).rejects.toThrow();
  });
});

describe.skipIf(!hasDatabase)("GPA, end to end", () => {
  it("weights the cumulative GPA by credits across semesters", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const first = await student.product.gpa.addSemester({ name: "الأول", year: 2026 });
    const second = await student.product.gpa.addSemester({ name: "الثاني", year: 2026 });
    // 12 is the per-course cap, and rightly so — 21 credits is a semester,
    // not a course.
    await student.product.gpa.addCourse({ semesterId: first.id!, name: "تشريح", creditHours: 12, grade: "A+" });
    await student.product.gpa.addCourse({ semesterId: second.id!, name: "إحصاء", creditHours: 3, grade: "F" });

    const data = await student.product.gpa.getSemesters();
    // 4.0*12 / 15 = 3.2, not the 2.0 an average-of-averages would give.
    expect(data.cumulativeGpa).toBeCloseTo(3.2, 2);
    expect(data.cumulativeGpa).not.toBeCloseTo(2.0, 1);
    expect(data.totalCredits).toBe(15);
    expect(data.earnedCredits).toBe(12);
  });

  it("leaves an ungraded course out rather than scoring it zero", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const term = await student.product.gpa.addSemester({ name: "الأول", year: 2026 });
    await student.product.gpa.addCourse({ semesterId: term.id!, name: "أ", creditHours: 3, grade: "A" });
    await student.product.gpa.addCourse({ semesterId: term.id!, name: "ب", creditHours: 3 });
    const data = await student.product.gpa.getSemesters();
    expect(data.semesters[0].gpa).toBe(3.7);
  });

  it("recomputes when a grade is entered later", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    const term = await student.product.gpa.addSemester({ name: "الأول", year: 2026 });
    const course = await student.product.gpa.addCourse({ semesterId: term.id!, name: "أ", creditHours: 3 });
    expect((await student.product.gpa.getSemesters()).cumulativeGpa).toBeNull();
    await student.product.gpa.updateCourse({ courseId: course.id!, grade: "B+" });
    expect((await student.product.gpa.getSemesters()).cumulativeGpa).toBe(3.3);
  });

  it("does not expose another student's semesters or courses", async () => {
    const a = await callerFor(OPEN_IDS[0]);
    const b = await callerFor(OPEN_IDS[1]);
    const term = await a.product.gpa.addSemester({ name: "سري", year: 2026 });
    const course = await a.product.gpa.addCourse({ semesterId: term.id!, name: "أ", creditHours: 3, grade: "A" });

    expect((await b.product.gpa.getSemesters()).semesters).toHaveLength(0);
    await expect(b.product.gpa.addCourse({ semesterId: term.id!, name: "x", creditHours: 3 })).rejects.toThrow();
    await expect(b.product.gpa.updateCourse({ courseId: course.id!, grade: "F" })).rejects.toThrow();
    await expect(b.product.gpa.deleteCourse({ courseId: course.id! })).rejects.toThrow();
    await expect(b.product.gpa.deleteSemester({ semesterId: term.id! })).rejects.toThrow();
  });
});

describe.skipIf(!hasDatabase)("schedule, end to end", () => {
  it("returns all seven days with slots in time order", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    await student.product.schedule.addSlot({ dayOfWeek: 1, startTime: "13:00", endTime: "14:30", subject: "متأخرة", type: "lecture" });
    await student.product.schedule.addSlot({ dayOfWeek: 1, startTime: "09:00", endTime: "10:30", subject: "مبكرة", type: "lab" });

    const week = await student.product.schedule.getWeek();
    expect(week).toHaveLength(7);
    const monday = week.find((day) => day.dayOfWeek === 1)!;
    expect(monday.slots.map((slot) => slot.subject)).toEqual(["مبكرة", "متأخرة"]);
  });

  it("refuses an end time at or before its start", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    await expect(student.product.schedule.addSlot({
      dayOfWeek: 1, startTime: "10:00", endTime: "09:00", subject: "مقلوبة",
    })).rejects.toThrow();
  });

  it("refuses a malformed time", async () => {
    const student = await callerFor(OPEN_IDS[0]);
    await expect(student.product.schedule.addSlot({
      dayOfWeek: 1, startTime: "9:00", endTime: "10:00", subject: "س",
    })).rejects.toThrow();
  });

  it("does not let one student delete another's slot", async () => {
    const a = await callerFor(OPEN_IDS[0]);
    const b = await callerFor(OPEN_IDS[1]);
    const slot = await a.product.schedule.addSlot({ dayOfWeek: 2, startTime: "09:00", endTime: "10:00", subject: "سرية" });
    await expect(b.product.schedule.deleteSlot({ slotId: slot.id! })).rejects.toThrow();
    expect((await b.product.schedule.getWeek()).every((day) => day.slots.length === 0)).toBe(true);
  });
});
