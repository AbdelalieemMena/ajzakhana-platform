// Always-on daily rhythm pulse inside the student/graduate sidebar.
// Reuses the cached `product.today.weeklyProgress` query so it shows the live
// streak, 7-day chain strip, and a gentle keep-alive nudge on every screen.
import React, { useMemo } from "react";
import { Flame } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useCurrentDateKey } from "@/hooks/useCurrentDateKey";
import { weekStartDateKey } from "@shared/roomCohort";

export function SidebarStreakPulse({
  collapsed,
  onOpenToday,
}: {
  collapsed: boolean;
  onOpenToday: () => void;
}) {
  const dateKey = useCurrentDateKey("Africa/Cairo");
  const weekStartDate = useMemo(() => weekStartDateKey(dateKey), [dateKey]);
  const weekly = trpc.product.today.weeklyProgress.useQuery(
    { weekStartDate },
    { staleTime: 60_000 }
  );

  if (!weekly.data) return null;

  const streak = weekly.data.currentStreak ?? 0;
  const days = weekly.data.days ?? [];
  const todayEntry = days.find((day) => day.dateKey === dateKey);
  const doneToday = Boolean(todayEntry?.isActive);

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onOpenToday}
        aria-label={`سلسلتك الحالية ${streak} يوم`}
        title={`سلسلتك الحالية ${streak} يوم`}
        className={`mb-2 grid h-10 w-10 place-items-center rounded-xl text-[11px] font-bold transition hover:-translate-y-0.5 ${
          doneToday
            ? "bg-[#371931] text-[#d4af5a] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
            : "bg-[#ead9dd]/85 text-[#5b334f] dark:bg-white/10 dark:text-[#ead9dd]"
        }`}
      >
        <span className="leading-none">🔥{streak}</span>
      </button>
    );
  }

  const nudge = doneToday
    ? "ممتاز! حافظت على سلسلتك النهارده ✓"
    : streak > 0
      ? "خطوة واحدة النهارده عشان سلسلتك ما تنقطعش!"
      : "ابدأ بجلسة أو صلاة النهارده وابنِ سلسلتك.";

  return (
    <button
      type="button"
      onClick={onOpenToday}
      className="mb-3 w-full rounded-2xl border border-[#9b7b3d]/30 bg-white/75 p-3 text-right transition hover:-translate-y-0.5 hover:border-[#9b7b3d]/60 dark:border-[#9b7b3d]/25 dark:bg-white/[.08]"
      dir="rtl"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#371931] dark:text-[#fff3e5]">
          <Flame className={`h-3.5 w-3.5 ${streak > 0 ? "text-[#9b7b3d]" : "text-[#705466]"}`} />
          {streak > 0 ? `سلسلتك: ${streak} يوم` : "إيقاعك اليومي"}
        </span>
        {days.length > 0 ? (
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            {days.map((day) => (
              <span
                key={day.dateKey}
                className={`h-2 w-2 rounded-full transition-colors ${
                  day.isActive
                    ? "bg-[#9b7b3d] dark:bg-[#d4af5a]"
                    : day.dateKey === dateKey
                      ? "border border-[#9b7b3d] bg-transparent"
                      : "bg-[#371931]/15 dark:bg-white/20"
                }`}
              />
            ))}
          </span>
        ) : null}
      </div>
      <p className="mt-1.5 text-[11px] leading-5 text-[#705466] dark:text-[#ead9dd]">
        {nudge}
      </p>
    </button>
  );
}
