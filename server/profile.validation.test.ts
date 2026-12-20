import { describe, expect, it } from "vitest";
import { academicProfileInput, notificationPreferenceInput, personalProfileInput } from "./profile.validation";
import {
  EGYPTIAN_UNIVERSITIES,
  OTHER_OPTION,
  formatPersonalIdentityLine,
  normalizeProfileForStorage,
  resolveOptionValue,
  splitOptionValue,
} from "../shared/personalProfile";

describe("academic profile validation", () => {
  it("accepts the required Arabic academic profile fields", () => {
    const result = academicProfileInput.safeParse({
      college: "كلية الطب",
      department: "الطب البشري",
      academicYear: "السنة الثالثة",
      semester: "الفصل الثاني",
    });

    expect(result.success).toBe(true);
  });

  it("rejects incomplete academic details", () => {
    const result = academicProfileInput.safeParse({
      college: "",
      department: "",
      academicYear: "",
      semester: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("notification preference validation", () => {
  it("accepts a user-owned focus and prayer reminder configuration", () => {
    const result = notificationPreferenceInput.safeParse({
      focusEnabled: true,
      focusTime: "18:30",
      prayerEnabled: true,
      prayerMinutesBefore: 10,
      locationCity: "Cairo",
      locationCountry: "Egypt",
      timezone: "Africa/Cairo",
    });

    expect(result.success).toBe(true);
  });

  it("rejects invalid reminder time and unsupported prayer lead time", () => {
    const result = notificationPreferenceInput.safeParse({
      focusEnabled: true,
      focusTime: "29:90",
      prayerEnabled: true,
      prayerMinutesBefore: 3,
      locationCity: "Cairo",
      locationCountry: "Egypt",
      timezone: "Africa/Cairo",
    });

    expect(result.success).toBe(false);
  });
});

describe("personal profile onboarding", () => {
  it("resolves dropdown and custom OTHER values cleanly", () => {
    expect(resolveOptionValue("جامعة القاهرة", "غير مستخدم")).toBe("جامعة القاهرة");
    expect(resolveOptionValue(OTHER_OPTION, "  جامعة خاصة جديدة  ")).toBe("جامعة خاصة جديدة");
    expect(splitOptionValue("جامعة القاهرة", EGYPTIAN_UNIVERSITIES)).toEqual({
      selected: "جامعة القاهرة",
      custom: "",
    });
    expect(splitOptionValue("جامعة خاصة جديدة", EGYPTIAN_UNIVERSITIES)).toEqual({
      selected: OTHER_OPTION,
      custom: "جامعة خاصة جديدة",
    });
  });

  it("normalizes university student, high-school student and graduate profiles", () => {
    const uni = normalizeProfileForStorage({
      userCategory: "student",
      studentLevel: "university",
      university: "جامعة القاهرة",
      college: "كلية الصيدلة",
      department: "إكلينيكية",
      academicYear: "الفرقة الثالثة",
      semester: "الفصل الأول",
    });
    expect(uni.college).toBe("كلية الصيدلة");
    expect(formatPersonalIdentityLine(uni)).toBe("كلية الصيدلة · جامعة القاهرة · الفرقة الثالثة");

    const hs = normalizeProfileForStorage({
      userCategory: "student",
      studentLevel: "high_school",
      academicYear: "الصف الثالث الثانوي (ثانوية عامة)",
      highSchoolTrack: "علمي علوم",
      university: "مدرسة النيل",
    });
    expect(hs.college).toBe("ثانوي");
    expect(formatPersonalIdentityLine(hs)).toBe("الصف الثالث الثانوي (ثانوية عامة) · علمي علوم");

    const grad = normalizeProfileForStorage({
      userCategory: "graduate",
      jobTitle: "صيدلي",
      workplace: "مستشفى القاهرة",
      bio: "أحضّر للماجستير.",
    });
    expect(grad.userCategory).toBe("graduate");
    expect(grad.bio).toBe("أحضّر للماجستير.");
    expect(formatPersonalIdentityLine(grad)).toBe("صيدلي · مستشفى القاهرة");
  });

  it("validates required fields per user category", () => {
    expect(
      personalProfileInput.safeParse({
        userCategory: "student",
        studentLevel: "university",
        university: "جامعة عين شمس",
        college: "كلية الهندسة",
      }).success
    ).toBe(true);

    expect(
      personalProfileInput.safeParse({
        userCategory: "student",
        studentLevel: "university",
        university: "",
        college: "كلية الهندسة",
      }).success
    ).toBe(false);

    expect(
      personalProfileInput.safeParse({
        userCategory: "student",
        studentLevel: "high_school",
        academicYear: "الصف الثالث الثانوي (ثانوية عامة)",
        highSchoolTrack: "علمي رياضة",
      }).success
    ).toBe(true);

    expect(
      personalProfileInput.safeParse({
        userCategory: "graduate",
        jobTitle: "",
        workplace: "شركة",
      }).success
    ).toBe(false);

    expect(
      personalProfileInput.safeParse({
        userCategory: "graduate",
        jobTitle: "مهندس برمجيات",
        workplace: "شركة ناشئة",
        bio: "معلوماتي هنا",
      }).success
    ).toBe(true);
  });
});
