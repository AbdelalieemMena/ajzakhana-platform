import { afterEach, describe, expect, it } from "vitest";
import {
  evaluateDueReminders,
  formatTelegramReminderMessage,
  isWithinReminderWindow,
  parseClockMinutes,
  timeInZone,
  toClock,
} from "../shared/reminders";
import { isAuthorizedCronRequest } from "./reminders";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL_ENV);
});

const basePreference = {
  id: 7,
  userId: 42,
  focusEnabled: true,
  focusTime: "18:30",
  prayerEnabled: true,
  prayerMinutesBefore: 10,
  locationCity: "Cairo",
  locationCountry: "Egypt",
  timezone: "Africa/Cairo",
};

describe("reminders pure logic", () => {
  it("parses and formats clock times safely", () => {
    expect(parseClockMinutes("09:05")).toBe(545);
    expect(parseClockMinutes("23:59")).toBe(1439);
    expect(parseClockMinutes("25:00")).toBeNull();
    expect(parseClockMinutes(null)).toBeNull();
    expect(toClock(-10)).toBe("23:50");
    expect(toClock(1445)).toBe("00:05");
  });

  it("matches windows cleanly including midnight wrap-around", () => {
    expect(isWithinReminderWindow(600, 600, 5)).toBe(true);
    expect(isWithinReminderWindow(604, 600, 5)).toBe(true);
    expect(isWithinReminderWindow(605, 600, 5)).toBe(false);
    expect(isWithinReminderWindow(599, 600, 5)).toBe(false);
    // Target 23:58 (1438), current 00:02 (2) with 10-min window -> diff is 4 min.
    expect(isWithinReminderWindow(2, 1438, 10)).toBe(true);
    expect(isWithinReminderWindow(9, 1438, 10)).toBe(false);
  });

  it("falls back to Africa/Cairo on invalid timezones", () => {
    const result = timeInZone(new Date("2026-12-20T10:00:00Z"), "Not/A_Zone");
    expect(result.time).toBe("12:00");
    expect(result.date).toBe("2026-12-20");
  });

  it("evaluates due focus and prayer reminders with stable dedupe keys", () => {
    // 2026-12-20 16:33Z == 18:33 Cairo (UTC+2 in winter).
    const now = new Date("2026-12-20T16:33:00Z");
    const due = evaluateDueReminders({
      preference: basePreference,
      prayerTimings: [
        { key: "Fajr", label: "الفجر", time: "05:15" },
        { key: "Maghrib", label: "المغرب", time: "18:40" }, // target 18:30 -> inside 10m window
      ],
      now,
      windowMinutes: 10,
    });

    expect(due.map((r) => r.kind)).toEqual(["focus", "prayer"]);
    expect(due[0]?.dedupeKey).toBe("focus:7:2026-12-20:18:30");
    expect(due[1]?.dedupeKey).toBe("prayer:7:Maghrib:2026-12-20");
    expect(due[1]?.title).toContain("المغرب");
  });

  it("emits an exact-time prayer_adhan reminder when Adhan arrives", () => {
    // 2026-12-20 16:42Z == 18:42 Cairo (UTC+2 in winter).
    const now = new Date("2026-12-20T16:42:00Z");
    const due = evaluateDueReminders({
      preference: { ...basePreference, focusEnabled: false },
      prayerTimings: [{ key: "Maghrib", label: "المغرب", time: "18:40" }],
      now,
      windowMinutes: 10,
    });

    expect(due.map((r) => r.kind)).toEqual(["prayer_adhan"]);
    expect(due[0]?.dedupeKey).toBe("prayer_adhan:7:Maghrib:2026-12-20");
    expect(due[0]?.title).toBe("حان الآن أذان المغرب");
  });

  it("skips disabled channels and out-of-window reminders", () => {
    const now = new Date("2026-12-20T10:00:00Z");
    const due = evaluateDueReminders({
      preference: { ...basePreference, focusEnabled: false, prayerEnabled: false },
      prayerTimings: [{ key: "Dhuhr", label: "الظهر", time: "12:10" }],
      now,
      windowMinutes: 10,
    });
    expect(due).toEqual([]);
  });

  it("formats Telegram messages with escaped Markdown and right route", () => {
    const exam = formatTelegramReminderMessage({
      kind: "exam_upcoming",
      title: "امتحان *مادة_1*",
      content: "باقي يومان على الامتحان.",
      appUrl: "https://example.test",
    });
    expect(exam.text).toContain("\\*مادة\\_1\\*");
    expect(exam.buttons[0]?.[0]?.url).toBe("https://example.test/exams");

    const goal = formatTelegramReminderMessage({
      kind: "capstone_overdue",
      title: "هدف متأخر",
      content: "راجع الغرفة.",
      appUrl: "https://example.test",
    });
    expect(goal.buttons[0]?.[0]?.url).toBe("https://example.test/rooms");
  });
});

describe("scheduled reminder authorization", () => {
  it("fails closed when no secrets are configured", () => {
    delete process.env.CRON_SECRET;
    delete process.env.TELEGRAM_WEBHOOK_SECRET;
    expect(isAuthorizedCronRequest({ headers: {} } as any)).toBe(false);
    expect(isAuthorizedCronRequest({ headers: { authorization: "Bearer anything" } } as any)).toBe(false);
  });

  it("accepts Bearer CRON_SECRET or telegram secret header", () => {
    process.env.CRON_SECRET = "cron-secret-123";
    process.env.TELEGRAM_WEBHOOK_SECRET = "tg-secret-456";

    expect(
      isAuthorizedCronRequest({ headers: { authorization: "Bearer cron-secret-123" } } as any)
    ).toBe(true);
    expect(
      isAuthorizedCronRequest({ headers: { "x-telegram-bot-api-secret-token": "tg-secret-456" } } as any)
    ).toBe(true);
    expect(
      isAuthorizedCronRequest({ headers: { authorization: "Bearer wrong" } } as any)
    ).toBe(false);
  });
});
