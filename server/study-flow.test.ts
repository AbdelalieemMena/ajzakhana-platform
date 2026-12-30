import { describe, expect, it } from "vitest";
import {
  addDaysToDateKey,
  computeNextReviewDateKey,
  countChecklistDone,
  diffDateKeys,
  formatStudyPlanText,
  generateExamStudyPlan,
  isLectureDueForReview,
} from "../shared/studyFlow";

describe("studyFlow pure logic", () => {
  it("computes spaced-review dates cleanly per mastery tier", () => {
    expect(addDaysToDateKey("2026-12-30", 1)).toBe("2026-12-31");
    expect(addDaysToDateKey("2026-12-30", 3)).toBe("2027-01-02");
    expect(computeNextReviewDateKey("2026-12-30", "needs_review")).toBe("2026-12-31");
    expect(computeNextReviewDateKey("2026-12-30", "partial")).toBe("2027-01-02");
    expect(computeNextReviewDateKey("2026-12-30", "mastered")).toBe("2027-01-06");
  });

  it("checks due review dates and micro-checklist progress", () => {
    expect(isLectureDueForReview("2026-12-30", "2026-12-30")).toBe(true);
    expect(isLectureDueForReview("2026-12-28", "2026-12-30")).toBe(true);
    expect(isLectureDueForReview("2027-01-02", "2026-12-30")).toBe(false);
    expect(isLectureDueForReview(null, "2026-12-30")).toBe(false);
    expect(countChecklistDone([true, false, true, true])).toBe(3);
    expect(countChecklistDone(undefined)).toBe(0);
  });

  it("distributes lectures across days and reserves exam eve for revision", () => {
    expect(diffDateKeys("2026-12-30", "2027-01-03")).toBe(4);
    const plan = generateExamStudyPlan({
      subject: "علم الأدوية",
      examDateKey: "2027-01-03",
      todayDateKey: "2026-12-30",
      lectures: ["م1", "م2", "م3", "م4", "م5"],
    });

    expect(plan.daysLeft).toBe(4);
    expect(plan.days).toHaveLength(4);
    expect(plan.days[0]?.items).toEqual(["م1", "م2"]);
    expect(plan.days[1]?.items).toEqual(["م3", "م4"]);
    expect(plan.days[2]?.items).toEqual(["م5"]);
    expect(plan.days[3]?.isRevisionDay).toBe(true);
    expect(formatStudyPlanText(plan)).toContain("علم الأدوية");
  });

  it("handles exam today gracefully", () => {
    const plan = generateExamStudyPlan({
      subject: "فقه",
      examDateKey: "2026-12-30",
      todayDateKey: "2026-12-30",
      lectures: ["م1", "م2"],
    });
    expect(plan.days).toHaveLength(1);
    expect(plan.days[0]?.isRevisionDay).toBe(true);
  });
});
