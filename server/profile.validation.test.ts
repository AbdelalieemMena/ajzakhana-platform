import { describe, expect, it } from "vitest";
import { academicProfileInput, notificationPreferenceInput } from "./profile.validation";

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
