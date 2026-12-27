import { CalendarDays, ChevronLeft, ChevronRight, Clock3, GraduationCap } from "lucide-react";
import React, { useMemo, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { buildWeekDays, flattenStudyItems, sameCalendarDay } from "@/lib/weeklyCalendar";

const dayFormatter = new Intl.DateTimeFormat("ar-EG", { weekday: "short" });
const dateFormatter = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" });

export default function Calendar() {
  const { user } = useAuth();
  const study = trpc.product.study.list.useQuery(undefined, { enabled: Boolean(user) });
  const [anchor, setAnchor] = useState(() => new Date());
  const week = useMemo(() => buildWeekDays(anchor), [anchor]);
  const events = useMemo(() => flattenStudyItems(study.data ?? []), [study.data]);
  const today = new Date();
  const moveWeek = (direction: number) => setAnchor((value) => new Date(value.getFullYear(), value.getMonth(), value.getDate() + direction * 7));

  if (user && study.isLoading) return <DashboardLayout><LoadingState /></DashboardLayout>;
  if (user && study.isError) return <DashboardLayout><ErrorState retry={() => study.refetch()} /></DashboardLayout>;

  return <DashboardLayout><main className="calendar-page mx-auto max-w-6xl" dir="rtl">
    <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-bold text-[#9b7b3d]">مذاكرتي</p><h1 className="mt-2 font-display text-5xl text-[#371931] dark:text-[#fff3e5]">أسبوعك الدراسي</h1><p className="mt-2 text-[#705466] dark:text-[#ead9dd]">المحاضرات والاختبارات تظهر هنا تلقائيًا من خريطة مادتي.</p></div><div className="flex items-center gap-2"><button onClick={() => moveWeek(1)} aria-label="الأسبوع القادم" className="grid h-10 w-10 place-items-center rounded-full border border-[#371931]/12 bg-white/45 dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"><ChevronRight className="h-4 w-4" /></button><button onClick={() => setAnchor(new Date())} className="rounded-full bg-[#371931] px-4 py-2 text-sm font-bold text-[#fff3e5] dark:bg-[#d4af5a] dark:text-[#241021]">هذا الأسبوع</button><button onClick={() => moveWeek(-1)} aria-label="الأسبوع السابق" className="grid h-10 w-10 place-items-center rounded-full border border-[#371931]/12 bg-white/45 dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"><ChevronLeft className="h-4 w-4" /></button></div></header>
    <section className="calendar-shell mt-9 overflow-x-auto rounded-[2rem] border border-[#371931]/10 bg-white/45 p-4 shadow-sm dark:border-white/10 dark:bg-white/[.04]"><div className="grid min-w-[760px] grid-cols-7 gap-2">{week.map((day) => { const dayEvents = events.filter((event) => event.scheduledFor && sameCalendarDay(event.scheduledFor, day)); const isToday = sameCalendarDay(day, today); return <article key={day.toISOString()} className={`calendar-day min-h-[340px] rounded-2xl border p-3 ${isToday ? "is-today border-[#705466] bg-[#ead9dd] dark:border-[#d4af5a] dark:bg-[#4a2643]" : "border-[#371931]/8 bg-[#ead9dd]/75 dark:border-white/10 dark:bg-white/[.06]"}`}><header className="calendar-day-header border-b border-[#371931]/8 pb-3 text-center dark:border-white/10"><p className="text-xs text-[#705466] dark:text-[#ead9dd]">{dayFormatter.format(day)}</p><p className={`mt-1 font-display text-2xl ${isToday ? "text-[#705466] dark:text-[#d4af5a]" : "text-[#371931] dark:text-[#fff3e5]"}`}>{dateFormatter.format(day)}</p></header><div className="mt-3 space-y-2">{dayEvents.length ? dayEvents.map((event) => <div key={event.id} className="calendar-event rounded-xl border-r-4 bg-white/80 p-3 text-right dark:bg-[#2a1525]" style={{ borderRightColor: event.subjectColor }}><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-[#705466] dark:text-[#d4af5a]">{event.subjectTitle}</span><span className="rounded-full bg-[#ead9dd] px-2 py-0.5 text-[10px] text-[#705466] dark:bg-white/10 dark:text-[#ead9dd]">{event.itemType === "exam" ? "اختبار" : "محاضرة"}</span></div><p className="mt-2 text-sm font-bold text-[#371931] dark:text-[#fff3e5]">{event.title}</p></div>) : <p className="calendar-empty rounded-xl border border-dashed border-[#371931]/10 px-2 py-3 text-center text-xs text-[#705466] dark:border-white/15 dark:text-[#ead9dd]/75">مساحة هادئة</p>}</div></article> })}</div></section>
    <section className="calendar-legend mt-5 rounded-[1.5rem] border border-[#371931]/10 bg-white/45 px-4 py-4 dark:border-white/10 dark:bg-white/[.04]" aria-label="مفتاح ألوان التقويم"><div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-bold text-[#705466] dark:text-[#ead9dd]"><span className="flex items-center gap-2"><i className="calendar-legend-swatch is-today" /> اليوم الحالي</span><span className="flex items-center gap-2"><i className="calendar-legend-swatch lecture" /> محاضرة</span><span className="flex items-center gap-2"><i className="calendar-legend-swatch exam" /> اختبار</span><span className="flex items-center gap-2"><i className="calendar-legend-swatch quiet" /> مساحة هادئة</span></div></section>
    <div className="mt-5 flex items-center gap-2 text-sm text-[#705466] dark:text-[#ead9dd]"><Clock3 className="h-4 w-4 text-[#9b7b3d]" /> لإضافة موعد: افتح خريطة مادتي وحدد تاريخ المحاضرة أو الاختبار عند إضافته.</div>
  </main></DashboardLayout>;
}

function LoadingState() { return <div className="grid min-h-[55vh] place-items-center" dir="rtl"><div className="rounded-[2rem] border border-[#371931]/10 bg-white/45 px-8 py-10 text-center"><CalendarDays className="mx-auto h-7 w-7 animate-pulse text-[#705466]" /><p className="mt-4 font-display text-3xl text-[#371931]">نرتب أسبوعك الدراسي…</p></div></div>; }
function ErrorState({ retry }: { retry: () => void }) { return <div className="grid min-h-[55vh] place-items-center" dir="rtl"><div className="rounded-[2rem] border border-[#5b334f]/30 bg-[#ead9dd] px-8 py-10 text-center"><GraduationCap className="mx-auto h-7 w-7 text-[#705466]" /><p className="mt-4 font-display text-3xl text-[#371931]">تعذر تحميل التقويم</p><button onClick={retry} className="mt-5 rounded-full bg-[#371931] px-5 py-2.5 font-bold text-[#fff3e5]">إعادة المحاولة</button></div></div>; }
