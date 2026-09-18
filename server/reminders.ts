import type { Request, Response } from "express";
import { parse as parseCookie } from "cookie";
import { COOKIE_NAME } from "../shared/const.js";
import {
  createReminderEvent,
  createAcademicReminderEvents,
  getNotificationPreferenceByScheduleUid,
  getUnreadReminderEvents,
  markReminderEventSeen,
  setNotificationScheduleUid,
} from "./db.js";
import { createHeartbeatJob, deleteHeartbeatJob, updateHeartbeatJob } from "./_core/heartbeat.js";
import { sdk } from "./_core/sdk.js";
import { getPrayerTimesByCity } from "./prayer.js";

const REMINDER_PATH = "/api/scheduled/reminders";

function timeInZone(date: Date, timezone: string) {
  const fields = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => fields.find((field) => field.type === type)?.value ?? "";
  return { time: `${part("hour")}:${part("minute")}`, date: `${part("year")}-${part("month")}-${part("day")}` };
}

function minutes(time: string) {
  const match = time.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function toClock(value: number) {
  const total = (value + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export async function syncUserReminderSchedule(input: {
  id: number;
  userId: number;
  focusEnabled: boolean;
  prayerEnabled: boolean;
  scheduleCronTaskUid: string | null;
}, sessionToken: string) {
  const enabled = input.focusEnabled || input.prayerEnabled;
  if (!enabled && input.scheduleCronTaskUid) {
    await deleteHeartbeatJob(input.scheduleCronTaskUid, sessionToken);
    await setNotificationScheduleUid(input.userId, null);
    return { configured: false, nextExecutionAt: null };
  }
  if (!enabled) return { configured: false, nextExecutionAt: null };

  const job = {
    name: `ajzakhana-reminders-${input.userId}`,
    cron: "0 * * * * *",
    path: REMINDER_PATH,
    payload: { preferenceId: input.id },
    description: "Personal Ajzakhana focus and prayer reminder check.",
  };

  if (input.scheduleCronTaskUid) {
    const updated = await updateHeartbeatJob(input.scheduleCronTaskUid, job, sessionToken);
    return { configured: true, nextExecutionAt: updated.nextExecutionAt ?? null };
  }

  const created = await createHeartbeatJob(job, sessionToken);
  await setNotificationScheduleUid(input.userId, created.taskUid);
  return { configured: true, nextExecutionAt: created.nextExecutionAt ?? null };
}

export async function processScheduledReminder(req: Request, res: Response) {
  try {
    const cronUser = await sdk.authenticateRequest(req);
    if (!cronUser.isCron || !cronUser.taskUid) return res.status(403).json({ error: "cron-only" });
    const preference = await getNotificationPreferenceByScheduleUid(cronUser.taskUid);
    if (!preference) return res.json({ ok: true, skipped: "orphan" });
    const now = new Date();
    const local = timeInZone(now, preference.timezone);

    if (preference.focusEnabled && preference.focusTime === local.time) {
      await createReminderEvent({
        userId: preference.userId,
        preferenceId: preference.id,
        kind: "focus",
        title: "حان وقت جلسة التركيز",
        content: "خذ نفسًا، افتح مهمتك الصغيرة، وابدأ جلستك بهدوء.",
        dedupeKey: `focus:${preference.id}:${local.date}:${local.time}`,
        scheduledFor: now,
      });
    }

    if (preference.prayerEnabled && preference.locationCity && preference.locationCountry) {
      const prayerData = await getPrayerTimesByCity(preference.locationCity, preference.locationCountry);
      const prayers = [
        ["Fajr", "الفجر"],
        ["Dhuhr", "الظهر"],
        ["Asr", "العصر"],
        ["Maghrib", "المغرب"],
        ["Isha", "العشاء"],
      ] as const;
      for (const [key, label] of prayers) {
        const prayerMinutes = minutes(prayerData.timings.find((entry) => entry.key === key)?.time ?? "");
        if (prayerMinutes === null || toClock(prayerMinutes - preference.prayerMinutesBefore) !== local.time) continue;
        await createReminderEvent({
          userId: preference.userId,
          preferenceId: preference.id,
          kind: "prayer",
          title: `اقترب وقت صلاة ${label}`,
          content: `باقي ${preference.prayerMinutesBefore} دقائق. خذ مساحة بسيطة للاستعداد.`,
          dedupeKey: `prayer:${preference.id}:${key}:${local.date}`,
          scheduledFor: now,
        });
      }
    }

    const academic = await createAcademicReminderEvents({ userId: preference.userId, preferenceId: preference.id, timezone: preference.timezone, now });
    return res.json({ ok: true, academicReminders: academic.created });
  } catch (error) {
    const detail = error instanceof Error ? { message: error.message, stack: error.stack } : { message: String(error) };
    return res.status(500).json({ error: detail, timestamp: new Date().toISOString() });
  }
}

export { getUnreadReminderEvents, markReminderEventSeen, parseCookie, COOKIE_NAME };
