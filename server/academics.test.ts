// Features 4 and 5: GPA arithmetic and timetable helpers.
//
// The GPA is the number a student quotes to their family. Wrong by a tenth, it
// still looks like a GPA.
import { describe, expect, it } from "vitest";

import {
  calculateCumulativeGpa,
  calculateGpa,
  earnedCredits,
  formatGpa,
  gpaBand,
  gradeToPoints,
  isGrade,
  totalCredits,
} from "../shared/gpa";
import {
  cairoWeekday,
  formatSlotTime,
  isInvalidRange,
  isTimeOfDay,
  minutesOf,
  sortSlots,
  WEEK_ORDER,
  WEEKDAY_LABELS,
} from "../shared/schedule";

describe("grade points", () => {
  it("maps the Egyptian letter scale", () => {
    expect(gradeToPoints("A+")).toBe(4.0);
    expect(gradeToPoints("A")).toBe(3.7);
    expect(gradeToPoints("C")).toBe(2.3);
    expect(gradeToPoints("F")).toBe(0);
  });

  it("is case and whitespace tolerant", () => {
    expect(gradeToPoints(" b+ ")).toBe(3.3);
  });

  it("returns null for ungraded, not zero", () => {
    // An F and a blank are not the same thing; conflating them turns a
    // half-entered semester into a failing one.
    expect(gradeToPoints(null)).toBeNull();
    expect(gradeToPoints("")).toBeNull();
    expect(gradeToPoints("Z")).toBeNull();
    expect(gradeToPoints("F")).toBe(0);
  });

  it("accepts only real grades", () => {
    expect(isGrade("A+")).toBe(true);
    expect(isGrade("E")).toBe(false);
    expect(isGrade(4)).toBe(false);
  });
});

describe("semester GPA", () => {
  it("weights by credit hours, not by course count", () => {
    // A 4.0 in a 1-hour course must not outweigh a 2.0 in a 5-hour one.
    const gpa = calculateGpa([
      { creditHours: 1, grade: "A+" },
      { creditHours: 5, grade: "C" },
    ]);
    expect(gpa).toBeCloseTo((4.0 * 1 + 2.3 * 5) / 6, 2);
  });

  it("excludes ungraded courses from both sides", () => {
    const withBlank = calculateGpa([
      { creditHours: 3, grade: "A" },
      { creditHours: 3, grade: null },
    ]);
    expect(withBlank).toBe(3.7);
  });

  it("returns null when nothing is graded, so the UI need not print 0.00", () => {
    expect(calculateGpa([])).toBeNull();
    expect(calculateGpa([{ creditHours: 3, grade: null }])).toBeNull();
    expect(formatGpa(null)).toBe("—");
  });

  it("counts an F, which is graded", () => {
    expect(calculateGpa([{ creditHours: 3, grade: "F" }])).toBe(0);
  });

  it("ignores a course with no credit hours", () => {
    expect(calculateGpa([{ creditHours: 0, grade: "A+" }, { creditHours: 3, grade: "B" }])).toBe(3);
  });
});

describe("cumulative GPA", () => {
  it("recomputes from courses rather than averaging the averages", () => {
    // Averaging averages ignores that a 21-credit semester outweighs a
    // 9-credit one, and quietly produces a different number.
    const semesters = [
      { courses: [{ creditHours: 21, grade: "A+" }] },
      { courses: [{ creditHours: 3, grade: "F" }] },
    ];
    const cumulative = calculateCumulativeGpa(semesters);
    const naiveAverage = (4.0 + 0) / 2;
    expect(cumulative).toBeCloseTo((4.0 * 21) / 24, 2);
    expect(cumulative).not.toBeCloseTo(naiveAverage, 2);
  });

  it("is null across empty semesters", () => {
    expect(calculateCumulativeGpa([{ courses: [] }, { courses: [] }])).toBeNull();
  });
});

describe("credits", () => {
  it("separates attempted from earned", () => {
    const courses = [
      { creditHours: 3, grade: "A" },
      { creditHours: 3, grade: "F" },
      { creditHours: 3, grade: null },
    ];
    expect(totalCredits(courses)).toBe(9);
    // An F is attempted but not earned; an ungraded course is neither.
    expect(earnedCredits(courses)).toBe(3);
  });
});

describe("gpa bands", () => {
  it("bands at 3.5 and 2.5, inclusive", () => {
    expect(gpaBand(3.5)).toBe("strong");
    expect(gpaBand(3.49)).toBe("fair");
    expect(gpaBand(2.5)).toBe("fair");
    expect(gpaBand(2.49)).toBe("weak");
    expect(gpaBand(null)).toBe("none");
  });
});

describe("timetable", () => {
  it("validates wall-clock times", () => {
    expect(isTimeOfDay("09:00")).toBe(true);
    expect(isTimeOfDay("23:59")).toBe(true);
    expect(isTimeOfDay("24:00")).toBe(false);
    expect(isTimeOfDay("9:00")).toBe(false);
    expect(isTimeOfDay("09:60")).toBe(false);
  });

  it("refuses an end at or before its start", () => {
    expect(isInvalidRange("09:00", "10:30")).toBe(false);
    expect(isInvalidRange("10:30", "09:00")).toBe(true);
    expect(isInvalidRange("09:00", "09:00")).toBe(true);
  });

  it("sorts by time of day, not by string", () => {
    const sorted = sortSlots([
      { startTime: "13:00" }, { startTime: "09:00" }, { startTime: "10:30" },
    ]);
    expect(sorted.map((s) => s.startTime)).toEqual(["09:00", "10:30", "13:00"]);
    expect(minutesOf("13:00")).toBe(780);
  });

  it("drops the leading zero for the chip", () => {
    expect(formatSlotTime("09:00")).toBe("9:00");
    expect(formatSlotTime("13:30")).toBe("13:30");
  });

  it("starts the week on Saturday, as the Egyptian academic week does", () => {
    expect(WEEK_ORDER[0]).toBe(6);
    expect(WEEKDAY_LABELS[6]).toBe("السبت");
    expect(WEEKDAY_LABELS[5]).toBe("الجمعة");
  });

  it("reads the weekday in Cairo, not on the server", () => {
    // 22:30 UTC on Saturday is already Sunday in Cairo; a student opening the
    // app then would otherwise be shown yesterday's lectures.
    expect(cairoWeekday(new Date("2026-09-26T22:30:00Z"))).toBe(0);
    expect(cairoWeekday(new Date("2026-09-26T12:00:00Z"))).toBe(6);
  });

  it("covers all seven days exactly once", () => {
    expect([...WEEK_ORDER].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});
