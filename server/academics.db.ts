// Features 4 and 5: GPA tracking and the weekly university timetable.
//
// Owner-scoped throughout, like the rest of the sprint: a semester id and a
// slot id are both small integers.
import { and, asc, eq, inArray } from "drizzle-orm";

import { getDb } from "./db.js";
import { gpaCourses, gpaSemesters, universitySchedule } from "../drizzle/schema.js";
import { calculateCumulativeGpa, calculateGpa, earnedCredits, gradeToPoints, totalCredits } from "../shared/gpa.js";
import { cairoWeekday, sortSlots } from "../shared/schedule.js";

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة");
  return db;
}

// ---------------------------------------------------------------------------
// Feature 4 — GPA
// ---------------------------------------------------------------------------

async function assertSemesterOwner(userId: number, semesterId: number) {
  const db = await requireDb();
  const row = (await db.select().from(gpaSemesters)
    .where(and(eq(gpaSemesters.id, semesterId), eq(gpaSemesters.userId, userId))).limit(1))[0];
  if (!row) throw new Error("هذا الفصل غير متاح لحسابك.");
  return row;
}

export async function addSemester(input: { userId: number; name: string; year: number }) {
  const db = await requireDb();
  const inserted = await db.insert(gpaSemesters).values({
    userId: input.userId,
    name: input.name.trim(),
    year: input.year,
  }).returning({ id: gpaSemesters.id });
  return { id: inserted[0]?.id ?? null };
}

export async function addCourse(input: {
  userId: number;
  semesterId: number;
  name: string;
  creditHours: number;
  grade?: string | null;
}) {
  await assertSemesterOwner(input.userId, input.semesterId);
  const db = await requireDb();
  const inserted = await db.insert(gpaCourses).values({
    semesterId: input.semesterId,
    name: input.name.trim(),
    creditHours: input.creditHours,
    grade: input.grade ?? null,
    // Stored alongside the letter so a later change to the scale does not
    // silently rewrite history.
    gradePoints: gradeToPoints(input.grade),
  }).returning({ id: gpaCourses.id });
  return { id: inserted[0]?.id ?? null };
}

export async function updateCourse(input: { userId: number; courseId: number; grade: string | null }) {
  const db = await requireDb();
  const course = (await db.select().from(gpaCourses).where(eq(gpaCourses.id, input.courseId)).limit(1))[0];
  if (!course) throw new Error("هذا المقرر غير موجود.");
  await assertSemesterOwner(input.userId, course.semesterId);
  await db.update(gpaCourses)
    .set({ grade: input.grade, gradePoints: gradeToPoints(input.grade) })
    .where(eq(gpaCourses.id, input.courseId));
  return { id: input.courseId, grade: input.grade };
}

export async function deleteCourse(userId: number, courseId: number) {
  const db = await requireDb();
  const course = (await db.select().from(gpaCourses).where(eq(gpaCourses.id, courseId)).limit(1))[0];
  if (!course) throw new Error("هذا المقرر غير موجود.");
  await assertSemesterOwner(userId, course.semesterId);
  await db.delete(gpaCourses).where(eq(gpaCourses.id, courseId));
  return { id: courseId };
}

export async function deleteSemester(userId: number, semesterId: number) {
  await assertSemesterOwner(userId, semesterId);
  const db = await requireDb();
  await db.delete(gpaSemesters).where(eq(gpaSemesters.id, semesterId));
  return { id: semesterId };
}

/** Semesters with their courses, each GPA recomputed rather than read back. */
export async function getSemesters(userId: number) {
  const db = await requireDb();
  const semesters = await db.select().from(gpaSemesters)
    .where(eq(gpaSemesters.userId, userId))
    .orderBy(asc(gpaSemesters.year), asc(gpaSemesters.id));
  if (!semesters.length) return { semesters: [], cumulativeGpa: null, totalCredits: 0, earnedCredits: 0 };

  const courses = await db.select().from(gpaCourses)
    .where(inArray(gpaCourses.semesterId, semesters.map((s) => s.id)))
    .orderBy(asc(gpaCourses.createdAt));

  const withCourses = semesters.map((semester) => {
    const own = courses.filter((course) => course.semesterId === semester.id);
    return { ...semester, courses: own, gpa: calculateGpa(own), credits: totalCredits(own) };
  });

  return {
    semesters: withCourses,
    cumulativeGpa: calculateCumulativeGpa(withCourses),
    totalCredits: totalCredits(courses),
    earnedCredits: earnedCredits(courses),
  };
}

// ---------------------------------------------------------------------------
// Feature 5 — weekly schedule
// ---------------------------------------------------------------------------

export async function addSlot(input: {
  userId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  subject: string;
  location?: string | null;
  type?: string;
}) {
  const db = await requireDb();
  const inserted = await db.insert(universitySchedule).values({
    userId: input.userId,
    dayOfWeek: input.dayOfWeek,
    startTime: input.startTime,
    endTime: input.endTime,
    subject: input.subject.trim(),
    location: input.location?.trim() || null,
    type: input.type ?? "lecture",
  }).returning({ id: universitySchedule.id });
  return { id: inserted[0]?.id ?? null };
}

export async function deleteSlot(userId: number, slotId: number) {
  const db = await requireDb();
  const deleted = await db.delete(universitySchedule)
    .where(and(eq(universitySchedule.id, slotId), eq(universitySchedule.userId, userId)))
    .returning({ id: universitySchedule.id });
  if (!deleted.length) throw new Error("هذه المحاضرة غير متاحة لحسابك.");
  return { id: slotId };
}

/** All seven days, each with its slots in time order. Empty days included. */
export async function getWeek(userId: number) {
  const db = await requireDb();
  const slots = await db.select().from(universitySchedule)
    .where(eq(universitySchedule.userId, userId));
  return Array.from({ length: 7 }, (_, dayOfWeek) => ({
    dayOfWeek,
    slots: sortSlots(slots.filter((slot) => slot.dayOfWeek === dayOfWeek)),
  }));
}

/** Today's classes, by the Cairo weekday rather than the server's. */
export async function getTodayClasses(userId: number) {
  const db = await requireDb();
  const today = cairoWeekday();
  const slots = await db.select().from(universitySchedule)
    .where(and(eq(universitySchedule.userId, userId), eq(universitySchedule.dayOfWeek, today)));
  return sortSlots(slots);
}
