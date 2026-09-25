// Feature 2: exams and their generated study plans.
//
// Scoped by owner on every path, like flashcards — an exam id is a guessable
// integer and a plan is personal.
import { and, asc, eq, inArray, sql } from "drizzle-orm";

import { getDb } from "./db.js";
import { examEntries, studyPlanDays } from "../drizzle/schema.js";
import { cairoDateKey } from "../shared/roomCohort.js";
import { daysUntil, generateStudyPlan, planTotals } from "../shared/studyPlan.js";

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  return db;
}

async function assertExamOwner(userId: number, examId: number) {
  const db = await requireDb();
  const exam = (await db.select().from(examEntries)
    .where(and(eq(examEntries.id, examId), eq(examEntries.userId, userId))).limit(1))[0];
  if (!exam) throw new Error("هذا الامتحان غير متاح لحسابك.");
  return exam;
}

/**
 * Write the generated plan for an exam.
 *
 * Upserts on (examId, date) and leaves `completed` alone, so regenerating a
 * plan after changing the daily hours does not wipe the days already ticked.
 */
async function writePlan(examId: number, exam: { examDate: string; hoursPerDay: number; totalHours: number | null }) {
  const db = await requireDb();
  const plan = generateStudyPlan({
    examDate: exam.examDate,
    todayKey: cairoDateKey(),
    hoursPerDay: exam.hoursPerDay,
    totalHours: exam.totalHours,
  });
  if (!plan.length) return [];
  await db.insert(studyPlanDays)
    .values(plan.map((day) => ({ examId, date: day.date, hoursPlanned: day.hoursPlanned })))
    .onConflictDoUpdate({
      target: [studyPlanDays.examId, studyPlanDays.date],
      // Only the hours are refreshed. `completed` is deliberately untouched, so
      // regenerating a plan after changing the daily hours does not wipe the
      // days a student already ticked off.
      set: { hoursPlanned: sql`excluded."hoursPlanned"` },
    });
  return plan;
}

export async function addExam(input: {
  userId: number;
  subject: string;
  examDate: string;
  hoursPerDay?: number;
  totalHours?: number | null;
}) {
  const db = await requireDb();
  const inserted = await db.insert(examEntries).values({
    userId: input.userId,
    subject: input.subject.trim(),
    examDate: input.examDate,
    hoursPerDay: input.hoursPerDay ?? 2,
    totalHours: input.totalHours ?? null,
  }).returning({ id: examEntries.id });
  const id = inserted[0]?.id;
  if (!id) throw new Error("تعذّر إنشاء الامتحان");
  await writePlan(id, {
    examDate: input.examDate,
    hoursPerDay: input.hoursPerDay ?? 2,
    totalHours: input.totalHours ?? null,
  });
  return { id };
}

export async function listExams(userId: number) {
  const db = await requireDb();
  const today = cairoDateKey();
  const exams = await db.select().from(examEntries)
    .where(eq(examEntries.userId, userId))
    .orderBy(asc(examEntries.examDate));
  if (!exams.length) return [];

  // Scoped to this student's exams. One query per exam would be N round trips,
  // and no WHERE at all would read every user's plan in the table.
  const examIds = exams.map((exam) => exam.id);
  const all = await db.select().from(studyPlanDays).where(inArray(studyPlanDays.examId, examIds));
  const byExam = new Map<number, typeof all>();
  for (const exam of exams) byExam.set(exam.id, []);
  for (const day of all) byExam.get(day.examId)?.push(day);

  return exams.map((exam) => {
    const plan = byExam.get(exam.id) ?? [];
    return {
      ...exam,
      daysRemaining: daysUntil(exam.examDate, today),
      ...planTotals(plan),
    };
  });
}

export async function getPlan(userId: number, examId: number) {
  await assertExamOwner(userId, examId);
  const db = await requireDb();
  return db.select().from(studyPlanDays)
    .where(eq(studyPlanDays.examId, examId))
    .orderBy(asc(studyPlanDays.date));
}

export async function markDayDone(userId: number, planDayId: number, completed = true) {
  const db = await requireDb();
  const day = (await db.select().from(studyPlanDays)
    .where(eq(studyPlanDays.id, planDayId)).limit(1))[0];
  if (!day) throw new Error("هذا اليوم غير موجود في الخطة.");
  await assertExamOwner(userId, day.examId);
  await db.update(studyPlanDays).set({ completed })
    .where(eq(studyPlanDays.id, planDayId));
  return { id: planDayId, completed };
}

export async function deleteExam(userId: number, examId: number) {
  await assertExamOwner(userId, examId);
  const db = await requireDb();
  await db.delete(examEntries).where(eq(examEntries.id, examId));
  return { id: examId };
}

/** Today's planned study across every upcoming exam, for the Today surface. */
export async function getTodayPlan(userId: number) {
  const db = await requireDb();
  const today = cairoDateKey();
  const exams = await db.select().from(examEntries).where(eq(examEntries.userId, userId));
  if (!exams.length) return [];
  const days = await db.select().from(studyPlanDays).where(and(
    eq(studyPlanDays.date, today),
    inArray(studyPlanDays.examId, exams.map((exam) => exam.id))
  ));
  return days
    .map((day) => ({
      ...day,
      subject: exams.find((exam) => exam.id === day.examId)?.subject ?? "",
    }));
}
