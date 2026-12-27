import React, { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { BarChart3, CalendarDays, ChevronLeft, Clock3, MoonStar, RefreshCw, Sparkles } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { WeeklyStoryCard } from "@/components/WeeklyStoryCard";
import { trpc } from "@/lib/trpc";
import { useCurrentDateKey } from "@/hooks/useCurrentDateKey";
import { cairoDateKey, weekStartDateKey } from "@shared/roomCohort";

type AnalyticsDay = {
  dateKey: string;
  label: string;
  studyMinutes: number;
  worshipScore: number;
  prayerCount: number;
  wirdPages: number;
  restSelections: number;
};

const formatMinutes = (minutes: number) =>
  minutes >= 60 ? `${Math.floor(minutes / 60)}س ${minutes % 60}د` : `${minutes}د`;

function safeWeekStart(dateKey: string): string {
  try {
    return weekStartDateKey(dateKey);
  } catch {
    return weekStartDateKey(cairoDateKey(new Date(), "Africa/Cairo"));
  }
}

export default function Analytics() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const settings = trpc.product.settings.get.useQuery(undefined, { enabled: Boolean(user) });
  const timezone = settings.data?.timezone || "Africa/Cairo";
  const dateKey = useCurrentDateKey(timezone);
  const weekStartDate = useMemo(() => safeWeekStart(dateKey), [dateKey]);
  const report = trpc.product.analytics.weekly.useQuery({ weekStartDate }, { enabled: Boolean(user) });
  const weekly = trpc.product.today.weeklyProgress.useQuery({ weekStartDate }, { enabled: Boolean(user) });
  const chartData: AnalyticsDay[] = report.data?.days ?? [];
  const hasActivity = Boolean(
    report.data?.totals &&
      (report.data.totals.studyMinutes > 0 ||
        report.data.totals.worshipScore > 0 ||
        report.data.totals.restSelections > 0)
  );
  const isLoading = Boolean(user) && (report.isLoading || (settings.isLoading && !report.data));
  const hasError = Boolean(user) && report.isError;

  return (
    <DashboardLayout>
      <main className="mx-auto max-w-6xl space-y-7" dir="rtl">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold text-[#9b7b3d]">بصيرتك الأسبوعية</p>
            <h1 className="mt-2 font-display text-5xl text-[#371931] dark:text-[#fff3e5]">
              تحليلات إيقاعك
            </h1>
            <p className="mt-2 max-w-2xl text-[#705466] dark:text-[#ead9dd]">
              قارن وقت الدراسة، حضور العبادة، ومساحات الراحة في صورة واحدة تساعدك على تحسين الأسبوع القادم.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLocation("/today")}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#371931]/14 bg-white/55 px-5 py-3 text-sm font-bold text-[#371931] transition hover:-translate-y-0.5 hover:border-[#9b7b3d]/50 dark:border-white/10 dark:bg-white/[.05] dark:text-[#fff3e5]"
          >
            <ChevronLeft className="h-4 w-4" /> العودة إلى يومك
          </button>
        </header>

        {isLoading ? (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="h-32 animate-pulse rounded-[1.5rem] bg-[#ead9dd] dark:bg-white/10" />
              <div className="h-32 animate-pulse rounded-[1.5rem] bg-[#ead9dd] dark:bg-white/10" />
              <div className="h-32 animate-pulse rounded-[1.5rem] bg-[#ead9dd] dark:bg-white/10" />
            </div>
            <div className="h-96 animate-pulse rounded-[2rem] bg-[#ead9dd] dark:bg-white/10" />
          </div>
        ) : hasError ? (
          <section className="rounded-[2rem] border border-[#5b334f]/25 bg-[#ead9dd] p-7 text-[#371931] dark:bg-[#2a1525] dark:text-[#ead9dd]">
            <div className="flex items-start gap-3">
              <RefreshCw className="mt-1 h-5 w-5 shrink-0 text-[#9b7b3d]" />
              <div>
                <p className="font-bold">تعذر تجهيز تحليلاتك الآن.</p>
                <p className="mt-1 text-sm text-[#705466] dark:text-[#ead9dd]/80">
                  تأكد من الاتصال ثم حاول مرة أخرى.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void settings.refetch();
                    void report.refetch();
                  }}
                  className="mt-4 rounded-full border border-current px-4 py-2 text-sm font-bold"
                >
                  إعادة المحاولة
                </button>
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              <MetricCard
                icon={<Clock3 className="h-5 w-5" />}
                label="وقت الدراسة"
                value={formatMinutes(report.data?.totals.studyMinutes ?? 0)}
                hint="جلسات تركيز مكتملة"
                tone="plum"
              />
              <MetricCard
                icon={<MoonStar className="h-5 w-5" />}
                label="حضور العبادة"
                value={`${report.data?.totals.worshipScore ?? 0}`}
                hint="صلاة وورد مسجل"
                tone="gold"
              />
              <MetricCard
                icon={<Sparkles className="h-5 w-5" />}
                label="مساحات الراحة"
                value={`${report.data?.totals.restSelections ?? 0}`}
                hint="اختيارات استراحة"
                tone="sage"
              />
            </section>

            <section className="rounded-[2rem] border border-[#371931]/10 bg-white/60 p-5 shadow-[0_18px_50px_rgba(55,25,49,.06)] dark:border-white/10 dark:bg-white/[.06]">
              <div className="flex flex-col gap-3 border-b border-[#371931]/8 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-white/10">
                <div>
                  <p className="text-sm font-bold text-[#9b7b3d]">
                    من {report.data?.weekStartDate ?? weekStartDate} إلى {report.data?.weekEndDate ?? weekStartDate}
                  </p>
                  <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">
                    مقارنة الأيام
                  </h2>
                </div>
                <span className="inline-flex items-center gap-2 text-xs text-[#705466] dark:text-[#ead9dd]">
                  <CalendarDays className="h-4 w-4" /> {report.data?.timezone ?? timezone}
                </span>
              </div>

              <div className="mt-6 min-h-[340px] w-full">
                {hasActivity ? (
                  <WeeklyRhythmChart data={chartData} />
                ) : (
                  <div className="grid h-[320px] place-items-center rounded-2xl border border-dashed border-[#371931]/15 bg-[#ead9dd]/60 p-6 text-center dark:border-white/10 dark:bg-white/[.03]">
                    <div>
                      <BarChart3 className="mx-auto h-9 w-9 text-[#9b7b3d]" />
                      <p className="mt-3 font-display text-2xl text-[#371931] dark:text-[#fff3e5]">
                        الأسبوع ما زال ينتظر خطوتك الأولى
                      </p>
                      <p className="mt-2 text-sm text-[#705466] dark:text-[#ead9dd]">
                        أكمل جلسة أو سجّل وردًا أو اختر استراحة، وستظهر المقارنة هنا ببياناتك الحقيقية.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="grid gap-4 md:grid-cols-2">
              <article className="rounded-[2rem] bg-[#371931] p-6 text-[#fff3e5]">
                <p className="text-sm text-[#d4af5a]">رسالة هذا الأسبوع</p>
                <h2 className="mt-2 font-display text-3xl">التوازن لا يعني أن تفعل كل شيء.</h2>
                <p className="mt-3 text-sm leading-7 text-[#ead9dd]">
                  يكفي أن ترى أين ذهب وقتك، ثم تختار خطوة صغيرة تعيد يومك إلى الإيقاع الذي تريده.
                </p>
              </article>
              <article className="rounded-[2rem] border border-[#371931]/10 bg-[#ead9dd] p-6 dark:border-white/10 dark:bg-white/[.07]">
                <p className="text-sm font-bold text-[#9b7b3d]">مؤشر الحضور</p>
                <p className="mt-2 font-display text-4xl text-[#371931] dark:text-[#fff3e5]">
                  {report.data?.totals.activeDays ?? 0} / 7
                </p>
                <p className="mt-2 text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">
                  أيام ظهر فيها نشاط حقيقي خلال الأسبوع الحالي، بحسب منطقتك الزمنية.
                </p>
              </article>
            </section>
            <WeeklyStoryCard
              userName={user?.name}
              studyMinutes={report.data?.totals.studyMinutes ?? 0}
              activeDays={report.data?.totals.activeDays ?? 0}
              streak={weekly.data?.currentStreak ?? 0}
            />
          </>
        )}
      </main>
    </DashboardLayout>
  );
}

// Zero-dependency responsive SVG chart replacing Recharts 2.15 (which bundles
// react-is@18 and crashes/mismatches under React 19 production builds).
function WeeklyRhythmChart({ data }: { data: AnalyticsDay[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const width = 760;
  const height = 290;
  const pad = { top: 20, right: 44, bottom: 42, left: 44 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxStudy = Math.max(30, ...data.map((day) => day.studyMinutes));
  const maxRight = Math.max(6, ...data.map((day) => Math.max(day.worshipScore, day.restSelections)));
  const count = Math.max(data.length, 1);
  const slotW = innerW / count;
  const barW = Math.min(20, Math.max(10, slotW * 0.24));

  const studyY = (value: number) => pad.top + innerH - (value / maxStudy) * innerH;
  const rightY = (value: number) => pad.top + innerH - (value / maxRight) * innerH;
  const centerX = (index: number) => pad.left + slotW * index + slotW / 2;

  const linePath = data
    .map((day, index) => `${index === 0 ? "M" : "L"} ${centerX(index).toFixed(1)} ${rightY(day.restSelections).toFixed(1)}`)
    .join(" ");

  const activeDay = activeIndex !== null ? data[activeIndex] ?? null : null;
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="space-y-4">
      <div className="relative w-full" dir="ltr">
        {activeDay ? (
          <div
            role="status"
            className="pointer-events-none absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded-2xl border border-[#371931]/12 bg-[#fffaf4]/95 px-4 py-2.5 text-right text-xs text-[#371931] shadow-[0_12px_30px_rgba(55,25,49,.14)] dark:border-white/15 dark:bg-[#2a1525]/95 dark:text-[#fff3e5]"
            dir="rtl"
          >
            <p className="font-bold text-[#9b7b3d]">{activeDay.label}</p>
            <p className="mt-1">وقت الدراسة: <strong>{formatMinutes(activeDay.studyMinutes)}</strong></p>
            <p>حضور العبادة: <strong>{activeDay.worshipScore}</strong></p>
            <p>مساحات الراحة: <strong>{activeDay.restSelections}</strong></p>
          </div>
        ) : null}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full select-none overflow-visible"
          role="img"
          aria-label="رسم بياني يقارن وقت الدراسة وحضور العبادة ومساحات الراحة خلال أيام الأسبوع"
          onMouseLeave={() => setActiveIndex(null)}
        >
          {gridSteps.map((step) => {
            const y = pad.top + innerH - step * innerH;
            return (
              <g key={step}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={y}
                  y2={y}
                  className="stroke-[#371931]/10 dark:stroke-white/12"
                  strokeDasharray={step === 0 ? undefined : "4 4"}
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#705466] text-[11px] dark:fill-[#ead9dd]"
                >
                  {Math.round(step * maxStudy)}
                </text>
                <text
                  x={width - pad.right + 8}
                  y={y + 4}
                  textAnchor="start"
                  className="fill-[#9b7b3d] text-[11px]"
                >
                  {Math.round(step * maxRight)}
                </text>
              </g>
            );
          })}

          {data.map((day, index) => {
            const cx = centerX(index);
            const studyHeight = Math.max(0, (day.studyMinutes / maxStudy) * innerH);
            const worshipHeight = Math.max(0, (day.worshipScore / maxRight) * innerH);
            const isSelected = activeIndex === index;
            return (
              <g
                key={day.dateKey}
                tabIndex={0}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                onClick={() => setActiveIndex((prev) => (prev === index ? null : index))}
                className="cursor-pointer outline-none"
              >
                <rect
                  x={pad.left + slotW * index}
                  y={pad.top}
                  width={slotW}
                  height={innerH}
                  fill="transparent"
                />
                {isSelected ? (
                  <rect
                    x={pad.left + slotW * index + 4}
                    y={pad.top}
                    width={Math.max(0, slotW - 8)}
                    height={innerH}
                    rx={12}
                    className="fill-[#371931]/5 dark:fill-white/5"
                  />
                ) : null}
                <rect
                  x={cx - barW - 2}
                  y={studyY(day.studyMinutes)}
                  width={barW}
                  height={studyHeight}
                  rx={6}
                  className="fill-[#371931] transition-opacity dark:fill-[#d9b8cf]"
                  opacity={activeIndex === null || isSelected ? 1 : 0.45}
                />
                <rect
                  x={cx + 2}
                  y={rightY(day.worshipScore)}
                  width={barW}
                  height={worshipHeight}
                  rx={6}
                  className="fill-[#9b7b3d] transition-opacity dark:fill-[#d4af5a]"
                  opacity={activeIndex === null || isSelected ? 1 : 0.45}
                />
                <text
                  x={cx}
                  y={height - 14}
                  textAnchor="middle"
                  className="fill-[#705466] text-[12px] font-medium dark:fill-[#ead9dd]"
                >
                  {day.label}
                </text>
              </g>
            );
          })}

          {data.length > 1 ? (
            <path
              d={linePath}
              fill="none"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none stroke-[#4e7a74] dark:stroke-[#8bc2ba]"
            />
          ) : null}

          {data.map((day, index) => (
            <circle
              key={`${day.dateKey}-rest`}
              cx={centerX(index)}
              cy={rightY(day.restSelections)}
              r={activeIndex === index ? 6 : 4.5}
              className="pointer-events-none fill-[#4e7a74] stroke-[#fff3e5] stroke-2 dark:fill-[#8bc2ba] dark:stroke-[#2a1525]"
            />
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-bold text-[#705466] dark:text-[#ead9dd]" dir="rtl">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-[#371931] dark:bg-[#d9b8cf]" aria-hidden="true" />
          وقت الدراسة (دقيقة)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-[#9b7b3d] dark:bg-[#d4af5a]" aria-hidden="true" />
          العبادة
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#4e7a74] dark:bg-[#8bc2ba]" aria-hidden="true" />
          الراحة
        </span>
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  tone: "plum" | "gold" | "sage";
}) {
  const colors =
    tone === "plum"
      ? "bg-[#371931] text-[#fff3e5]"
      : tone === "gold"
        ? "bg-[#9b7b3d] text-[#fff3e5]"
        : "bg-[#4e7a74] text-[#fff3e5]";
  return (
    <article className="rounded-[1.5rem] border border-[#371931]/10 bg-white/55 p-5 shadow-[0_15px_40px_rgba(55,25,49,.04)] dark:border-white/10 dark:bg-white/[.06]">
      <div className="flex items-center justify-between">
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${colors}`}>{icon}</span>
        <span className="text-xs text-[#705466] dark:text-[#ead9dd]">هذا الأسبوع</span>
      </div>
      <p className="mt-5 text-sm font-bold text-[#705466] dark:text-[#ead9dd]">{label}</p>
      <p className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">{value}</p>
      <p className="mt-1 text-xs text-[#705466] dark:text-[#ead9dd]/80">{hint}</p>
    </article>
  );
}
