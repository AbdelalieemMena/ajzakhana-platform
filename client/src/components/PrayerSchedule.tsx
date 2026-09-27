import React, { useEffect, useMemo, useState } from "react";
import { Clock3, MapPin } from "lucide-react";

type PrayerTiming = { key: string; label: string; time: string };

type PrayerScheduleProps = {
  timings: PrayerTiming[];
  location?: string | null;
  timezone: string;
  loading?: boolean;
  onRequestLocation: () => void;
};

// Building a DateTimeFormat is costly and the schedule asks for one per prayer
// on every render, so each timezone's formatter is built once and reused.
const minuteFormatters = new Map<string, Intl.DateTimeFormat>();

function minuteFormatter(timezone: string) {
  let formatter = minuteFormatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit", hour12: false });
    minuteFormatters.set(timezone, formatter);
  }
  return formatter;
}

function localMinutes(now: Date, timezone: string) {
  try {
    const parts = minuteFormatter(timezone).formatToParts(now);
    return Number(parts.find((part) => part.type === "hour")?.value ?? 0) * 60 + Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  } catch {
    return now.getHours() * 60 + now.getMinutes();
  }
}

function timingMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function prayerRemainingMinutes(time: string, timezone: string, now = new Date()) {
  const delta = timingMinutes(time) - localMinutes(now, timezone);
  return delta >= 0 ? delta : delta + 24 * 60;
}

export function formatPrayerRemaining(minutes: number) {
  if (minutes <= 0) return "الآن";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `بعد ${rest} د`;
  if (!rest) return `بعد ${hours} س`;
  return `بعد ${hours} س و${rest} د`;
}

export function isPrayerPassed(time: string, timezone: string, now = new Date()) {
  return timingMinutes(time) < localMinutes(now, timezone);
}

export function findNextPrayer(timings: PrayerTiming[], timezone: string, now = new Date()) {
  if (!timings.length) return null;
  return timings.find((timing) => !isPrayerPassed(timing.time, timezone, now)) ?? timings[0];
}

export default function PrayerSchedule({ timings, location, timezone, loading, onRequestLocation }: PrayerScheduleProps) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    // The output only changes per minute, so wake just after each minute turns.
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setNow(new Date());
        schedule();
      }, 60_000 - (Date.now() % 60_000) + 50);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, []);

  const next = useMemo(() => {
    if (!timings.length) return null;
    return findNextPrayer(timings, timezone, now);
  }, [now, timings, timezone]);
  const nextRemaining = next ? prayerRemainingMinutes(next.time, timezone, now) : 0;

  return <div className="mt-5 rounded-[1.75rem] border border-[#9b7b3d]/20 bg-[#ead9dd]/75 p-4 shadow-[0_16px_40px_rgba(55,25,49,.06)] dark:border-[#9b7b3d]/20 dark:bg-[#371931]/80" dir="rtl">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#371931] text-[#9b7b3d]"><Clock3 className="h-5 w-5" /></span><div><p className="text-xs font-bold text-[#9b7b3d]">مواقيت اليوم</p><p className="mt-1 text-sm font-bold text-[#371931] dark:text-[#fff3e5]">{location ?? "حدّد مدينتك لمواقيت أدق"}</p><p className="mt-1 text-xs text-[#705466] dark:text-[#fff3e5]">المنطقة الزمنية: {timezone}</p></div></div>
      <button onClick={onRequestLocation} className="inline-flex items-center justify-center rounded-full border border-[#371931]/15 bg-white px-3 py-2 text-xs font-bold text-[#5b334f] transition hover:-translate-y-0.5 dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"><MapPin className="ml-1 h-3.5 w-3.5" /> استخدام موقعي</button>
    </div>
    {loading ? <p className="mt-5 text-sm text-[#705466]">نحدّث مواقيت مدينتك…</p> : next ? <><div className="mt-5 rounded-2xl bg-[#371931] p-4 text-[#fff3e5]"><div className="flex items-center justify-between gap-3"><div><p className="text-xs text-[#fff3e5]">الصلاة القادمة</p><p className="mt-1 font-display text-3xl">{next.label} · {next.time}</p></div><div className="text-left"><p className="text-xs text-[#fff3e5]">متبقٍ</p><p className="mt-1 text-2xl font-bold text-[#9b7b3d]">{formatPrayerRemaining(nextRemaining)}</p></div></div></div><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">{timings.map((timing) => { const isNext = timing.key === next.key; const isPassed = isPrayerPassed(timing.time, timezone, now) && !isNext; return <div key={timing.key} className={`rounded-2xl border px-3 py-3 text-center transition ${isNext ? "border-[#9b7b3d] bg-[#ead9dd] text-[#371931]" : "border-[#371931]/8 bg-white/75 text-[#705466] dark:border-white/10 dark:bg-white/5 dark:text-[#fff3e5]"}`}><p className="text-xs font-bold">{timing.label}</p><p className="mt-1 font-display text-xl">{timing.time}</p><p className={`mt-1 text-[11px] ${isPassed ? "opacity-55" : isNext ? "font-bold" : ""}`}>{isPassed ? "انتهى وقتها" : isNext ? formatPrayerRemaining(nextRemaining) : formatPrayerRemaining(prayerRemainingMinutes(timing.time, timezone, now))}</p></div>; })}</div></> : <p className="mt-5 text-sm leading-6 text-[#705466]">أضف المدينة والدولة من الإعدادات أو استخدم موقعك الحالي لعرض المواقيت.</p>}
  </div>;
}
