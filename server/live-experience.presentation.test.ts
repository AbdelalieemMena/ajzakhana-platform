import { describe, expect, it } from "vitest";
import { landingPreviewContent } from "../client/src/lib/landingPreviewContent";
import { buildWeekDays, flattenStudyItems } from "../client/src/lib/weeklyCalendar";

describe("live experience presentation", () => {
  it("keeps the live hero preview complete with timer, prayer, task and wird surfaces", () => {
    expect(landingPreviewContent).toMatchObject({
      title: "يومك على مهلك",
      timerLabel: "جلسة تركيز",
      prayerLabel: "الصلاة القادمة",
      taskTitle: "مراجعة محاضرة",
      wirdTitle: "ورد القرآن",
    });
  });

  it("maps a signed-in learner's dated exam into the correct weekly calendar output", () => {
    const event = flattenStudyItems([{ title: "علم الأدوية", color: "#371931", items: [{ id: 9, title: "اختبار الوحدة", itemType: "exam", scheduledFor: new Date("2026-08-20T12:00:00") }] }])[0];
    const week = buildWeekDays(new Date("2026-08-20T12:00:00"));
    expect(event).toMatchObject({ subjectTitle: "علم الأدوية", title: "اختبار الوحدة", itemType: "exam" });
    expect(week.some((day) => day.toISOString().slice(0, 10) === "2026-08-20")).toBe(true);
  });
});
