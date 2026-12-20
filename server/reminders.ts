import type { Request, Response } from "express";
import { parse as parseCookie } from "cookie";
import { eq, inArray } from "drizzle-orm";
import { COOKIE_NAME } from "../shared/const.js";
import {
  evaluateDueReminders,
  formatTelegramReminderMessage,
  type PrayerTimingEntry,
} from "../shared/reminders.js";
import { notificationPreferences, studyRooms, users } from "../drizzle/schema.js";
import {
  createAcademicReminderEvents,
  createReminderEvent,
  getDb,
  getUnreadReminderEvents,
  markReminderEventSeen,
  setNotificationScheduleUid,
} from "./db.js";
import { getPrayerTimesByCity } from "./prayer.js";
import { appUrl, sendMessage, telegramBotToken, telegramWebhookSecret } from "./telegram/api.js";
import {
  resolveTelegramTarget,
  secretMatches,
  TELEGRAM_SECRET_HEADER,
  type TelegramDeliveryMode,
  type TelegramRoomApproval,
} from "../shared/telegram.js";

export type ReminderDispatchResult = {
  ok: true;
  checked: number;
  created: number;
  telegramSent: number;
  telegramSkipped: number;
};

/**
 * Shared authorization check for scheduled cron endpoints.
 * Accepts Vercel Cron (`Authorization: Bearer $CRON_SECRET`) or our own
 * `x-telegram-bot-api-secret-token` header. Fails closed when neither secret
 * is configured.
 */
export function isAuthorizedCronRequest(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const header = req.headers.authorization;
    if (typeof header === "string" && secretMatches(header.replace(/^Bearer\s+/i, ""), cronSecret)) {
      return true;
    }
  }
  const webhookSecret = telegramWebhookSecret();
  if (webhookSecret && secretMatches(req.headers[TELEGRAM_SECRET_HEADER], webhookSecret)) {
    return true;
  }
  return false;
}

/**
 * Syncs reminder delivery status for a user.
 *
 * The legacy provider's cron UID is cleared when present. Delivery now uses
 * Telegram (free, consented channel via `telegramUserId`) plus in-app
 * `reminder_events` rows when the scheduled endpoint runs.
 */
export async function syncUserReminderSchedule(
  input: {
    id: number;
    userId: number;
    focusEnabled: boolean;
    prayerEnabled: boolean;
    scheduleCronTaskUid: string | null;
  },
  _sessionToken: string
) {
  if (input.scheduleCronTaskUid) {
    await setNotificationScheduleUid(input.userId, null);
  }
  const db = await getDb();
  let telegramLinked = false;
  if (db) {
    const row = (
      await db
        .select({ telegramUserId: users.telegramUserId })
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1)
    )[0];
    telegramLinked = Boolean(row?.telegramUserId);
  }
  const botReady = Boolean(telegramBotToken());
  return {
    configured: telegramLinked && botReady,
    channel: telegramLinked && botReady ? ("telegram" as const) : ("in_app" as const),
    telegramLinked,
    nextExecutionAt: null,
  };
}

/**
 * Evaluates due focus, prayer and academic reminders for all users with saved
 * notification preferences.
 *
 * Each reminder is written to `reminder_events` with `onConflictDoNothing` on
 * `dedupeKey`; only newly inserted rows are forwarded to Telegram, so running
 * this endpoint repeatedly (e.g. every 5 minutes from a free external cron)
 * never sends duplicates. Messages are sent sequentially to stay comfortably
 * below Telegram's rate limit.
 */
export async function processDueReminders(options?: {
  now?: Date;
  windowMinutes?: number;
  includeTimeBased?: boolean;
}): Promise<ReminderDispatchResult> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  const now = options?.now ?? new Date();
  const windowMinutes = Math.max(1, Math.min(60, Math.floor(options?.windowMinutes ?? 10)));
  const includeTimeBased = options?.includeTimeBased !== false;
  const botReady = Boolean(telegramBotToken());
  const url = appUrl();

  const rows = await db
    .select({
      preference: notificationPreferences,
      userName: users.name,
      telegramUserId: users.telegramUserId,
      deliveryMode: users.telegramDeliveryMode,
      targetRoomId: users.telegramTargetRoomId,
      roomApproval: users.telegramRoomApproval,
    })
    .from(notificationPreferences)
    .innerJoin(users, eq(notificationPreferences.userId, users.id));

  const targetRoomIds = Array.from(
    new Set(
      rows
        .filter((r) => r.deliveryMode === "room" && r.roomApproval === "approved" && r.targetRoomId)
        .map((r) => r.targetRoomId!)
    )
  );
  const roomChatMap = new Map<number, string>();
  if (targetRoomIds.length) {
    const rooms = await db
      .select({ id: studyRooms.id, chatId: studyRooms.telegramChatId })
      .from(studyRooms)
      .where(inArray(studyRooms.id, targetRoomIds));
    for (const room of rooms) {
      if (room.chatId) roomChatMap.set(room.id, room.chatId);
    }
  }

  const prayerCache = new Map<string, PrayerTimingEntry[] | null>();
  let created = 0;
  let telegramSent = 0;
  let telegramSkipped = 0;

  const deliverTelegram = async (
    chatId: string | null,
    event: { kind: string; title: string; content: string },
    labelForGroup?: string | null
  ) => {
    if (!chatId || !botReady) {
      telegramSkipped += 1;
      return;
    }
    try {
      const title = labelForGroup ? `${event.title} (${labelForGroup})` : event.title;
      const msg = formatTelegramReminderMessage({
        kind: event.kind,
        title,
        content: event.content,
        appUrl: url,
      });
      await sendMessage({ chatId, text: msg.text, buttons: msg.buttons });
      telegramSent += 1;
    } catch (error) {
      // One blocked or unreachable chat must not stop the rest of the batch.
      console.error("[Reminders] Telegram delivery failed", error);
      telegramSkipped += 1;
    }
  };

  for (const { preference, userName, telegramUserId, deliveryMode, targetRoomId, roomApproval } of rows) {
    const targetRoomChatId = targetRoomId ? roomChatMap.get(targetRoomId) ?? null : null;
    const routed = resolveTelegramTarget({
      mode: (deliveryMode ?? "bot") as TelegramDeliveryMode,
      personalChatId: telegramUserId,
      roomApproval: (roomApproval ?? "none") as TelegramRoomApproval,
      roomChatId: targetRoomChatId,
    });
    const firstName = userName?.trim().split(/\s+/)[0] || null;
    const groupLabel = routed.channel === "room" ? firstName : null;
    try {
      let prayerTimings: PrayerTimingEntry[] | null = null;
      if (
        includeTimeBased &&
        preference.prayerEnabled &&
        preference.locationCity?.trim() &&
        preference.locationCountry?.trim()
      ) {
        const cityKey = `${preference.locationCity.trim().toLowerCase()}|${preference.locationCountry.trim().toLowerCase()}`;
        if (!prayerCache.has(cityKey)) {
          try {
            const data = await getPrayerTimesByCity(
              preference.locationCity,
              preference.locationCountry
            );
            prayerCache.set(cityKey, data.timings);
          } catch (error) {
            console.warn("[Reminders] Prayer times lookup failed", error);
            prayerCache.set(cityKey, null);
          }
        }
        prayerTimings = prayerCache.get(cityKey) ?? null;
      }

      if (includeTimeBased) {
        const candidates = evaluateDueReminders({
          preference,
          prayerTimings,
          now,
          windowMinutes,
        });
        for (const candidate of candidates) {
          const inserted = await createReminderEvent({
            userId: preference.userId,
            preferenceId: preference.id,
            kind: candidate.kind,
            title: candidate.title,
            content: candidate.content,
            dedupeKey: candidate.dedupeKey,
            scheduledFor: candidate.scheduledFor,
          });
          if (!inserted) continue;
          created += 1;
          await deliverTelegram(routed.chatId, candidate, groupLabel);
        }
      }

      const academic = await createAcademicReminderEvents({
        userId: preference.userId,
        preferenceId: preference.id,
        timezone: preference.timezone,
        now,
      });
      created += academic.created;
      for (const event of academic.events) {
        // Room-scoped alerts go to the room's own Telegram group when linked;
        // personal exam reminders follow the student's chosen delivery mode.
        const useRoomAlertGroup =
          event.kind === "capstone_overdue" && Boolean(event.roomTelegramChatId);
        const targetChatId = useRoomAlertGroup
          ? event.roomTelegramChatId ?? null
          : routed.chatId;
        await deliverTelegram(targetChatId, event, useRoomAlertGroup ? null : groupLabel);
      }
    } catch (error) {
      console.error(`[Reminders] Processing failed for user ${preference.userId}`, error);
    }
  }

  return {
    ok: true,
    checked: rows.length,
    created,
    telegramSent,
    telegramSkipped,
  };
}

/**
 * HTTP handler for GET/POST `/api/scheduled/reminders`.
 *
 * Protected by the same `CRON_SECRET` / `x-telegram-bot-api-secret-token`
 * check as the Telegram cron endpoints. Accepts optional `?window=<minutes>`
 * (default 10, clamped 1..60) and `?academicOnly=1` for daily sweeps.
 */
export async function processScheduledReminder(req: Request, res: Response) {
  if (!isAuthorizedCronRequest(req)) {
    return res.sendStatus(403);
  }
  const rawWindow = Number(req.query.window);
  const windowMinutes = Number.isFinite(rawWindow) && rawWindow > 0 ? rawWindow : 10;
  const includeTimeBased = req.query.academicOnly !== "1" && req.query.academicOnly !== "true";
  try {
    const result = await processDueReminders({ windowMinutes, includeTimeBased });
    return res.json(result);
  } catch (error) {
    console.error("[Reminders] Scheduled run failed", error);
    return res.status(500).json({ ok: false, error: "reminder_dispatch_failed" });
  }
}

export { getUnreadReminderEvents, markReminderEventSeen, parseCookie, COOKIE_NAME };
