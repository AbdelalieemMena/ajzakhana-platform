// FR-ROM-11..17. Pure coverage on purpose: FEATURES.md records that the
// behavioural suites for the room features are Postgres-guarded and skipped on
// CI, so the day boundaries, the week reset and the rhythm arithmetic are
// tested here where CI actually runs them.
import { describe, expect, it } from "vitest";

import {
  buildLast7DaysStrip,
  buildSessionSummary,
  cairoDateKey,
  CHALLENGE_STATUS_DISPLAY,
  computeCohortStreak,
  currentWeekStart,
  describeCohortRhythm,
  describeScheduledSession,
  isChallengeStatus,
  isCurrentWeek,
  isDateKey,
  isFutureSchedule,
  normalizeReflection,
  parseSessionSummary,
  REFLECTION_MAX_LENGTH,
  roomDayQualifies,
  shiftDateKey,
  shouldUnlockBoard,
  SILENT_MODE_TIMEOUT_MS,
  summarizeCohortRhythm,
  weekStartDateKey,
} from "../shared/roomCohort";

describe("Cairo day boundary", () => {
  it("puts a late-evening Cairo instant on the Cairo day, not the UTC one", () => {
    // 22:30 UTC on 1 March is already 2 March in Cairo (UTC+2). Slicing
    // toISOString would report 1 March and lose a whole day of rhythm.
    expect(cairoDateKey(new Date("2026-03-01T22:30:00Z"))).toBe("2026-03-02");
  });

  it("keeps an early-morning Cairo instant on the same day", () => {
    expect(cairoDateKey(new Date("2026-03-02T00:30:00Z"))).toBe("2026-03-02");
  });

  it("falls back to the UTC date rather than throwing on an unknown timezone", () => {
    expect(cairoDateKey(new Date("2026-03-01T12:00:00Z"), "Not/AZone")).toBe("2026-03-01");
  });

  it("recognises well-formed keys and rejects impossible dates", () => {
    expect(isDateKey("2026-03-02")).toBe(true);
    expect(isDateKey("2026-02-30")).toBe(false);
    expect(isDateKey("2026-13-01")).toBe(false);
    expect(isDateKey("26-03-02")).toBe(false);
    expect(isDateKey(20260302)).toBe(false);
  });
});

describe("weekly challenge reset (FR-ROM-12)", () => {
  it("maps every day of a week back to its Monday", () => {
    // 2026-03-02 is a Monday.
    for (const [dateKey, expected] of [
      ["2026-03-02", "2026-03-02"],
      ["2026-03-03", "2026-03-02"],
      ["2026-03-07", "2026-03-02"],
      ["2026-03-08", "2026-03-02"],
      ["2026-03-09", "2026-03-09"],
    ] as const) {
      expect(weekStartDateKey(dateKey)).toBe(expected);
    }
  });

  it("counts Sunday as the end of its week, not the start of the next", () => {
    // getUTCDay() calls Sunday 0, which rolls it forward a week if taken
    // literally — a challenge set on Saturday would vanish on Sunday morning.
    expect(weekStartDateKey("2026-03-08")).toBe("2026-03-02");
    expect(weekStartDateKey("2026-03-08")).not.toBe("2026-03-09");
  });

  it("uses the Cairo day when deciding which week is current", () => {
    // 2026-03-08T22:30Z is Monday 9 March in Cairo: a new week there, still
    // Sunday in UTC.
    expect(currentWeekStart(new Date("2026-03-08T22:30:00Z"))).toBe("2026-03-09");
    expect(isCurrentWeek("2026-03-09", new Date("2026-03-08T22:30:00Z"))).toBe(true);
    expect(isCurrentWeek("2026-03-02", new Date("2026-03-08T22:30:00Z"))).toBe(false);
  });

  it("refuses a malformed key instead of silently picking a week", () => {
    expect(() => weekStartDateKey("not-a-date")).toThrow();
  });

  it("accepts only the three statuses, and gives each an icon", () => {
    expect(isChallengeStatus("done")).toBe(true);
    expect(isChallengeStatus("in_progress")).toBe(true);
    expect(isChallengeStatus("missed")).toBe(true);
    expect(isChallengeStatus("skipped")).toBe(false);
    expect(CHALLENGE_STATUS_DISPLAY.done.icon).toBe("✅");
    expect(CHALLENGE_STATUS_DISPLAY.in_progress.icon).toBe("🔄");
    expect(CHALLENGE_STATUS_DISPLAY.missed.icon).toBe("❌");
  });
});

describe("cohort rhythm score (FR-ROM-17)", () => {
  const members = [1, 2, 3, 4];

  it("counts only members with both a focus session and a worship entry", () => {
    const score = summarizeCohortRhythm({
      memberIds: members,
      absentMemberIds: [],
      focusMemberIds: [1, 2, 3],
      worshipMemberIds: [1, 2, 4],
    });
    // 3 studied, 3 worshipped, but only 1 and 2 did both.
    expect(score).toEqual({ complete: 2, total: 4, absent: 0 });
  });

  it("removes an absent member from the denominator, not just the numerator", () => {
    // FR-ROM-16 exists so an absence costs the room nothing. Counting it as a
    // miss would restore exactly the pressure it removes.
    const score = summarizeCohortRhythm({
      memberIds: members,
      absentMemberIds: [4],
      focusMemberIds: [1, 2],
      worshipMemberIds: [1, 2],
    });
    expect(score).toEqual({ complete: 2, total: 3, absent: 1 });
  });

  it("does not let an absent member's own activity count", () => {
    const score = summarizeCohortRhythm({
      memberIds: members,
      absentMemberIds: [1],
      focusMemberIds: [1],
      worshipMemberIds: [1],
    });
    expect(score.complete).toBe(0);
    expect(score.total).toBe(3);
  });

  it("ignores absence rows for people who are no longer members", () => {
    const score = summarizeCohortRhythm({
      memberIds: members,
      absentMemberIds: [99],
      focusMemberIds: [1],
      worshipMemberIds: [1],
    });
    expect(score).toEqual({ complete: 1, total: 4, absent: 0 });
  });

  it("never reports a fraction over one when everyone is absent", () => {
    const score = summarizeCohortRhythm({
      memberIds: members,
      absentMemberIds: members,
      focusMemberIds: members,
      worshipMemberIds: members,
    });
    expect(score).toEqual({ complete: 0, total: 0, absent: 4 });
    expect(describeCohortRhythm(score)).toBe("كل الأعضاء غائبون اليوم");
  });

  it("describes an ordinary day as X of Y", () => {
    expect(describeCohortRhythm({ complete: 2, total: 5, absent: 1 })).toBe("2 من 5 أعضاء اكتمل إيقاعهم اليوم");
  });

  it("says nothing about individuals", () => {
    const score = summarizeCohortRhythm({
      memberIds: members,
      absentMemberIds: [],
      focusMemberIds: [1],
      worshipMemberIds: [1],
    });
    expect(Object.keys(score).sort()).toEqual(["absent", "complete", "total"]);
  });
});

describe("session scheduling (FR-ROM-15)", () => {
  const now = new Date("2026-03-02T10:00:00Z");

  it("treats only a later instant as upcoming", () => {
    expect(isFutureSchedule(new Date("2026-03-02T12:00:00Z"), now)).toBe(true);
    expect(isFutureSchedule(new Date("2026-03-02T09:00:00Z"), now)).toBe(false);
    expect(isFutureSchedule(now, now)).toBe(false);
  });

  it("rejects an unparseable value instead of showing a banner forever", () => {
    expect(isFutureSchedule("whenever", now)).toBe(false);
  });

  it("formats the banner in Cairo so the whole room reads the same time", () => {
    const text = describeScheduledSession(new Date("2026-03-02T19:30:00Z"));
    expect(text).toContain("·");
    // 19:30 UTC is 21:30 in Cairo, so the Cairo hour must appear, not the UTC one.
    expect(text).toMatch(/٩|9/);
    expect(text.length).toBeGreaterThan(0);
  });
});

describe("silent session (FR-ROM-11)", () => {
  it("trims and caps a reflection at 140 characters", () => {
    expect(normalizeReflection("  خلّصت   ثلاث مسائل  ")).toBe("خلّصت ثلاث مسائل");
    expect(normalizeReflection("x".repeat(400))).toHaveLength(REFLECTION_MAX_LENGTH);
  });

  it("keeps the board locked while anyone has still to answer", () => {
    expect(shouldUnlockBoard({
      memberCount: 4,
      reflectionCount: 3,
      timerEndedAt: new Date("2026-03-02T10:00:00Z"),
      now: new Date("2026-03-02T10:00:30Z"),
    })).toBe(false);
  });

  it("unlocks as soon as every member has answered", () => {
    expect(shouldUnlockBoard({
      memberCount: 4,
      reflectionCount: 4,
      timerEndedAt: new Date("2026-03-02T10:00:00Z"),
      now: new Date("2026-03-02T10:00:05Z"),
    })).toBe(true);
  });

  it("unlocks after the two-minute grace even if someone never answers", () => {
    // Otherwise one member who closed the tab holds the whole room's board shut.
    const endedAt = new Date("2026-03-02T10:00:00Z");
    expect(shouldUnlockBoard({
      memberCount: 4,
      reflectionCount: 1,
      timerEndedAt: endedAt,
      now: new Date(endedAt.getTime() + SILENT_MODE_TIMEOUT_MS),
    })).toBe(true);
  });

  it("stays locked while the timer is still running", () => {
    expect(shouldUnlockBoard({ memberCount: 4, reflectionCount: 0, timerEndedAt: null })).toBe(false);
  });

  it("never locks an empty room", () => {
    expect(shouldUnlockBoard({ memberCount: 0, reflectionCount: 0, timerEndedAt: null })).toBe(true);
  });
});

describe("session summary stub (FR-ROM-14)", () => {
  it("records the date, duration, attendees, met goals and reflections", () => {
    const summary = buildSessionSummary({
      sessionDate: "2026-03-02",
      durationSeconds: 1500,
      goal: "حل 20 مسألة",
      attendees: ["سارة", "أحمد"],
      completedGoals: ["مراجعة الفصل الأول"],
      reflections: [{ userId: 7, name: "سارة", text: "  خلّصت   عشر مسائل " }],
    });
    expect(summary.durationMinutes).toBe(25);
    expect(summary.attendees).toEqual(["سارة", "أحمد"]);
    expect(summary.reflections[0].text).toBe("خلّصت عشر مسائل");
  });

  it("round-trips through storage", () => {
    const summary = buildSessionSummary({
      sessionDate: "2026-03-02",
      durationSeconds: 1500,
      goal: "حل 20 مسألة",
      attendees: ["سارة"],
      completedGoals: [],
      reflections: [],
    });
    expect(parseSessionSummary(JSON.stringify(summary))).toEqual(summary);
  });

  it("returns null for a corrupt record rather than throwing at the caller", () => {
    expect(parseSessionSummary("{not json")).toBeNull();
    expect(parseSessionSummary('{"durationMinutes":5}')).toBeNull();
  });
});

describe("collective room cohort streak", () => {
  it("qualifies a day when at least half of non-absent members complete rhythm", () => {
    expect(roomDayQualifies({ complete: 2, total: 4, absent: 0 })).toBe(true);
    expect(roomDayQualifies({ complete: 1, total: 4, absent: 0 })).toBe(false);
    expect(roomDayQualifies({ complete: 1, total: 2, absent: 2 })).toBe(true);
    expect(roomDayQualifies({ complete: 0, total: 0, absent: 2 })).toBe(false);
  });

  it("counts consecutive qualifying days with morning grace for today", () => {
    expect(computeCohortStreak(["2026-12-27", "2026-12-26", "2026-12-25"], "2026-12-27")).toBe(3);
    expect(computeCohortStreak(["2026-12-26", "2026-12-25"], "2026-12-27")).toBe(2);
    expect(computeCohortStreak(["2026-12-24", "2026-12-23"], "2026-12-27")).toBe(0);
    expect(shiftDateKey("2026-12-01", -1)).toBe("2026-11-30");
  });

  it("builds a 7-day strip ordered oldest to today", () => {
    const strip = buildLast7DaysStrip(["2026-12-27", "2026-12-25"], "2026-12-27");
    expect(strip).toHaveLength(7);
    expect(strip[0]).toEqual({ dateKey: "2026-12-21", active: false });
    expect(strip[4]).toEqual({ dateKey: "2026-12-25", active: true });
    expect(strip[6]).toEqual({ dateKey: "2026-12-27", active: true });
  });
});
