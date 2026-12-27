// Telegram bot behaviour: handling an update, and the two broadcasts.
//
// There is no long-running process here and no node-cron. This app is deployed
// as a Vercel serverless function (see server.ts — it exports the express app
// and never calls listen), so nothing is alive at 07:00 to fire a timer. The
// schedule lives in vercel.json as a Vercel Cron entry, which calls the two
// endpoints in routes.ts. That is the same shape the project already uses for
// /api/scheduled/reminders.
import { and, eq, gte, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";

import { getDb } from "../db.js";
import {
  academicProfiles,
  dailyTasks,
  dailyWorship,
  examEntries,
  flashcardCards,
  flashcardDecks,
  focusSessions,
  studyRoomMembers,
  universitySchedule,
  studyRooms,
  telegramLinkTokens,
  users,
} from "../../drizzle/schema.js";
import { cairoDateKey } from "../../shared/roomCohort.js";
import { daysUntil } from "../../shared/studyPlan.js";
import {
  dailyMessage,
  isLinkTokenUsable,
  isTelegramLinkToken,
  linkedMessage,
  linkPromptMessage,
  meMessage,
  nextUpMessage,
  parseCommand,
  resolveTelegramTarget,
  roomLinkedMessage,
  streakFromActiveDays,
  TELEGRAM_LINK_TOKEN_TTL_MS,
  TELEGRAM_REPLIES,
  todaySummaryMessage,
  weeklyLeaderboardMessage,
  weeklyReportMessage,
  type LeaderboardEntry,
  type TelegramDeliveryMode,
  type TelegramMessage,
  type TelegramRoomApproval,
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
  if (row.roomId !== null) return TELEGRAM_REPLIES.roomTokenInPrivate;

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

async function redeemRoomLinkToken(input: { token: string; chatId: string | number }) {
  const db = await requireDb();
  const now = new Date();

  const row = (await db.select().from(telegramLinkTokens)
    .where(eq(telegramLinkTokens.token, input.token)).limit(1))[0];
  if (!row || !isLinkTokenUsable(row, now) || row.roomId === null) {
    return TELEGRAM_REPLIES.badRoomToken;
  }

  const room = (await db.select({ id: studyRooms.id, title: studyRooms.title })
    .from(studyRooms).where(eq(studyRooms.id, row.roomId)).limit(1))[0];
  if (!room) return TELEGRAM_REPLIES.badRoomToken;

  const spent = await db.update(telegramLinkTokens)
    .set({ usedAt: now })
    .where(and(eq(telegramLinkTokens.id, row.id), isNull(telegramLinkTokens.usedAt)))
    .returning({ id: telegramLinkTokens.id });
  if (!spent.length) return TELEGRAM_REPLIES.badRoomToken;

  await db.update(studyRooms)
    .set({ telegramChatId: String(input.chatId), telegramLinkedAt: now })
    .where(eq(studyRooms.id, room.id));

  return roomLinkedMessage({ roomTitle: room.title, roomId: room.id, appUrl: appUrl() });
}

export async function createLinkToken(userId: number, token: string) {
  const db = await requireDb();
  const expiresAt = new Date(Date.now() + TELEGRAM_LINK_TOKEN_TTL_MS);
  // Older unspent personal tokens for this account are retired, so a link
  // requested twice cannot be redeemed from the older screen later.
  await db.update(telegramLinkTokens).set({ usedAt: new Date() })
    .where(and(eq(telegramLinkTokens.userId, userId), isNull(telegramLinkTokens.roomId), isNull(telegramLinkTokens.usedAt)));
  await db.insert(telegramLinkTokens).values({ userId, roomId: null, token, expiresAt });
  return { token, expiresAt };
}

async function assertRoomLeader(userId: number, roomId: number) {
  const db = await requireDb();
  const membership = (await db.select({ role: studyRoomMembers.role })
    .from(studyRoomMembers)
    .where(and(eq(studyRoomMembers.userId, userId), eq(studyRoomMembers.roomId, roomId)))
    .limit(1))[0];
  if (!membership || (membership.role !== "owner" && membership.role !== "leader")) {
    throw new Error("Room leader authorization required");
  }
}

export async function createRoomLinkToken(userId: number, roomId: number, token: string) {
  await assertRoomLeader(userId, roomId);
  const db = await requireDb();
  const expiresAt = new Date(Date.now() + TELEGRAM_LINK_TOKEN_TTL_MS);
  await db.update(telegramLinkTokens).set({ usedAt: new Date() })
    .where(and(eq(telegramLinkTokens.roomId, roomId), isNull(telegramLinkTokens.usedAt)));
  await db.insert(telegramLinkTokens).values({ userId, roomId, token, expiresAt });
  return { token, expiresAt };
}

export async function getRoomTelegramStatus(userId: number, roomId: number) {
  const db = await getDb();
  if (!db) return { linked: false, linkedAt: null as Date | null };
  const membership = (await db.select({ id: studyRoomMembers.id })
    .from(studyRoomMembers)
    .where(and(eq(studyRoomMembers.userId, userId), eq(studyRoomMembers.roomId, roomId)))
    .limit(1))[0];
  if (!membership) throw new Error("Study room not found");
  const room = (await db.select({
    telegramChatId: studyRooms.telegramChatId,
    telegramLinkedAt: studyRooms.telegramLinkedAt,
  }).from(studyRooms).where(eq(studyRooms.id, roomId)).limit(1))[0];
  return {
    linked: Boolean(room?.telegramChatId),
    linkedAt: room?.telegramLinkedAt ?? null,
  };
}

export async function unlinkRoomTelegram(userId: number, roomId: number) {
  await assertRoomLeader(userId, roomId);
  const db = await requireDb();
  await db.update(studyRooms)
    .set({ telegramChatId: null, telegramLinkedAt: null })
    .where(eq(studyRooms.id, roomId));
  return { linked: false };
}

/**
 * Best-effort notification to a room's own Telegram group. Never throws so a
 * blocked bot or deleted group never breaks a room action.
 */
export async function notifyRoomTelegram(roomId: number, message: TelegramMessage): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) return false;
    const room = (await db.select({ telegramChatId: studyRooms.telegramChatId })
      .from(studyRooms).where(eq(studyRooms.id, roomId)).limit(1))[0];
    if (!room?.telegramChatId) return false;
    await sendMessage({ chatId: room.telegramChatId, text: message.text, buttons: message.buttons });
    return true;
  } catch (error) {
    console.error("[Telegram] room notification failed", error);
    return false;
  }
}

export async function getTelegramStatus(userId: number) {
  const db = await getDb();
  if (!db) {
    return {
      linked: false,
      linkedAt: null as Date | null,
      dailyMessage: true,
      weeklyReport: true,
      deliveryMode: "bot" as TelegramDeliveryMode,
      targetRoomId: null as number | null,
      targetRoomTitle: null as string | null,
      roomApproval: "none" as TelegramRoomApproval,
      rooms: [] as Array<{ id: number; title: string; role: string; telegramLinked: boolean }>,
    };
  }
  const [row, memberships] = await Promise.all([
    db.select({
      telegramUserId: users.telegramUserId,
      telegramLinkedAt: users.telegramLinkedAt,
      dailyMessageEnabled: users.dailyMessageEnabled,
      weeklyReportEnabled: users.weeklyReportEnabled,
      telegramDeliveryMode: users.telegramDeliveryMode,
      telegramTargetRoomId: users.telegramTargetRoomId,
      telegramRoomApproval: users.telegramRoomApproval,
    }).from(users).where(eq(users.id, userId)).limit(1).then((r) => r[0]),
    db.select({
      id: studyRooms.id,
      title: studyRooms.title,
      role: studyRoomMembers.role,
      telegramChatId: studyRooms.telegramChatId,
    })
      .from(studyRoomMembers)
      .innerJoin(studyRooms, eq(studyRoomMembers.roomId, studyRooms.id))
      .where(eq(studyRoomMembers.userId, userId)),
  ]);
  const targetRoomId = row?.telegramTargetRoomId ?? null;
  const targetRoomTitle = targetRoomId
    ? memberships.find((room) => room.id === targetRoomId)?.title ?? null
    : null;
  return {
    linked: Boolean(row?.telegramUserId),
    linkedAt: row?.telegramLinkedAt ?? null,
    dailyMessage: row?.dailyMessageEnabled ?? true,
    weeklyReport: row?.weeklyReportEnabled ?? true,
    deliveryMode: (row?.telegramDeliveryMode ?? "bot") as TelegramDeliveryMode,
    targetRoomId,
    targetRoomTitle,
    roomApproval: (row?.telegramRoomApproval ?? "none") as TelegramRoomApproval,
    rooms: memberships.map((room) => ({
      id: room.id,
      title: room.title,
      role: room.role,
      telegramLinked: Boolean(room.telegramChatId),
    })),
  };
}

export async function setTelegramDeliveryMode(input: {
  userId: number;
  mode: TelegramDeliveryMode;
  roomId?: number | null;
}) {
  const db = await requireDb();
  if (input.mode !== "room") {
    await db.update(users).set({
      telegramDeliveryMode: input.mode,
      telegramTargetRoomId: null,
      telegramRoomApproval: "none",
    }).where(eq(users.id, input.userId));
    return { deliveryMode: input.mode, targetRoomId: null, roomApproval: "none" as TelegramRoomApproval };
  }

  if (!input.roomId) throw new Error("اختر الغرفة أولًا");
  const membership = (await db.select({ role: studyRoomMembers.role })
    .from(studyRoomMembers)
    .where(and(eq(studyRoomMembers.userId, input.userId), eq(studyRoomMembers.roomId, input.roomId)))
    .limit(1))[0];
  if (!membership) throw new Error("لا يمكنك اختيار غرفة لست عضوًا فيها");

  // Room owner/leader self-approves immediately; members wait for approval.
  const isLeader = membership.role === "owner" || membership.role === "leader";
  const nextApproval: TelegramRoomApproval = isLeader ? "approved" : "pending";

  await db.update(users).set({
    telegramDeliveryMode: "room",
    telegramTargetRoomId: input.roomId,
    telegramRoomApproval: nextApproval,
  }).where(eq(users.id, input.userId));

  return { deliveryMode: "room" as const, targetRoomId: input.roomId, roomApproval: nextApproval };
}

export async function listRoomTelegramRequests(userId: number, roomId: number) {
  await assertRoomLeader(userId, roomId);
  const db = await requireDb();
  return db.select({
    userId: users.id,
    name: users.name,
    status: users.telegramRoomApproval,
  })
    .from(users)
    .where(and(
      eq(users.telegramDeliveryMode, "room"),
      eq(users.telegramTargetRoomId, roomId),
      inArray(users.telegramRoomApproval, ["pending", "approved"])
    ));
}

export async function decideRoomTelegramRequest(input: {
  actorUserId: number;
  roomId: number;
  targetUserId: number;
  approve: boolean;
}) {
  await assertRoomLeader(input.actorUserId, input.roomId);
  const db = await requireDb();
  const target = (await db.select({
    id: users.id,
    telegramTargetRoomId: users.telegramTargetRoomId,
  }).from(users).where(eq(users.id, input.targetUserId)).limit(1))[0];
  if (!target || target.telegramTargetRoomId !== input.roomId) {
    throw new Error("لا يوجد طلب مرتبط بهذه الغرفة");
  }
  const nextStatus: TelegramRoomApproval = input.approve ? "approved" : "rejected";
  await db.update(users)
    .set({ telegramRoomApproval: nextStatus })
    .where(eq(users.id, input.targetUserId));
  return { userId: input.targetUserId, status: nextStatus };
}

export async function setDailyMessageEnabled(userId: number, enabled: boolean) {
  const db = await requireDb();
  await db.update(users).set({ dailyMessageEnabled: enabled }).where(eq(users.id, userId));
  return { dailyMessage: enabled };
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

  const isGroup = message.chat.type === "group" || message.chat.type === "supergroup";

  try {
    if (parsed.command === "linkroom") {
      if (!isGroup) {
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.roomTokenInPrivate });
        return;
      }
      if (!parsed.payload || !isTelegramLinkToken(parsed.payload)) {
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.badRoomToken });
        return;
      }
      const reply = await redeemRoomLinkToken({ token: parsed.payload, chatId });
      if (typeof reply === "string") {
        await sendMessage({ chatId, text: reply });
      } else {
        await sendMessage({ chatId, text: reply.text, buttons: reply.buttons });
      }
      return;
    }

    if (parsed.command === "unlinkroom") {
      if (!isGroup) {
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.roomNotLinked });
        return;
      }
      const db = await requireDb();
      const room = (await db.select({ id: studyRooms.id })
        .from(studyRooms).where(eq(studyRooms.telegramChatId, String(chatId))).limit(1))[0];
      if (!room) {
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.roomNotLinked });
        return;
      }
      const sender = (await db.select({ id: users.id }).from(users)
        .where(eq(users.telegramUserId, telegramUserId)).limit(1))[0];
      const member = sender
        ? (await db.select({ role: studyRoomMembers.role }).from(studyRoomMembers)
            .where(and(eq(studyRoomMembers.userId, sender.id), eq(studyRoomMembers.roomId, room.id))).limit(1))[0]
        : undefined;
      if (!member || (member.role !== "owner" && member.role !== "leader")) {
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.roomUnlinkForbidden });
        return;
      }
      await db.update(studyRooms)
        .set({ telegramChatId: null, telegramLinkedAt: null })
        .where(eq(studyRooms.id, room.id));
      await sendMessage({ chatId, text: TELEGRAM_REPLIES.roomUnlinked });
      return;
    }

    if (parsed.command === "start") {
      if (isGroup) {
        // Telegram's ?startgroup=<token> deep link delivers /start@bot <token>
        // inside the group. Only room tokens are ever accepted in a group;
        // personal account tokens stay strictly private-chat only.
        if (parsed.payload && isTelegramLinkToken(parsed.payload)) {
          const reply = await redeemRoomLinkToken({ token: parsed.payload, chatId });
          if (typeof reply === "string") {
            await sendMessage({ chatId, text: TELEGRAM_REPLIES.personalTokenInGroup });
          } else {
            await sendMessage({ chatId, text: reply.text, buttons: reply.buttons });
          }
          return;
        }
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.personalTokenInGroup });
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

    if (parsed.command === "today") {
      const db = await requireDb();
      const user = (await db.select({ id: users.id, name: users.name }).from(users)
        .where(eq(users.telegramUserId, telegramUserId)).limit(1))[0];
      if (!user) {
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.notLinked });
        return;
      }
      const todayKey = cairoDateKey();
      const [tasks, dueRows, streak] = await Promise.all([
        db.select({ title: dailyTasks.title })
          .from(dailyTasks)
          .where(and(eq(dailyTasks.userId, user.id), eq(dailyTasks.dateKey, todayKey), eq(dailyTasks.isDone, false))),
        db.select({ total: sql<number>`count(*)::int` })
          .from(flashcardCards)
          .innerJoin(flashcardDecks, eq(flashcardCards.deckId, flashcardDecks.id))
          .where(and(eq(flashcardDecks.userId, user.id), lte(flashcardCards.nextReviewAt, sql`now()`))),
        streakForUser(user.id),
      ]);
      const reply = todaySummaryMessage({
        name: user.name,
        pendingTasks: tasks.map((t) => t.title),
        dueFlashcards: dueRows[0]?.total ?? 0,
        streak,
        appUrl: url,
      });
      await sendMessage({ chatId, text: reply.text, buttons: reply.buttons });
      return;
    }

    if (parsed.command === "next") {
      const db = await requireDb();
      const user = (await db.select({ id: users.id }).from(users)
        .where(eq(users.telegramUserId, telegramUserId)).limit(1))[0];
      if (!user) {
        await sendMessage({ chatId, text: TELEGRAM_REPLIES.notLinked });
        return;
      }
      const todayKey = cairoDateKey();
      const weekday = new Date(`${todayKey}T12:00:00Z`).getUTCDay();
      const [slots, exams] = await Promise.all([
        db.select({ subject: universitySchedule.subject, startTime: universitySchedule.startTime })
          .from(universitySchedule)
          .where(and(eq(universitySchedule.userId, user.id), eq(universitySchedule.dayOfWeek, weekday))),
        db.select({ subject: examEntries.subject, examDate: examEntries.examDate })
          .from(examEntries)
          .where(eq(examEntries.userId, user.id)),
      ]);
      const classesToday = [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));
      const nextExam = exams
        .map((e) => ({ subject: e.subject, daysRemaining: daysUntil(e.examDate, todayKey) }))
        .filter((e) => e.daysRemaining >= 0)
        .sort((a, b) => a.daysRemaining - b.daysRemaining)[0] ?? null;
      const reply = nextUpMessage({ classesToday, nextExam, appUrl: url });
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

/**
 * Sends the daily morning message PRIVATELY to each student who linked their
 * personal Telegram account and kept `dailyMessageEnabled` on.
 *
 * No longer posts to the community group chat by default — set
 * `TELEGRAM_DAILY_TO_GROUP=true` only if you explicitly want a community broadcast.
 */
export async function sendDailyMessage() {
  const db = await requireDb();
  const todayKey = cairoDateKey();
  const url = appUrl();
  const genericMessage = dailyMessage({ dateKey: todayKey, appUrl: url });

  const recipients = await db.select({
    id: users.id,
    name: users.name,
    telegramUserId: users.telegramUserId,
    mode: users.telegramDeliveryMode,
    roomApproval: users.telegramRoomApproval,
    targetRoomId: users.telegramTargetRoomId,
  })
    .from(users)
    .where(eq(users.dailyMessageEnabled, true));

  const targetRoomIds = Array.from(new Set(
    recipients
      .filter((r) => r.mode === "room" && r.roomApproval === "approved" && r.targetRoomId)
      .map((r) => r.targetRoomId!)
  ));
  const roomChatMap = new Map<number, string>();
  if (targetRoomIds.length) {
    const rooms = await db.select({ id: studyRooms.id, chatId: studyRooms.telegramChatId })
      .from(studyRooms).where(inArray(studyRooms.id, targetRoomIds));
    for (const room of rooms) {
      if (room.chatId) roomChatMap.set(room.id, room.chatId);
    }
  }

  // Batch-load active days, due SM-2 flashcards, and upcoming exams (7/3/1/0 days)
  // for personal-DM recipients so each morning nudge is personal without N round trips.
  const personalIds = recipients
    .filter((r) => (r.mode ?? "bot") === "bot" && r.telegramUserId)
    .map((r) => r.id);
  const [activeByUser, dueRows, examRows] = personalIds.length
    ? await Promise.all([
        activeDaysByUser(personalIds),
        db.select({
          userId: flashcardDecks.userId,
          dueCount: sql<number>`count(*)::int`,
        })
          .from(flashcardCards)
          .innerJoin(flashcardDecks, eq(flashcardCards.deckId, flashcardDecks.id))
          .where(and(
            inArray(flashcardDecks.userId, personalIds),
            lte(flashcardCards.nextReviewAt, sql`now()`)
          ))
          .groupBy(flashcardDecks.userId),
        db.select({
          userId: examEntries.userId,
          subject: examEntries.subject,
          examDate: examEntries.examDate,
        })
          .from(examEntries)
          .where(inArray(examEntries.userId, personalIds)),
      ])
    : [new Map<number, Set<string>>(), [], []];

  const dueByUser = new Map(dueRows.map((row) => [row.userId, row.dueCount]));
  const examsByUser = new Map<number, Array<{ subject: string; daysRemaining: number }>>();
  for (const row of examRows) {
    const remaining = daysUntil(row.examDate, todayKey);
    if (remaining === 0 || remaining === 1 || remaining === 3 || remaining === 7) {
      const bucket = examsByUser.get(row.userId) ?? [];
      bucket.push({ subject: row.subject, daysRemaining: remaining });
      bucket.sort((a, b) => a.daysRemaining - b.daysRemaining);
      examsByUser.set(row.userId, bucket);
    }
  }

  let sent = 0;
  let skipped = 0;
  const sentRoomChats = new Set<string>();
  for (const recipient of recipients) {
    const roomChatId = recipient.targetRoomId ? roomChatMap.get(recipient.targetRoomId) ?? null : null;
    const target = resolveTelegramTarget({
      mode: (recipient.mode ?? "bot") as TelegramDeliveryMode,
      personalChatId: recipient.telegramUserId,
      roomApproval: (recipient.roomApproval ?? "none") as TelegramRoomApproval,
      roomChatId,
    });
    if (!target.chatId) { skipped += 1; continue; }
    // Avoid sending the same generic morning greeting repeatedly into one room group.
    if (target.channel === "room") {
      if (sentRoomChats.has(target.chatId)) continue;
      sentRoomChats.add(target.chatId);
    }
    const message =
      target.channel === "bot"
        ? dailyMessage({
            dateKey: todayKey,
            appUrl: url,
            firstName: recipient.name?.trim().split(/\s+/)[0] || null,
            streak: streakFromActiveDays(activeByUser.get(recipient.id) ?? [], todayKey),
            dueFlashcards: dueByUser.get(recipient.id) ?? 0,
            upcomingExams: examsByUser.get(recipient.id) ?? [],
          })
        : genericMessage;
    try {
      await sendMessage({ chatId: target.chatId, text: message.text, buttons: message.buttons });
      sent += 1;
    } catch (error) {
      console.error("[Telegram] daily message failed for a recipient", error);
      skipped += 1;
    }
  }

  let groupSent = false;
  if (process.env.TELEGRAM_DAILY_TO_GROUP === "true") {
    const groupChatId = telegramGroupChatId();
    if (groupChatId) {
      await sendMessage({ chatId: groupChatId, text: genericMessage.text, buttons: genericMessage.buttons });
      groupSent = true;
    }
  }

  return { sent: sent > 0 || groupSent, dmSent: sent, dmSkipped: skipped, groupSent };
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

  const [tasks, focus, worship, memberships, profiles] = await Promise.all([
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
    db.select({ userId: academicProfiles.userId, userCategory: academicProfiles.userCategory })
      .from(academicProfiles)
      .where(inArray(academicProfiles.userId, ids)),
  ]);
  const graduateIds = new Set(profiles.filter((row) => row.userCategory === "graduate").map((row) => row.userId));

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
      isGraduate: graduateIds.has(person.id),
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
