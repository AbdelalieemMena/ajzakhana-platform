import { describe, expect, it } from "vitest";
import {
  attachLectureFocus,
  lectureMilestone,
  lectureMilestoneCopy,
  lectureProgressPercent,
} from "../shared/lectureProgress";

describe("lecture focus progress", () => {
  it("caps progress at 100% against the lecture target", () => {
    expect(lectureProgressPercent(60, 120)).toBe(50);
    expect(lectureProgressPercent(240, 120)).toBe(100);
    expect(lectureProgressPercent(0, 90)).toBe(0);
  });

  it("fires 50 then 100 milestones only when crossing each threshold", () => {
    expect(lectureMilestone(40, 50)).toBe(50);
    expect(lectureMilestone(50, 80)).toBeNull();
    expect(lectureMilestone(80, 100)).toBe(100);
    expect(lectureMilestone(40, 100)).toBe(100);
  });

  it("keeps encouraging copy for both milestones", () => {
    expect(lectureMilestoneCopy(50).title).toContain("منتصف");
    expect(lectureMilestoneCopy(100).title).toContain("وصلت");
  });

  it("attaches per-lecture minutes, percent, and session history", () => {
    const [lecture] = attachLectureFocus(
      [{ id: 9, title: "محاضرة 1", targetMinutes: 100 }],
      [
        { id: 1, subjectItemId: 9, durationMinutes: 25, completedAt: new Date("2026-09-13T10:00:00Z"), goal: "مذاكرة: محاضرة 1" },
        { id: 2, subjectItemId: 4, durationMinutes: 40, completedAt: new Date("2026-09-12T10:00:00Z"), goal: "أخرى" },
      ]
    );
    expect(lecture?.focusMinutes).toBe(25);
    expect(lecture?.progressPercent).toBe(25);
    expect(lecture?.focusHistory).toHaveLength(1);
  });
});
