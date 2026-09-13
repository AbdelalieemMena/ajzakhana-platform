import { useMemo } from "react";
import React from "react";
import { useLocation } from "wouter";
import { BarChart3, CalendarDays, ChevronLeft, Clock3, MoonStar, RefreshCw, Sparkles } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";

function dateKeyInTimezone(timezone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function mondayDateKey(dateKey: string) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  const day = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - (day === 0 ? 6 : day - 1));
  return date.toISOString().slice(0, 10);
}

const formatMinutes = (minutes: number) => minutes >= 60 ? `${Math.floor(minutes / 60)}س ${minutes % 60}د` : `${minutes}د`;

export default function Analytics() {
  const [, setLocation] = useLocation();
  const settings = trpc.product.settings.get.useQuery();
  const timezone = settings.data?.timezone ?? "Africa/Cairo";
  const weekStartDate = useMemo(() => mondayDateKey(dateKeyInTimezone(timezone)), [timezone]);
  const report = trpc.product.analytics.weekly.useQuery({ weekStartDate }, { enabled: Boolean(settings.data) });
  const chartData = report.data?.days ?? [];
  const hasActivity = Boolean(report.data?.totals && (report.data.totals.studyMinutes > 0 || report.data.totals.worshipScore > 0 || report.data.totals.restSelections > 0));

  return <DashboardLayout><main className="mx-auto max-w-6xl space-y-7" dir="rtl">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-bold text-[#9b7b3d]">بصيرتك الأسبوعية</p><h1 className="mt-2 font-display text-5xl text-[#371931] dark:text-[#fff3e5]">تحليلات إيقاعك</h1><p className="mt-2 max-w-2xl text-[#705466] dark:text-[#fff3e5]">قارن وقت الدراسة، حضور العبادة، ومساحات الراحة في صورة واحدة تساعدك على تحسين الأسبوع القادم.</p></div><button type="button" onClick={() => setLocation("/today")} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#371931]/14 bg-white/55 px-5 py-3 text-sm font-bold text-[#371931] transition hover:-translate-y-0.5 hover:border-[#9b7b3d]/50 dark:border-white/10 dark:bg-white/[.05] dark:text-[#fff3e5]"><ChevronLeft className="h-4 w-4" /> العودة إلى يومك</button></header>

    {settings.isLoading || report.isLoading ? <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-3"><div className="h-32 animate-pulse rounded-[1.5rem] bg-[#9b7b3d] dark:bg-white/10" /><div className="h-32 animate-pulse rounded-[1.5rem] bg-[#9b7b3d] dark:bg-white/10" /><div className="h-32 animate-pulse rounded-[1.5rem] bg-[#9b7b3d] dark:bg-white/10" /></div><div className="h-96 animate-pulse rounded-[2rem] bg-[#9b7b3d] dark:bg-white/10" /></div> : settings.isError || report.isError ? <section className="rounded-[2rem] border border-[#5b334f]/25 bg-[#ead9dd] p-7 text-[#705466] dark:bg-[#371931] dark:text-[#ead9dd]"><div className="flex items-start gap-3"><RefreshCw className="mt-1 h-5 w-5" /><div><p className="font-bold">تعذر تجهيز تحليلاتك الآن.</p><p className="mt-1 text-sm">تأكد من الاتصال ثم حاول مرة أخرى.</p><button type="button" onClick={() => { void settings.refetch(); void report.refetch(); }} className="mt-4 rounded-full border border-current px-4 py-2 text-sm font-bold">إعادة المحاولة</button></div></div></section> : <>
      <section className="grid gap-4 sm:grid-cols-3"><MetricCard icon={<Clock3 className="h-5 w-5" />} label="وقت الدراسة" value={formatMinutes(report.data?.totals.studyMinutes ?? 0)} hint="جلسات تركيز مكتملة" tone="plum" /><MetricCard icon={<MoonStar className="h-5 w-5" />} label="حضور العبادة" value={`${report.data?.totals.worshipScore ?? 0}`} hint="صلاة وورد مسجل" tone="gold" /><MetricCard icon={<Sparkles className="h-5 w-5" />} label="مساحات الراحة" value={`${report.data?.totals.restSelections ?? 0}`} hint="اختيارات استراحة" tone="sage" /></section>
      <section className="rounded-[2rem] border border-[#371931]/10 bg-white/60 p-5 shadow-[0_18px_50px_rgba(55,25,49,.06)] dark:border-white/10 dark:bg-white/[.06]"><div className="flex flex-col gap-3 border-b border-[#371931]/8 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-white/10"><div><p className="text-sm font-bold text-[#9b7b3d]">من {report.data?.weekStartDate} إلى {report.data?.weekEndDate}</p><h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">مقارنة الأيام</h2></div><span className="inline-flex items-center gap-2 text-xs text-[#705466] dark:text-[#fff3e5]"><CalendarDays className="h-4 w-4" /> {report.data?.timezone}</span></div><div className="mt-6 h-[360px] w-full">{hasActivity ? <ResponsiveContainer width="100%" height="100%"><ComposedChart data={chartData} margin={{ top: 12, right: 8, left: -12, bottom: 4 }}><CartesianGrid vertical={false} stroke="rgba(55,25,49,.10)" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#705466", fontSize: 12 }} /><YAxis yAxisId="left" tickLine={false} axisLine={false} tick={{ fill: "#705466", fontSize: 11 }} /><YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} tick={{ fill: "#705466", fontSize: 11 }} /><Tooltip contentStyle={{ borderRadius: 16, border: "1px solid rgba(55,25,49,.12)", background: "#ead9dd", direction: "rtl" }} formatter={(value: number, name: string) => [name === "وقت الدراسة" ? formatMinutes(value) : value, name]} /><Legend wrapperStyle={{ direction: "rtl", paddingTop: 14 }} /><Bar yAxisId="left" dataKey="studyMinutes" name="وقت الدراسة" fill="#371931" radius={[8, 8, 0, 0]} barSize={18} /><Bar yAxisId="right" dataKey="worshipScore" name="العبادة" fill="#9b7b3d" radius={[8, 8, 0, 0]} barSize={18} /><Line yAxisId="right" type="monotone" dataKey="restSelections" name="الراحة" stroke="#9b7b3d" strokeWidth={3} dot={{ r: 4, fill: "#9b7b3d" }} /></ComposedChart></ResponsiveContainer> : <div className="grid h-full place-items-center rounded-2xl border border-dashed border-[#371931]/15 bg-[#ead9dd]/60 p-6 text-center dark:border-white/10 dark:bg-white/[.03]"><div><BarChart3 className="mx-auto h-9 w-9 text-[#9b7b3d]" /><p className="mt-3 font-display text-2xl text-[#371931] dark:text-[#fff3e5]">الأسبوع ما زال ينتظر خطوتك الأولى</p><p className="mt-2 text-sm text-[#705466] dark:text-[#fff3e5]">أكمل جلسة أو سجّل وردًا أو اختر استراحة، وستظهر المقارنة هنا ببياناتك الحقيقية.</p></div></div>}</div></section>
      <section className="grid gap-4 md:grid-cols-2"><article className="rounded-[2rem] bg-[#371931] p-6 text-[#fff3e5]"><p className="text-sm text-[#fff3e5]">رسالة هذا الأسبوع</p><h2 className="mt-2 font-display text-3xl">التوازن لا يعني أن تفعل كل شيء.</h2><p className="mt-3 text-sm leading-7 text-[#fff3e5]">يكفي أن ترى أين ذهب وقتك، ثم تختار خطوة صغيرة تعيد يومك إلى الإيقاع الذي تريده.</p></article><article className="rounded-[2rem] border border-[#371931]/10 bg-[#ead9dd] p-6 dark:border-white/10 dark:bg-white/[.07]"><p className="text-sm font-bold text-[#9b7b3d]">مؤشر الحضور</p><p className="mt-2 font-display text-4xl text-[#371931] dark:text-[#fff3e5]">{report.data?.totals.activeDays ?? 0} / 7</p><p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">أيام ظهر فيها نشاط حقيقي خلال الأسبوع الحالي، بحسب منطقتك الزمنية.</p></article></section>
    </>}
  </main></DashboardLayout>;
}

function MetricCard({ icon, label, value, hint, tone }: { icon: React.ReactNode; label: string; value: string; hint: string; tone: "plum" | "gold" | "sage" }) {
  const colors = tone === "plum" ? "bg-[#371931] text-[#fff3e5]" : tone === "gold" ? "bg-[#9b7b3d] text-[#705466]" : "bg-[#9b7b3d] text-[#9b7b3d]";
  return <article className="rounded-[1.5rem] border border-[#371931]/10 bg-white/55 p-5 shadow-[0_15px_40px_rgba(55,25,49,.04)] dark:border-white/10 dark:bg-white/[.06]"><div className="flex items-center justify-between"><span className={`grid h-10 w-10 place-items-center rounded-xl ${colors}`}>{icon}</span><span className="text-xs text-[#705466] dark:text-[#fff3e5]">هذا الأسبوع</span></div><p className="mt-5 text-sm font-bold text-[#705466] dark:text-[#fff3e5]">{label}</p><p className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">{value}</p><p className="mt-1 text-xs text-[#705466] dark:text-[#fff3e5]">{hint}</p></article>;
}
