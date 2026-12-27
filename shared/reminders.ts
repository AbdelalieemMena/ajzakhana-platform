// Pure reminder scheduling and Telegram formatting logic.
//
// Kept free of database and network code so CI verifies window matching,
// midnight wrap-around, deduplication keys and Markdown escaping directly.
import { escapeMarkdown, type TelegramMessage } from "./telegram.js";

export type ReminderKind =
  | "focus"
  | "prayer"
  | "prayer_adhan"
  | "exam_upcoming"
  | "capstone_overdue";

export type ReminderCandidate = {
  kind: ReminderKind;
  title: string;
  content: string;
  dedupeKey: string;
  scheduledFor: Date;
};

export type PrayerTimingEntry = {
  key: string;
  label: string;
  time: string;
};

export type ReminderPreferenceInput = {
  id: number;
  userId: number;
  focusEnabled: boolean;
  focusTime: string | null;
  prayerEnabled: boolean;
  prayerMinutesBefore: number;
  locationCity: string | null;
  locationCountry: string | null;
  timezone: string;
};

const PRAYER_NAMES: ReadonlyArray<readonly [string, string]> = [
  ["Fajr", "الفجر"],
  ["Dhuhr", "الظهر"],
  ["Asr", "العصر"],
  ["Maghrib", "المغرب"],
  ["Isha", "العشاء"],
];

export function timeInZone(date: Date, timezone: string): {
  time: string;
  date: string;
  minutesOfDay: number;
} {
  let safeZone = timezone;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: timezone });
  } catch {
    safeZone = "Africa/Cairo";
  }
  const fields = new Intl.DateTimeFormat("en-GB", {
    timeZone: safeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    fields.find((field) => field.type === type)?.value ?? "";
  const hour = Number(part("hour"));
  const minute = Number(part("minute"));
  return {
    time: `${part("hour")}:${part("minute")}`,
    date: `${part("year")}-${part("month")}-${part("day")}`,
    minutesOfDay: hour * 60 + minute,
  };
}

export function parseClockMinutes(time: string | null | undefined): number | null {
  if (!time) return null;
  const match = time.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return hour * 60 + minute;
}

export function toClock(value: number): string {
  const total = ((value % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * True when `currentMinutes` is at or up to `windowMinutes - 1` minutes after
 * `targetMinutes` (handling midnight wrap-around).
 *
 * A window lets a 5-minute or 10-minute external cron catch reminders even
 * with serverless cold starts; `dedupeKey` guarantees each reminder fires once.
 */
export function isWithinReminderWindow(
  currentMinutes: number,
  targetMinutes: number,
  windowMinutes: number
): boolean {
  const span = Math.max(1, Math.min(60, Math.floor(windowMinutes)));
  const diff = ((currentMinutes - targetMinutes) % 1440 + 1440) % 1440;
  return diff >= 0 && diff < span;
}

export function evaluateDueReminders(input: {
  preference: ReminderPreferenceInput;
  prayerTimings?: readonly PrayerTimingEntry[] | null;
  now: Date;
  windowMinutes?: number;
}): ReminderCandidate[] {
  const { preference, now } = input;
  const windowMinutes = input.windowMinutes ?? 10;
  const local = timeInZone(now, preference.timezone);
  const due: ReminderCandidate[] = [];

  if (preference.focusEnabled && preference.focusTime) {
    const target = parseClockMinutes(preference.focusTime);
    if (target !== null && isWithinReminderWindow(local.minutesOfDay, target, windowMinutes)) {
      const normalized = toClock(target);
      due.push({
        kind: "focus",
        title: "حان وقت جلسة التركيز",
        content: "خذ نفسًا، افتح مهمتك الصغيرة، وابدأ جلستك بهدوء.",
        dedupeKey: `focus:${preference.id}:${local.date}:${normalized}`,
        scheduledFor: now,
      });
    }
  }

  if (preference.prayerEnabled && input.prayerTimings?.length) {
    for (const [key, label] of PRAYER_NAMES) {
      const rawTime = input.prayerTimings.find((entry) => entry.key === key)?.time;
      const prayerMinutes = parseClockMinutes(rawTime);
      if (prayerMinutes === null) continue;

      if (preference.prayerMinutesBefore > 0) {
        const target = ((prayerMinutes - preference.prayerMinutesBefore) % 1440 + 1440) % 1440;
        if (isWithinReminderWindow(local.minutesOfDay, target, windowMinutes)) {
          due.push({
            kind: "prayer",
            title: `اقترب وقت صلاة ${label}`,
            content: `باقي ${preference.prayerMinutesBefore} دقائق. خذ مساحة بسيطة للاستعداد.`,
            dedupeKey: `prayer:${preference.id}:${key}:${local.date}`,
            scheduledFor: now,
          });
        }
      }

      if (isWithinReminderWindow(local.minutesOfDay, prayerMinutes, windowMinutes)) {
        due.push({
          kind: "prayer_adhan",
          title: `حان الآن أذان ${label}`,
          content: "حيّ على الصلاة — خذ استراحة قصيرة وصلِّ ثم ارجع لخطوتك بهدوء.",
          dedupeKey: `prayer_adhan:${preference.id}:${key}:${local.date}`,
          scheduledFor: now,
        });
      }
    }
  }

  return due;
}

const REMINDER_ICON: Record<string, string> = {
  focus: "⏱",
  prayer: "🕌",
  prayer_adhan: "🕌",
  exam_upcoming: "📝",
  capstone_overdue: "🎯",
};

export function formatTelegramReminderMessage(input: {
  kind: string;
  title: string;
  content: string;
  appUrl: string;
}): TelegramMessage {
  const icon = REMINDER_ICON[input.kind] ?? "🔔";
  const link =
    input.kind === "capstone_overdue"
      ? { text: "📚 افتح الغرف", url: `${input.appUrl}/rooms` }
      : input.kind === "exam_upcoming"
        ? { text: "📝 افتح الامتحانات", url: `${input.appUrl}/exams` }
        : { text: "📅 افتح يومي", url: `${input.appUrl}/today` };

  return {
    text: [
      `${icon} *${escapeMarkdown(input.title)}*`,
      "",
      escapeMarkdown(input.content),
    ].join("\n"),
    buttons: [[link]],
  };
}
