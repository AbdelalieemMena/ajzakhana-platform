// Feature 4: GPA on the Egyptian 4.0 letter scale.
//
// Pure and tested, because a GPA that is wrong by a tenth is still a number
// that looks right — and this one is the number a student quotes to their
// family.

export const GRADE_POINTS: Record<string, number> = {
  "A+": 4.0,
  A: 3.7,
  "B+": 3.3,
  B: 3.0,
  "C+": 2.7,
  C: 2.3,
  D: 1.0,
  F: 0.0,
};

export const GRADE_ORDER = ["A+", "A", "B+", "B", "C+", "C", "D", "F"] as const;
export type Grade = (typeof GRADE_ORDER)[number];

export function isGrade(value: unknown): value is Grade {
  return typeof value === "string" && (GRADE_ORDER as readonly string[]).includes(value);
}

/** Unknown or ungraded returns null, never 0 — an F and a blank are not the same. */
export function gradeToPoints(grade: string | null | undefined): number | null {
  if (!grade) return null;
  const key = grade.trim().toUpperCase();
  return key in GRADE_POINTS ? GRADE_POINTS[key] : null;
}

export type GpaCourse = { creditHours: number; grade?: string | null; gradePoints?: number | null };

/**
 * Credit-weighted average.
 *
 * Ungraded courses are excluded from both sides rather than counted as zero:
 * a semester half-entered would otherwise show a GPA that looks like failure.
 * Returns null when nothing is graded yet, so the UI can say so instead of
 * printing 0.00.
 */
export function calculateGpa(courses: readonly GpaCourse[]): number | null {
  let points = 0;
  let credits = 0;
  for (const course of courses) {
    const value = course.gradePoints ?? gradeToPoints(course.grade);
    if (value === null || !(course.creditHours > 0)) continue;
    points += value * course.creditHours;
    credits += course.creditHours;
  }
  if (credits === 0) return null;
  return Math.round((points / credits) * 100) / 100;
}

/**
 * Cumulative GPA across semesters.
 *
 * Recomputed from the courses, not averaged from the per-semester figures:
 * averaging averages ignores that a 21-credit semester should outweigh a
 * 9-credit one, and would quietly produce a different number.
 */
export function calculateCumulativeGpa(
  semesters: ReadonlyArray<{ courses: readonly GpaCourse[] }>
): number | null {
  return calculateGpa(semesters.flatMap((semester) => semester.courses));
}

export function totalCredits(courses: readonly GpaCourse[]): number {
  return courses.reduce((sum, course) => sum + (course.creditHours > 0 ? course.creditHours : 0), 0);
}

/** Earned credits count only graded, passing work. */
export function earnedCredits(courses: readonly GpaCourse[]): number {
  return courses.reduce((sum, course) => {
    const value = course.gradePoints ?? gradeToPoints(course.grade);
    return value !== null && value > 0 ? sum + course.creditHours : sum;
  }, 0);
}

export type GpaBand = "strong" | "fair" | "weak" | "none";

export function gpaBand(gpa: number | null): GpaBand {
  if (gpa === null) return "none";
  if (gpa >= 3.5) return "strong";
  if (gpa >= 2.5) return "fair";
  return "weak";
}

export const GPA_BAND_LABELS: Record<GpaBand, string> = {
  strong: "ممتاز",
  fair: "جيد",
  weak: "يحتاج مجهود",
  none: "لا تقديرات بعد",
};

export function formatGpa(gpa: number | null): string {
  return gpa === null ? "—" : gpa.toFixed(2);
}
