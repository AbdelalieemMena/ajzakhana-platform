import { describe, expect, it } from "vitest";
import { calculateWeeklyAnalytics, calculateWeeklyProgress } from "./product.db";

describe("weekly progress", () => {
  it("aggregates tasks, focus, worship and a trailing streak", () => {
    const report = calculateWeeklyProgress({
      weekStartDate: "2026-08-17",
      tasks: [
        { dateKey: "2026-08-17", isDone: true },
        { dateKey: "2026-08-18", isDone: false },
        { dateKey: "2026-08-19", isDone: true },
        { dateKey: "2026-08-20", isDone: true },
      ],
      worship: [
        { dateKey: "2026-08-19", fajrDone: true, dhuhrDone: true, asrDone: false, maghribDone: false, ishaDone: false, wirdPages: 4 },
        { dateKey: "2026-08-20", fajrDone: true, dhuhrDone: false, asrDone: false, maghribDone: false, ishaDone: false, wirdPages: 0 },
      ],
      focusSessions: [
        { completedAt: new Date("2026-08-19T09:00:00.000Z"), durationMinutes: 45 },
        { completedAt: new Date("2026-08-20T09:00:00.000Z"), durationMinutes: 30 },
      ],
    });

    expect(report.weekEndDate).toBe("2026-08-23");
    expect(report.totals).toEqual({ completedTasks: 3, focusMinutes: 75, prayerCount: 3, wirdPages: 4, activeDays: 3 });
    expect(report.streak).toBe(0);
    expect(report.days[2]).toMatchObject({ dateKey: "2026-08-19", completedTasks: 1, focusMinutes: 45, prayerCount: 2, wirdPages: 4, isActive: true });
  });

  it("compares study, worship and rest in the analytics aggregate", () => {
    const report = calculateWeeklyAnalytics({
      weekStartDate: "2026-08-17",
      weekEndDate: "2026-08-23",
      timezone: "Africa/Cairo",
      days: [
        { dateKey: "2026-08-17", focusMinutes: 45, worshipScore: 3, prayerCount: 2, wirdPages: 4 },
        { dateKey: "2026-08-18", focusMinutes: 0, worshipScore: 1, prayerCount: 1, wirdPages: 0 },
      ],
      restCounts: new Map([["2026-08-17", 2], ["2026-08-18", 1]]),
    });

    expect(report.days[0]).toMatchObject({ studyMinutes: 45, worshipScore: 3, restSelections: 2 });
    expect(report.totals).toEqual({ studyMinutes: 45, worshipScore: 4, restSelections: 3, activeDays: 2 });
  });

  it("continues the current streak across the previous week", () => {
    const report = calculateWeeklyProgress({
      weekStartDate: "2026-08-17",
      tasks: [{ dateKey: "2026-08-17", isDone: true }],
      worship: [],
      focusSessions: [],
      anchorDate: "2026-08-17",
      historicalActiveDateKeys: ["2026-08-16", "2026-08-15"],
    });

    expect(report.currentStreak).toBe(3);
  });

  it("assigns focus sessions to the user's local calendar day", () => {
    const report = calculateWeeklyProgress({
      weekStartDate: "2026-08-17",
      tasks: [],
      worship: [],
      timezone: "Africa/Cairo",
      focusSessions: [{ completedAt: new Date("2026-08-16T22:30:00.000Z"), durationMinutes: 25 }],
    });

    expect(report.days[1]).toMatchObject({ dateKey: "2026-08-18", focusMinutes: 0 });
    expect(report.days[0]).toMatchObject({ dateKey: "2026-08-17", focusMinutes: 25, isActive: true });
  });

  it("counts a streak when the last consecutive days are active", () => {
    const report = calculateWeeklyProgress({
      weekStartDate: "2026-08-17",
      tasks: [
        { dateKey: "2026-08-21", isDone: true },
        { dateKey: "2026-08-22", isDone: true },
        { dateKey: "2026-08-23", isDone: true },
      ],
      worship: [],
      focusSessions: [],
    });

    expect(report.streak).toBe(3);
  });
});
