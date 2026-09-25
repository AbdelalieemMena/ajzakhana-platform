// Telegram bot behaviour: handling an update, and the two broadcasts.
//
// There is no long-running process here and no node-cron. This app is deployed
// as a Vercel serverless function (see server.ts — it exports the express app
// and never calls listen), so nothing is alive at 07:00 to fire a timer. The
// schedule lives in vercel.json as a Vercel Cron entry, which calls the two
// endpoints in routes.ts. That is the same shape the project already uses for
// /api/scheduled/reminders.
import { and, eq, gte, inArray, isNotNull, isNull } from "drizzle-orm";

import { getDb } from "../db.js";
import {
  dailyTasks,
  dailyWorship,
  focusSessions,
  studyRoomMembers,
  studyRooms,
  telegramLinkTokens,
  users,
} from "../../drizzle/schema.js";
import { cairoDateKey } from "../../shared/roomCohort.js";
import {
  dailyMessage,
  isLinkTokenUsable,
  isTelegramLinkToken,
  linkedMessage,
  linkPromptMessage,
  meMessage,
  parseCommand,
  streakFromActiveDays,
  TELEGRAM_LINK_TOKEN_TTL_MS,
  TELEGRAM_REPLIES,
  weeklyLeaderboardMessage,
  weeklyReportMessage,
  type LeaderboardEntry,
  type WeeklyStats,
} from "../../shared/telegram.js";
import { appUrl, sendMessage, telegramGroupChatId } from "./api.js";

const STREAK_WINDOW_DAYS = 60;

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db;
}

// ---------------------------------------------------------------------------
// Active days and streaks
// ---------------------------------------------------------------------------

/**
 * Cairo date keys on which each of the given users did something.
 *
 * "Something" is a completed task, a focus session or a worship entry — the
 * same definition calculateWeeklyProgress uses for `isActive`. A streak in
 * Telegram that disagreed with the streak on /today would read as the app
 * lying about the student's own week.
 */
async function activeDaysByUser(userIds: number[]): Promise<Map<number, Set<string>>> {
  const byUser = new Map<number, Set<string>>();
  if (!userIds.length) return byUser;
  const db = await requireDb();

  const since = new Date(Date.now() - STREAK_WINDOW_DAYS * 86_400_000);
  const sinceKey = cairoDateKey(since);
  const add = (userId: number, key: string) => {
    const set = byUser.get(userId) ?? new Set<string>();
    set.add(key);
    byUser.set(userId, set);
  };

  const [tasks, focus, worship] = await Promise.all([
    db.select({ userId: dailyTasks.userId, dateKey: dailyTasks.dateKey })
      .from(dailyTasks)
      .where(and(inArray(dailyTasks.userId, userIds), eq(dailyTasks.isDone, true), gte(dailyTasks.dateKey, sinceKey))),
    db.select({ userId: focusSessions.userId, completedAt: focusSessions.completedAt })
      .from(focusSessions)
      .where(and(inArray(focusSessions.userId, userIds), gte(focusSessions.completedAt, since))),
    db.select({
      userId: dailyWorship.userId,
      dateKey: dailyWorship.dateKey,
      fajr: dailyWorship.fajrDone,
      dhuhr: dailyWorship.dhuhrDone,
      asr: dailyWorship.asrDone,
      maghrib: dailyWorship.maghribDone,
      isha: dailyWorship.ishaDone,
      wird: dailyWorship.wirdPages,
    })
      .from(dailyWorship)
      .where(and(inArray(dailyWorship.userId, userIds), gte(dailyWorship.dateKey, sinceKey))),
  ]);

  for (const row of tasks) add(row.userId, row.dateKey);
  // Focus sessions carry an instant, so the Cairo day is decided here rather
  // than with a fixed offset — Egypt has observed DST since 2023.
  for (const row of focus) add(row.userId, cairoDateKey(row.completedAt));
  for (const row of worship) {
    const score = [row.fajr, row.dhuhr, row.asr, row.maghrib, row.isha].filter(Boolean).length + ((row.wird ?? 0) > 0 ? 1 : 0);
    if (score > 0) add(row.userId, row.dateKey);
  }
  return byUser;
}

export async function streakForUser(userId: number): Promise<number> {
  const byUser = await activeDaysByUser([userId]);
  return streakFromActiveDays(byUser.get(userId) ?? [], cairoDateKey());
}

// ---------------------------------------------------------------------------
// Linking
// ---------------------------------------------------------------------------

/**
 * Redeem a link token. Returns the reply to send, never throws for a bad token:
 * a student pasting a stale link should get a sentence, not a silent failure.
 */
async function redeemLinkToken(input: { token: string; telegramUserId: string; firstName: string }) {
  const db = await requireDb();
  const now = new Date();

  const row = (await db.select().from(telegramLinkTokens)
    .where(eq(telegramLinkTokens.token, input.token)).limit(1))[0];
  if (!row || !isLinkTokenUsable(row, now)) return TELEGRAM_REPLIES.badToken;

  const existing = (await db.select({ id: users.id }).from(users)
    .where(eq(users.telegramUserId, input.telegramUserId)).limit(1))[0];
  if (existing && existing.id !== row.userId) return TELEGRAM_REPLIES.alreadyLinkedElsewhere;

  // Spend the token in the same statement that checks it is unspent, so two
  // updates arriving together cannot both redeem it.
  const spent = await db.update(telegramLinkTokens)
    .set({ usedAt: now })
    .where(and(eq(telegramLinkTokens.id, row.id), isNull(telegramLinkTokens.usedAt)))
    .returning({ id: telegramLinkTokens.id });
  if (!spent.length) return TELEGRAM_REPLIES.badToken;

  await db.update(users)
    .set({ telegramUserId: input.telegramUserId, telegramLinkedAt: now })
    .where(eq(users.id, row.userId));

  return linkedMessage(input.firstName, appUrl());
}

export async function createLinkToken(userId: number, token: string) {
  const db = await requireDb();
  const expiresAt = new Date(Date.now() + TELEGRAM_LINK_TOKEN_TTL_MS);
  // Older unspent tokens for this account are retired, so a link that was
  // requested twice cannot be redeemed from the first email/screen later.
  await db.update(telegramLinkTokens).set({ usedAt: new Date() })
    .where(and(eq(telegramLinkTokens.userId, userId), isNull(telegramLinkTokens.usedAt)));
  await db.insert(telegramLinkTokens).values({ userId, token, expiresAt });
  return { token, expiresAt };
}

export async function getTelegramStatus(userId: number) {
  const db = await getDb();
  if (!db) return { linked: false, linkedAt: null as Date | null, weeklyReport: true };
  const row = (await db.select({
    telegramUserId: users.telegramUserId,
    telegramLinkedAt: users.telegramLinkedAt,
    weeklyReportEnabled: users.weeklyReportEnabled,
  }).from(users).where(eq(users.id, userId)).limit(1))[0];
  return {
    linked: Boolean(row?.telegramUserId),
    linkedAt: row?.telegramLinkedAt ?? null,
    weeklyReport: row?.weeklyReportEnabled ?? true,
  };
}

export async function setWeeklyReportEnabled(userId: number, enabled: boolean) {
  const db = await requireDb();
  await db.update(users).set({ weeklyReportEnabled: enabled }).where(eq(users.id, userId));
  return { weeklyReport: enabled };
}

export async function unlinkTelegram(userId: number) {
  const db = await requireDb();
  await db.update(users)
    .set({ telegramUserId: null, telegramLinkedAt: null })
    .where(eq(users.id, userId));
  return { linked: false };
}

// ---------------------------------------------------------------------------
// Update handling
// ---------------------------------------------------------------------------

export type TelegramUpdate = {
  message?: {
    message_id?: number;
    text?: string;
    chat?: { id: number | string; type?: string };
    from?: { id: number | string; first_name?: string };
  };
};

/**
 * Handle one update. Always resolves: an unhandled rejection inside a webhook
 * makes Telegram retry the same update, and a retried /start would burn a
 * second token.
 */
export async function handleUpdate(update: TelegramUpdate): Promise<void> {
  const message = update.message;
  if (!message?.chat || !message.from) return;

  const parsed = parseCommand(message.text);
  if (!parsed) return;

  const chatId = message.chat.id;
  const telegramUserId = String(message.from.id);
  const firstName = message.from.first_name ?? "";
  const url = appUrl();

  try {
    if (parsed.command === "start") {
      // Linking happens in private chat only. Honouring /start <token> in a
      // group would put a live credential in the group's scrollback.
      if (message.chat.type && message.chat.type !== "private") {
        await sendMessage({ chatId, text: "ابعتلي /start في محادثة خاصة عشان نربط حسابك." });
        return;
      }
      if (!parsed.payload || !isTelegramLinkToken(parsed.payload)) {
        const prompt = linkPromptMessage(url);
        await sendMessage({ chatId, text: prompt.text, buttons: prompt.buttons });
        return;
      }
      const reply = await redeemLinkToken({ token: parsed.payload, telegramUserId, firstName });
      if (typeof reply === "string") {
        await sendMessage({ chatId, text: reply });
      } else {
        await sendMessage({ chatId, text: reply.text, buttons: reply.buttons });
      }
      return;
    }

    if (parsed.command === "me") {
      const db = await requireDb();
      const user = (await db.select({ id: users.id, name: users.name }).from(users)
        .where(eq(users.telegramUserId, telegramUserId)).limit(1))[0];
      if (!user) {
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.notLinked });
        return;
      }
      const streak = await streakForUser(user.id);
      const reply = meMessage({ name: user.name, streak, appUrl: url });
      await sendMessage({ chatId, text: reply.text, buttons: reply.buttons });
      return;
    }

    // Only answer an unknown command in private chat: replying to every stray
    // slash-word in a group makes the bot a nuisance.
    if (!message.chat.type || message.chat.type === "private") {
      await sendMessage({ chatId, text: TELEGRAM_REPLIES.unknownCommand });
    }
  } catch (error) {
    console.error("[Telegram] update handling failed", error);
    // Swallowed on purpose: returning 200 stops Telegram redelivering.
  }
}

// ---------------------------------------------------------------------------
// Broadcasts (called by Vercel Cron, not by a timer in this process)
// ---------------------------------------------------------------------------

export async function sendDailyMessage() {
  const chatId = telegramGroupChatId();
  if (!chatId) return { sent: false, reason: "no_group_chat_id" as const };
  const message = dailyMessage({ dateKey: cairoDateKey(), appUrl: appUrl() });
  await sendMessage({ chatId, text: message.text, buttons: message.buttons });
  return { sent: true as const };
}

export async function sendWeeklyLeaderboard() {
  const chatId = telegramGroupChatId();
  if (!chatId) return { sent: false, reason: "no_group_chat_id" as const };
  const db = await requireDb();

  // Only linked accounts. Linking is the consent: the settings screen states
  // that a linked account can appear in the group leaderboard, and FR-ROM-17
  // keeps individual scores private everywhere that consent was not given.
  const linked = await db.select({ id: users.id, name: users.name })
    .from(users).where(isNotNull(users.telegramUserId));
  if (!linked.length) return { sent: false, reason: "no_linked_users" as const };

  const byUser = await activeDaysByUser(linked.map((row) => row.id));
  const todayKey = cairoDateKey();
  const entries: LeaderboardEntry[] = linked
    .map((row) => ({ name: row.name, streak: streakFromActiveDays(byUser.get(row.id) ?? [], todayKey) }))
    .sort((left, right) => right.streak - left.streak);

  const message = weeklyLeaderboardMessage({ entries, appUrl: appUrl() });
  // Nothing worth posting beats an empty podium.
  if (!message) return { sent: false, reason: "no_streaks" as const };
  await sendMessage({ chatId, text: message.text, buttons: message.buttons });
  return { sent: true as const, ranked: Math.min(entries.filter((e) => e.streak > 0).length, 5) };
}

/**
 * Feature 8: the personal weekly report, one direct message per student.
 *
 * Over Telegram rather than SMTP. FEATURES.md lists SMTP as out of operational
 * scope, and registration here never verifies an address — mailing unverified
 * addresses is the documented reason FR-NTF-03 was deferred. The bot is a free
 * channel the student explicitly linked.
 *
 * Sent sequentially and never in parallel: Telegram rate-limits a bot at about
 * 30 messages a second, and a Promise.all over a cohort would trip it and lose
 * the tail of the list silently.
 */
export async function sendWeeklyReports() {
  const db = await requireDb();
  const recipients = await db.select({ id: users.id, name: users.name, chatId: users.telegramUserId })
    .from(users)
    .where(and(isNotNull(users.telegramUserId), eq(users.weeklyReportEnabled, true)));
  if (!recipients.length) return { sent: 0, skipped: 0, reason: "no_recipients" as const };

  const ids = recipients.map((row) => row.id);
  const byUser = await activeDaysByUser(ids);
  const since = new Date(Date.now() - 7 * 86_400_000);
  const sinceKey = cairoDateKey(since);
  const todayKey = cairoDateKey();

  const [tasks, focus, worship, memberships] = await Promise.all([
    db.select({ userId: dailyTasks.userId }).from(dailyTasks)
      .where(and(inArray(dailyTasks.userId, ids), eq(dailyTasks.isDone, true), gte(dailyTasks.dateKey, sinceKey))),
    db.select({ userId: focusSessions.userId, minutes: focusSessions.durationMinutes, completedAt: focusSessions.completedAt })
      .from(focusSessions)
      .where(and(inArray(focusSessions.userId, ids), gte(focusSessions.completedAt, since))),
    db.select({ userId: dailyWorship.userId, dateKey: dailyWorship.dateKey }).from(dailyWorship)
      .where(and(inArray(dailyWorship.userId, ids), gte(dailyWorship.dateKey, sinceKey))),
    db.select({ userId: studyRoomMembers.userId, title: studyRooms.title })
      .from(studyRoomMembers)
      .innerJoin(studyRooms, eq(studyRoomMembers.roomId, studyRooms.id))
      .where(inArray(studyRoomMembers.userId, ids)),
  ]);

  const url = appUrl();
  let sent = 0;
  let skipped = 0;

  for (const person of recipients) {
    const focusThisWeek = focus.filter((row) => row.userId === person.id && cairoDateKey(row.completedAt) >= sinceKey);
    const worshipDays = new Set(worship.filter((row) => row.userId === person.id).map((row) => row.dateKey));
    const focusDays = new Set(focusThisWeek.map((row) => cairoDateKey(row.completedAt)));
    // A rhythm day is both, same as the north star — not a second definition.
    let rhythmDays = 0;
    focusDays.forEach((day) => { if (worshipDays.has(day)) rhythmDays += 1; });

    const stats: WeeklyStats = {
      name: person.name,
      tasksCompleted: tasks.filter((row) => row.userId === person.id).length,
      studyHours: Math.round((focusThisWeek.reduce((sum, row) => sum + row.minutes, 0) / 60) * 10) / 10,
      streak: streakFromActiveDays(byUser.get(person.id) ?? [], todayKey),
      rhythmDays,
      topRoom: memberships.find((row) => row.userId === person.id)?.title ?? null,
    };

    const message = weeklyReportMessage({ stats, appUrl: url });
    // A quiet week gets silence, not a report of zeroes.
    if (!message || !person.chatId) { skipped += 1; continue; }
    try {
      await sendMessage({ chatId: person.chatId, text: message.text, buttons: message.buttons });
      sent += 1;
    } catch (error) {
      // One blocked chat must not stop the rest of the cohort.
      console.error("[Telegram] weekly report failed for a recipient", error);
      skipped += 1;
    }
  }
  return { sent, skipped };
}
