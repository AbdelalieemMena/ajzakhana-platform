import { describe, expect, it } from "vitest";
import {
  adaptSidebarLabel,
  getTodayCopy,
  isGraduateProfile,
  resolveUserExperience,
  shouldShowSidebarPath,
} from "../shared/userExperience";
import { describeNarrowing } from "../shared/roomDiscovery";
import { weeklyReportMessage } from "../shared/telegram";

describe("user experience adaptation", () => {
  it("resolves university, high-school and graduate modes accurately", () => {
    expect(resolveUserExperience(null)).toBe("university");
    expect(resolveUserExperience({ userCategory: "student", studentLevel: "university" })).toBe("university");
    expect(resolveUserExperience({ userCategory: "student", studentLevel: "high_school" })).toBe("high_school");
    expect(resolveUserExperience({ userCategory: "graduate" })).toBe("graduate");
    expect(isGraduateProfile({ userCategory: "graduate" })).toBe(true);
    expect(isGraduateProfile({ userCategory: "student" })).toBe(false);
  });

  it("adapts sidebar labels and hides GPA for graduates and high-schoolers", () => {
    expect(adaptSidebarLabel("graduate", "/subjects", "خريطة مادتي")).toBe("مساراتي وكورساتي");
    expect(adaptSidebarLabel("graduate", "/exams", "امتحاناتي")).toBe("أهدافي ومواعيدي");
    expect(adaptSidebarLabel("graduate", "/schedule", "الجدول الجامعي")).toBe("جدولي الأسبوعي");
    expect(adaptSidebarLabel("graduate", "/rooms", "غرف المذاكرة")).toBe("غرف الإنجاز");
    expect(adaptSidebarLabel("university", "/subjects", "خريطة مادتي")).toBe("خريطة مادتي");
    expect(adaptSidebarLabel("high_school", "/schedule", "الجدول الجامعي")).toBe("جدول الحصص");

    expect(shouldShowSidebarPath("university", "/gpa")).toBe(true);
    expect(shouldShowSidebarPath("graduate", "/gpa")).toBe(false);
    expect(shouldShowSidebarPath("high_school", "/gpa")).toBe(false);
    expect(shouldShowSidebarPath("graduate", "/rooms")).toBe(true);
  });

  it("tailors Today page copy for graduates without affecting students", () => {
    const grad = getTodayCopy("graduate");
    expect(grad.heroTitle).toContain("توازن");
    expect(grad.primaryCtaLabel).toContain("مساراتي");
    expect(grad.shortcuts[1].label).toBe("غرف الإنجاز");

    const student = getTodayCopy("university");
    expect(student.primaryCtaLabel).toBe("افتح خريطة مادتي");
    expect(student.shortcuts[1].label).toBe("غرف المذاكرة");
  });

  it("formats graduate room discovery scopes warmly", () => {
    const gradScope = { college: "خريج", department: "مهندس برمجيات / مبرمج", academicYear: "خريج" };
    expect(describeNarrowing("college", gradScope)).toBe("مجتمع الخريجين");
    expect(describeNarrowing("department", gradScope)).toBe("مجال مهندس برمجيات / مبرمج");
    expect(describeNarrowing("year", gradScope)).toBe("مجال مهندس برمجيات / مبرمج");
  });

  it("uses graduate wording in the weekly Telegram report when isGraduate is true", () => {
    const msg = weeklyReportMessage({
      stats: {
        name: "أحمد علي",
        tasksCompleted: 5,
        studyHours: 4,
        streak: 3,
        rhythmDays: 2,
        topRoom: "نادي القراءة",
        isGraduate: true,
      },
      appUrl: "https://example.test",
    });
    expect(msg?.text).toContain("ساعة تطوير");
    expect(msg?.text).toContain("غرفة إنجاز");
    expect(msg?.text).not.toContain("ساعة مذاكرة");
  });
});
