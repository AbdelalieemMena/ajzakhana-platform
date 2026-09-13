import { describe, expect, it } from "vitest";
import { buildWeekDays, flattenStudyItems, sameCalendarDay } from "../client/src/lib/weeklyCalendar";

describe("weekly calendar helpers", () => {
  it("builds Monday-first weekly columns", () => {
    const days = buildWeekDays(new Date("2026-08-20T12:00:00"));
    expect(days).toHaveLength(7);
    expect(days[0].getDay()).toBe(1);
  });

  it("flattens scheduled lectures and exams with their subject identity", () => {
    const events = flattenStudyItems([{ title: "علم الأدوية", color: "#371931", items: [{ id: 3, title: "اختبار الوحدة", itemType: "exam" as const, scheduledFor: new Date("2026-08-22T12:00:00") }] }]);
    expect(events[0]).toMatchObject({ subjectTitle: "علم الأدوية", title: "اختبار الوحدة", itemType: "exam" });
    expect(sameCalendarDay(events[0].scheduledFor!, new Date("2026-08-22T08:00:00"))).toBe(true);
  });
});
