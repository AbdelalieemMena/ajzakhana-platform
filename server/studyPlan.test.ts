// Feature 2: study plan distribution.
//
// "The hours add up" is exactly the kind of claim that is wrong by a rounding
// error nobody checks, so it is checked here.
import { describe, expect, it } from "vitest";

import {
  countdownTone,
  daysUntil,
  DEFAULT_REST_WEEKDAY,
  describeCountdown,
  generateStudyPlan,
  planTotals,
  weekdayOf,
} from "../shared/studyPlan";

const TODAY = "2026-09-25"; // a Friday

describe("countdown", () => {
  it("counts whole days to the exam", () => {
    expect(daysUntil("2026-10-05", TODAY)).toBe(10);
    expect(daysUntil(TODAY, TODAY)).toBe(0);
    expect(daysUntil("2026-09-20", TODAY)).toBe(-5);
  });

  it("reads naturally at each distance", () => {
    expect(describeCountdown(0)).toContain("النهارده");
    expect(describeCountdown(1)).toContain("بكرة");
    expect(describeCountdown(2)).toContain("يومين");
    expect(describeCountdown(6)).toContain("أيام");
    expect(describeCountdown(20)).toContain("يومًا");
    expect(describeCountdown(-1)).toBe("عدّى");
  });

  it("escalates tone as the date closes in", () => {
    expect(countdownTone(2)).toBe("danger");
    expect(countdownTone(7)).toBe("warning");
    expect(countdownTone(30)).toBe("neutral");
  });
});

describe("plan generation", () => {
  it("distributes the full budget, to the quarter hour", () => {
    const plan = generateStudyPlan({ examDate: "2026-10-10", todayKey: TODAY, hoursPerDay: 2 });
    const total = plan.reduce((sum, d) => sum + d.hoursPlanned, 0);
    // The budget is 2h per studyable day; rounding must not lose or invent time.
    expect(Math.round(total * 4) / 4).toBe(2 * plan.length);
  });

  it("honours an explicit total instead of the daily rate", () => {
    const plan = generateStudyPlan({ examDate: "2026-10-10", todayKey: TODAY, hoursPerDay: 2, totalHours: 30 });
    const total = plan.reduce((sum, d) => sum + d.hoursPlanned, 0);
    expect(Math.round(total * 4) / 4).toBe(30);
  });

  it("skips the rest day", () => {
    const plan = generateStudyPlan({ examDate: "2026-10-20", todayKey: TODAY });
    expect(plan.every((day) => weekdayOf(day.date) !== DEFAULT_REST_WEEKDAY)).toBe(true);
  });

  it("weights later days more heavily, because revision intensifies", () => {
    const plan = generateStudyPlan({ examDate: "2026-10-20", todayKey: TODAY, hoursPerDay: 3 });
    expect(plan.length).toBeGreaterThan(3);
    expect(plan[plan.length - 1].hoursPlanned).toBeGreaterThan(plan[0].hoursPlanned);
  });

  it("returns nothing for an exam today or already past", () => {
    expect(generateStudyPlan({ examDate: TODAY, todayKey: TODAY })).toEqual([]);
    expect(generateStudyPlan({ examDate: "2026-09-01", todayKey: TODAY })).toEqual([]);
  });

  it("still schedules when every remaining day is a rest day", () => {
    // Tomorrow is the exam and today is the rest day. Refusing to schedule
    // anything would be worse than asking for an hour on a Friday.
    const plan = generateStudyPlan({ examDate: "2026-09-26", todayKey: TODAY });
    expect(plan.length).toBe(1);
    expect(plan[0].hoursPlanned).toBeGreaterThan(0);
  });

  it("never plans a zero-hour day", () => {
    const plan = generateStudyPlan({ examDate: "2026-12-25", todayKey: TODAY, totalHours: 5 });
    expect(plan.every((day) => day.hoursPlanned > 0)).toBe(true);
  });
});

describe("plan totals", () => {
  it("reports done hours and percent", () => {
    const totals = planTotals([
      { hoursPlanned: 2, completed: true },
      { hoursPlanned: 2, completed: false },
      { hoursPlanned: 4, completed: true },
    ]);
    expect(totals.totalHours).toBe(8);
    expect(totals.doneHours).toBe(6);
    expect(totals.percent).toBe(75);
  });

  it("does not divide by zero on an empty plan", () => {
    expect(planTotals([])).toEqual({ totalHours: 0, doneHours: 0, percent: 0 });
  });
});
