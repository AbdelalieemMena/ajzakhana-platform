// Telegram bot logic. Pure, so CI runs it without a database or a network.
//
// These cover the failures a bot hides best: a command that never matches
// because it arrived addressed in a group, a streak that disagrees with the
// app, an expired token accepted anyway, and a message Telegram rejects with a
// 400 because a student's name contained an underscore.
import { describe, expect, it } from "vitest";

import {
  arabicWeekday,
  dailyMessage,
  escapeMarkdown,
  isLinkTokenUsable,
  isTelegramLinkToken,
  linkedMessage,
  meMessage,
  parseCommand,
  previousDateKey,
  resolveTelegramTarget,
  roomLinkedMessage,
  roomSessionCancelledMessage,
  roomSessionCompletedMessage,
  roomSessionScheduledMessage,
  secretMatches,
  streakFromActiveDays,
  TELEGRAM_BOT_COMMANDS,
  TELEGRAM_BOT_USERNAME,
  telegramDeepLink,
  telegramGroupDeepLink,
  weeklyLeaderboardMessage,
  weeklyReportMessage,
} from "../shared/telegram";

const APP = "https://example.test";

describe("command parsing", () => {
  it("reads a bare command and its payload", () => {
    expect(parseCommand("/start")).toEqual({ command: "start", payload: null });
    expect(parseCommand("/start abc123")).toEqual({ command: "start", payload: "abc123" });
  });

  it("strips the @mention a group adds", () => {
    // In a group Telegram delivers "/start@ajzakhana_bot token". Splitting on
    // whitespace alone leaves "start@ajzakhana_bot", which matches nothing.
    expect(parseCommand("/start@ajzakhana_bot tok")).toEqual({ command: "start", payload: "tok" });
    expect(parseCommand("/me@ajzakhana_bot")).toEqual({ command: "me", payload: null });
  });

  it("is case-insensitive and tolerates extra whitespace", () => {
    expect(parseCommand("  /START   tok  ")).toEqual({ command: "start", payload: "tok" });
  });

  it("ignores ordinary chat, empty text and non-strings", () => {
    expect(parseCommand("صباح الخير")).toBeNull();
    expect(parseCommand("")).toBeNull();
    expect(parseCommand(undefined)).toBeNull();
    expect(parseCommand("/")).toBeNull();
  });
});

describe("link tokens", () => {
  const valid = "a".repeat(32);

  it("accepts a base64url token and rejects anything outside the alphabet", () => {
    expect(isTelegramLinkToken(valid)).toBe(true);
    expect(isTelegramLinkToken("abc")).toBe(false);          // too short
    expect(isTelegramLinkToken("a".repeat(65))).toBe(false); // over Telegram's limit
    expect(isTelegramLinkToken("has spaces here!!")).toBe(false);
    expect(isTelegramLinkToken(null)).toBe(false);
  });

  it("rejects the guessable id-encoding the shortcut would have used", () => {
    // base64("5") — an account id in disguise. Short enough to fail the
    // pattern, which is the point: tokens are credentials, not identifiers.
    expect(isTelegramLinkToken("NQ==")).toBe(false);
    expect(isTelegramLinkToken(Buffer.from("5").toString("base64url"))).toBe(false);
  });

  it("is usable only while unspent and unexpired", () => {
    const now = new Date("2026-09-25T12:00:00Z");
    const future = new Date("2026-09-25T12:10:00Z");
    const past = new Date("2026-09-25T11:50:00Z");
    expect(isLinkTokenUsable({ expiresAt: future, usedAt: null }, now)).toBe(true);
    expect(isLinkTokenUsable({ expiresAt: past, usedAt: null }, now)).toBe(false);
    expect(isLinkTokenUsable({ expiresAt: future, usedAt: past }, now)).toBe(false);
    // Exactly at expiry is expired.
    expect(isLinkTokenUsable({ expiresAt: now, usedAt: null }, now)).toBe(false);
  });

  it("builds a deep link the bot can actually receive", () => {
    // The username is the one getMe reported for this token. A deep link to
    // the wrong bot fails silently: Telegram opens something that is not ours
    // and the student never links.
    expect(telegramDeepLink(valid)).toBe(`https://t.me/ajzakhana_bot?start=${valid}`);
    expect(telegramGroupDeepLink(valid)).toBe(`https://t.me/ajzakhana_bot?startgroup=${valid}`);
    expect(TELEGRAM_BOT_USERNAME).toBe("ajzakhana_bot");
  });
});

describe("webhook secret", () => {
  it("matches only the exact secret", () => {
    expect(secretMatches("s3cret", "s3cret")).toBe(true);
    expect(secretMatches("s3cres", "s3cret")).toBe(false);
    expect(secretMatches("s3cret ", "s3cret")).toBe(false);
  });

  it("refuses everything when no secret is configured", () => {
    // The dangerous case: an unset env var compared with === would make an
    // absent header match and open the webhook to anyone.
    expect(secretMatches("", "")).toBe(false);
    expect(secretMatches(undefined, "")).toBe(false);
    expect(secretMatches("anything", "")).toBe(false);
  });

  it("refuses a missing or non-string header", () => {
    expect(secretMatches(undefined, "s3cret")).toBe(false);
    expect(secretMatches(["s3cret"], "s3cret")).toBe(false);
  });
});

describe("streaks", () => {
  it("counts consecutive days ending today", () => {
    expect(streakFromActiveDays(["2026-09-25", "2026-09-24", "2026-09-23"], "2026-09-25")).toBe(3);
  });

  it("keeps yesterday's streak alive before today is recorded", () => {
    // The daily message goes out at 07:00 Cairo, before anyone has done
    // anything. A streak that reset every morning would be worthless.
    expect(streakFromActiveDays(["2026-09-24", "2026-09-23"], "2026-09-25")).toBe(2);
  });

  it("breaks on a gap rather than counting total active days", () => {
    expect(streakFromActiveDays(["2026-09-25", "2026-09-23", "2026-09-22"], "2026-09-25")).toBe(1);
  });

  it("is zero when the last activity is older than yesterday", () => {
    expect(streakFromActiveDays(["2026-09-20"], "2026-09-25")).toBe(0);
    expect(streakFromActiveDays([], "2026-09-25")).toBe(0);
  });

  it("walks across a month boundary", () => {
    expect(streakFromActiveDays(["2026-10-01", "2026-09-30", "2026-09-29"], "2026-10-01")).toBe(3);
    expect(previousDateKey("2026-10-01")).toBe("2026-09-30");
  });
});

describe("message building", () => {
  it("names the weekday from the date key, not the server clock", () => {
    // 2026-09-25 is a Friday.
    expect(arabicWeekday("2026-09-25")).toBe("الجمعة");
    expect(arabicWeekday("2026-09-27")).toBe("الأحد");
  });

  it("escapes Markdown control characters in interpolated names", () => {
    // Telegram rejects the whole message with a 400 if the Markdown is
    // unbalanced, so one student named "عمر_" would kill the entire broadcast.
    expect(escapeMarkdown("عمر_")).toBe("عمر\\_");
    expect(escapeMarkdown("*نهائي*")).toBe("\\*نهائي\\*");
    const message = meMessage({ name: "طالب_مجتهد", streak: 4, appUrl: APP });
    expect(message.text).toContain("طالب\\_مجتهد");
  });

  it("builds the daily message with both app buttons and optional streak nudge", () => {
    const message = dailyMessage({ dateKey: "2026-09-25", appUrl: APP });
    expect(message.text).toContain("صباح الخير");
    expect(message.text).toContain("الجمعة");
    expect(message.buttons[0].map((b) => b.url)).toEqual([`${APP}/today`, `${APP}/rooms`]);

    const personalized = dailyMessage({
      dateKey: "2026-09-25",
      appUrl: APP,
      firstName: "أحمد_",
      streak: 5,
    });
    expect(personalized.text).toContain("يا أحمد\\_");
    expect(personalized.text).toContain("سلسلة *5 يوم*");
  });

  it("ranks the leaderboard, caps it at five and medals each place", () => {
    const message = weeklyLeaderboardMessage({
      entries: [
        { name: "سارة", streak: 9 },
        { name: "أحمد", streak: 7 },
        { name: "هند", streak: 5 },
        { name: "عمر", streak: 3 },
        { name: "ليلى", streak: 2 },
        { name: "كرم", streak: 1 },
      ],
      appUrl: APP,
    });
    expect(message).not.toBeNull();
    expect(message!.text).toContain("🥇 سارة");
    expect(message!.text).toContain("5️⃣ ليلى");
    expect(message!.text).not.toContain("كرم");
  });

  it("drops zero-streak students instead of listing them as losers", () => {
    const message = weeklyLeaderboardMessage({
      entries: [{ name: "سارة", streak: 2 }, { name: "أحمد", streak: 0 }],
      appUrl: APP,
    });
    expect(message!.text).toContain("سارة");
    expect(message!.text).not.toContain("أحمد");
  });

  it("returns null when nobody has a streak, so the cron posts nothing", () => {
    expect(weeklyLeaderboardMessage({ entries: [], appUrl: APP })).toBeNull();
    expect(weeklyLeaderboardMessage({ entries: [{ name: "سارة", streak: 0 }], appUrl: APP })).toBeNull();
  });

  it("falls back to a neutral label for a nameless account", () => {
    const message = weeklyLeaderboardMessage({ entries: [{ name: null, streak: 3 }], appUrl: APP });
    expect(message!.text).toContain("طالب");
  });

  it("confirms linking by name", () => {
    expect(linkedMessage("سارة", APP).text).toContain("سارة");
  });
});

describe("BotFather command list", () => {
  it("builds room link and session summary messages with escaped Markdown", () => {
    const linked = roomLinkedMessage({ roomTitle: "دفعة_الطب*", roomId: 12, appUrl: APP });
    expect(linked.text).toContain("دفعة\\_الطب\\*");
    expect(linked.buttons[0][0].url).toBe(`${APP}/rooms/12`);

    const done = roomSessionCompletedMessage({
      roomTitle: "مراجعة *تشريح*",
      goal: "فصل_3",
      durationMinutes: 50,
      roomId: 12,
      appUrl: APP,
    });
    expect(done.text).toContain("\\*تشريح\\*");
    expect(done.text).toContain("فصل\\_3");
    expect(done.text).toContain("50");
    expect(done.buttons[0][0].url).toBe(`${APP}/rooms/12`);

    const scheduled = roomSessionScheduledMessage({
      roomTitle: "مراجعة *تشريح*",
      scheduledAt: new Date("2026-12-21T19:00:00Z"),
      roomId: 12,
      appUrl: APP,
    });
    expect(scheduled.text).toContain("\\*تشريح\\*");
    expect(scheduled.text).toContain("بتوقيت القاهرة");
    expect(scheduled.buttons[0][0].url).toBe(`${APP}/rooms/12`);

    const cancelled = roomSessionCancelledMessage({
      roomTitle: "مراجعة *تشريح*",
      roomId: 12,
      appUrl: APP,
    });
    expect(cancelled.text).toContain("\\*تشريح\\*");
    expect(cancelled.buttons[0][0].url).toBe(`${APP}/rooms/12`);
  });

  it("registers exactly the commands the bot implements", () => {
    expect(TELEGRAM_BOT_COMMANDS.map((c) => c.command)).toEqual(["start", "today", "next", "me", "linkroom", "unlinkroom"]);
    for (const entry of TELEGRAM_BOT_COMMANDS) {
      expect(entry.description).toMatch(/[؀-ۿ]/);
    }
  });
});

describe("weekly report (feature 8)", () => {
  const base = { name: "سارة عبد اللطيف", tasksCompleted: 12, studyHours: 9.5, streak: 6, rhythmDays: 4, topRoom: "مراجعة الفارماكولوجي" };

  it("addresses the student by first name and lists the four counts", () => {
    const message = weeklyReportMessage({ stats: base, appUrl: APP });
    expect(message).not.toBeNull();
    expect(message!.text).toContain("سارة");
    // First name only, as everywhere else this app names someone.
    expect(message!.text).not.toContain("عبد اللطيف");
    expect(message!.text).toContain("12");
    expect(message!.text).toContain("9.5");
    expect(message!.text).toContain("6");
    expect(message!.text).toContain("مراجعة الفارماكولوجي");
    expect(message!.buttons[0][0].url).toBe(APP + "/today");
  });

  it("stays silent on a week with nothing in it", () => {
    // A report of zeroes to someone who had a hard week is worse than silence.
    expect(weeklyReportMessage({
      stats: { ...base, tasksCompleted: 0, studyHours: 0, rhythmDays: 0, streak: 0, topRoom: null },
      appUrl: APP,
    })).toBeNull();
  });

  it("sends when any one of the three shows effort", () => {
    const only = { ...base, tasksCompleted: 0, studyHours: 0, rhythmDays: 1, topRoom: null };
    expect(weeklyReportMessage({ stats: only, appUrl: APP })).not.toBeNull();
  });

  it("escapes a name and a room that would break the Markdown", () => {
    const message = weeklyReportMessage({
      stats: { ...base, name: "عمر_", topRoom: "*نهائي*" },
      appUrl: APP,
    });
    expect(message!.text).toMatch(/عمر\\_/);
    expect(message!.text).toMatch(/\\\*نهائي\\\*/);
  });

  it("omits the room line when there is no room", () => {
    const message = weeklyReportMessage({ stats: { ...base, topRoom: null }, appUrl: APP });
    expect(message!.text).not.toContain("أكتر غرفة");
  });

  it("falls back to a warm address when there is no name", () => {
    const message = weeklyReportMessage({ stats: { ...base, name: null }, appUrl: APP });
    expect(message!.text).toContain("يا بطل");
  });
});

describe("telegram delivery mode switcher", () => {
  it("never sends over Telegram when mode is in_app", () => {
    expect(
      resolveTelegramTarget({
        mode: "in_app",
        personalChatId: "123",
        roomApproval: "approved",
        roomChatId: "-100999",
      })
    ).toEqual({ channel: "in_app", chatId: null });
  });

  it("routes to personal DM when mode is bot", () => {
    expect(
      resolveTelegramTarget({
        mode: "bot",
        personalChatId: "123",
        roomApproval: "none",
        roomChatId: null,
      })
    ).toEqual({ channel: "bot", chatId: "123" });
    expect(
      resolveTelegramTarget({
        mode: "bot",
        personalChatId: null,
        roomApproval: "none",
        roomChatId: null,
      })
    ).toEqual({ channel: "in_app", chatId: null });
  });

  it("routes to room group only when leader approved and group is linked", () => {
    expect(
      resolveTelegramTarget({
        mode: "room",
        personalChatId: "123",
        roomApproval: "pending",
        roomChatId: "-100999",
      })
    ).toEqual({ channel: "in_app", chatId: null });

    expect(
      resolveTelegramTarget({
        mode: "room",
        personalChatId: "123",
        roomApproval: "rejected",
        roomChatId: "-100999",
      })
    ).toEqual({ channel: "in_app", chatId: null });

    expect(
      resolveTelegramTarget({
        mode: "room",
        personalChatId: "123",
        roomApproval: "approved",
        roomChatId: null,
      })
    ).toEqual({ channel: "in_app", chatId: null });

    expect(
      resolveTelegramTarget({
        mode: "room",
        personalChatId: "123",
        roomApproval: "approved",
        roomChatId: "-100999",
      })
    ).toEqual({ channel: "room", chatId: "-100999" });
  });
});
