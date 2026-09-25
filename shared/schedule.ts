// Feature 5: the weekly university timetable.
//
// A lecture is a wall-clock slot in a grid, not an instant — "9:00 Monday"
// means nine o'clock wherever the student is, so the times stay strings and
// never become timestamps.

import { CAIRO_TIMEZONE } from "./roomCohort.js";

/** 0=Sunday .. 6=Saturday, matching getUTCDay. */
export const WEEKDAY_LABELS = [
  "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت",
] as const;

/** The Egyptian academic week reads Saturday first. */
export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

export const SLOT_TYPES = ["lecture", "lab", "tutorial"] as const;
export type SlotType = (typeof SLOT_TYPES)[number];

export const SLOT_TYPE_LABELS: Record<string, string> = {
  lecture: "محاضرة",
  lab: "معمل",
  tutorial: "سكشن",
};

export const SLOT_TYPE_ICONS: Record<string, string> = {
  lecture: "📚",
  lab: "🧪",
  tutorial: "✏️",
};

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isTimeOfDay(value: unknown): value is string {
  return typeof value === "string" && TIME_PATTERN.test(value);
}

export function minutesOf(time: string): number {
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * Today's weekday in Cairo, not on the server.
 *
 * A student opening the app at 00:30 Cairo is on a different day from a
 * machine still on the previous UTC date, and would be shown yesterday's
 * lectures.
 */
export function cairoWeekday(now: Date = new Date(), timezone: string = CAIRO_TIMEZONE): number {
  try {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" }).format(now);
    const index = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
    return index >= 0 ? index : now.getUTCDay();
  } catch {
    return now.getUTCDay();
  }
}

export function sortSlots<T extends { startTime: string }>(slots: readonly T[]): T[] {
  return [...slots].sort((a, b) => minutesOf(a.startTime) - minutesOf(b.startTime));
}

/** "9:00" rather than "09:00" — the timetable chip is narrow. */
export function formatSlotTime(time: string): string {
  const [h, m] = time.split(":");
  return `${Number(h)}:${m}`;
}

export function describeSlot(slot: { subject: string; startTime: string; type?: string | null }): string {
  const icon = SLOT_TYPE_ICONS[slot.type ?? "lecture"] ?? "📚";
  return `${icon} ${slot.subject} ${formatSlotTime(slot.startTime)}`;
}

/** True when end is not after start — the one input mistake worth refusing. */
export function isInvalidRange(startTime: string, endTime: string): boolean {
  return minutesOf(endTime) <= minutesOf(startTime);
}
