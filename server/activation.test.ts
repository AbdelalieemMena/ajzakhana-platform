import { describe, expect, it } from "vitest";
import {
  ACTIVATION_DISMISS_KEY,
  nextActivationStep,
  readActivationDismissed,
  summarizeStudyForActivation,
  writeActivationDismissed,
} from "../shared/activation";
import { isUniversityWeeklyActive, isUniversityWeeklyReturner } from "../shared/retention";

describe("first-day activation", () => {
  it("starts with college, then subject, then the first focus session", () => {
    expect(nextActivationStep({
      hasAcademicProfile: false,
      subjectCount: 0,
      lectureCount: 0,
      lifetimeFocusMinutes: 0,
    })).toBe("college");
    expect(nextActivationStep({
      hasAcademicProfile: true,
      subjectCount: 0,
      lectureCount: 0,
      lifetimeFocusMinutes: 0,
    })).toBe("subject");
    expect(nextActivationStep({
      hasAcademicProfile: true,
      subjectCount: 1,
      lectureCount: 0,
      lifetimeFocusMinutes: 0,
    })).toBe("subject");
    expect(nextActivationStep({
      hasAcademicProfile: true,
      subjectCount: 1,
      lectureCount: 1,
      lifetimeFocusMinutes: 0,
    })).toBe("session");
    expect(nextActivationStep({
      hasAcademicProfile: true,
      subjectCount: 1,
      lectureCount: 1,
      lifetimeFocusMinutes: 25,
    })).toBeNull();
    expect(nextActivationStep({
      hasAcademicProfile: false,
      subjectCount: 0,
      lectureCount: 0,
      lifetimeFocusMinutes: 0,
      dismissed: true,
    })).toBeNull();
  });

  it("counts lectures and lifetime focus from the study map", () => {
    expect(summarizeStudyForActivation([
      {
        totalFocusMinutes: 25,
        items: [{ itemType: "lecture" }, { itemType: "exam" }],
      },
      { totalFocusMinutes: 10, items: [{ itemType: "lecture" }] },
    ])).toEqual({
      subjectCount: 2,
      lectureCount: 2,
      lifetimeFocusMinutes: 35,
    });
  });

  it("persists a quiet dismissal without throwing when storage is missing", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); },
    };
    expect(readActivationDismissed(storage)).toBe(false);
    writeActivationDismissed(storage);
    expect(store.get(ACTIVATION_DISMISS_KEY)).toBe("1");
    expect(readActivationDismissed(storage)).toBe(true);
    expect(() => writeActivationDismissed(null)).not.toThrow();
  });
});

describe("weekly university retention", () => {
  const now = new Date("2026-09-13T20:00:00+03:00");

  it("counts a university student who signed in this week", () => {
    expect(isUniversityWeeklyActive({
      lastSignedIn: new Date("2026-09-12T08:00:00+03:00"),
      hasAcademicProfile: true,
      now,
    })).toBe(true);
    expect(isUniversityWeeklyActive({
      lastSignedIn: new Date("2026-09-12T08:00:00+03:00"),
      hasAcademicProfile: false,
      now,
    })).toBe(false);
    expect(isUniversityWeeklyActive({
      lastSignedIn: new Date("2026-09-01T08:00:00+03:00"),
      hasAcademicProfile: true,
      now,
    })).toBe(false);
  });

  it("treats returning as an older account that came back this week", () => {
    expect(isUniversityWeeklyReturner({
      lastSignedIn: new Date("2026-09-12T08:00:00+03:00"),
      createdAt: new Date("2026-08-01T08:00:00+03:00"),
      hasAcademicProfile: true,
      now,
    })).toBe(true);
    expect(isUniversityWeeklyReturner({
      lastSignedIn: new Date("2026-09-12T08:00:00+03:00"),
      createdAt: new Date("2026-09-12T07:00:00+03:00"),
      hasAcademicProfile: true,
      now,
    })).toBe(false);
  });
});
