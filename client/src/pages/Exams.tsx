// Feature 2: exam countdown and the study plan it generates.
import React, { useState } from "react";
import { CalendarClock, Check, Flame, Plus, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { MascotEmptyState } from "@/components/MascotEmptyState";
import { ExamLecturePlanner } from "@/components/study/ExamLecturePlanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconTile, SectionGroup, StatusPill, Surface } from "@/components/ui/surface";
import { trpc } from "@/lib/trpc";
import { countdownTone, describeCountdown } from "@shared/studyPlan";
import { shortDate } from "@shared/adminActivity";

export default function Exams() {
  const utils = trpc.useUtils();
  const exams = trpc.product.exams.listExams.useQuery();
  const [subject, setSubject] = useState("");
  const [examDate, setExamDate] = useState("");
  const [hoursPerDay, setHoursPerDay] = useState("2");
  const [openId, setOpenId] = useState<number | null>(null);

  const refresh = () => {
    void utils.product.exams.listExams.invalidate();
    void utils.product.exams.todayPlan.invalidate();
  };
  const addExam = trpc.product.exams.addExam.useMutation({
    onSuccess: () => {
      setSubject("");
      setExamDate("");
      toast.success("أُضيف الامتحان واتعملت الخطة");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const deleteExam = trpc.product.exams.deleteExam.useMutation({
    onSuccess: () => { setOpenId(null); toast.success("حُذف الامتحان"); refresh(); },
    onError: (error) => toast.error(error.message),
  });

  return (
    <DashboardLayout>
      <main dir="rtl" className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <header>
          <p className="section-kicker text-sm font-bold text-[#9b7b3d]">قبل الامتحان</p>
          <h1 className="mt-1 font-display text-4xl text-[#371931] dark:text-[#fff3e5]">امتحاناتك</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">
            حدّد التاريخ والساعات، وأجزخانة توزّع المذاكرة على الأيام — بأحمال أتقل كل ما قرّبت،
            والجمعة إجازة.
          </p>
        </header>

        <Surface>
          <div className="flex items-start gap-3">
            <IconTile tone="teal"><Plus className="h-5 w-5" /></IconTile>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">امتحان جديد</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
                <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="المادة" aria-label="المادة" />
                <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} aria-label="تاريخ الامتحان" className="sm:w-40" />
                <Input type="number" min="0.25" max="16" step="0.25" value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} aria-label="ساعات يوميًا" className="sm:w-28" />
                <Button
                  disabled={!subject.trim() || !examDate || addExam.isPending}
                  onClick={() => addExam.mutate({ subject, examDate, hoursPerDay: Number(hoursPerDay) || 2 })}
                  className="bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]"
                >
                  إضافة
                </Button>
              </div>
            </div>
          </div>
        </Surface>

        <SectionGroup label="الجاي" title="العدّ التنازلي">
          {exams.isLoading ? (
            <Surface><p className="text-sm text-[#705466]">جارٍ التحميل…</p></Surface>
          ) : exams.isError ? (
            <Surface>
              <p role="alert" className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">تعذر تحميل امتحاناتك.</p>
              <button type="button" onClick={() => void exams.refetch()} className="mt-3 rounded-full border border-current px-4 py-2 text-sm font-bold text-[#705466] dark:text-[#ead9dd]">إعادة المحاولة</button>
            </Surface>
          ) : !exams.data?.length ? (
            <MascotEmptyState
              title="لسه ما سجّلتش امتحانات"
              description="أضف أقرب امتحان أو هدف وموعده فوق، وأجزخانة هتجهز لك خطة مراجعة + وضع «ليلة الامتحان»."
            />
          ) : (
            <div className="space-y-4">
              {exams.data.map((exam) => (
                <Surface key={exam.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-[#371931] dark:text-[#fff3e5]">
                        امتحان {exam.subject}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#705466] dark:text-[#ead9dd]">
                        <CalendarClock className="h-3.5 w-3.5" />{shortDate(exam.examDate)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone={countdownTone(exam.daysRemaining)}>
                        {describeCountdown(exam.daysRemaining)}
                      </StatusPill>
                      <Link
                        href={`/exams/${exam.id}/sprint`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#371931] px-3 py-1.5 text-xs font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#5b334f] dark:bg-[#d4af5a] dark:text-[#241021]"
                      >
                        <Flame className="h-3.5 w-3.5 text-[#d4af5a] dark:text-[#241021]" />
                        ليلة الامتحان
                      </Link>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`حذف امتحان ${exam.subject}`}
                        onClick={() => deleteExam.mutate({ examId: exam.id })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-[#705466] dark:text-[#ead9dd]">
                      <span>{exam.doneHours} من {exam.totalHours} ساعة</span>
                      <span>{exam.percent}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#371931]/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-ajzakhana-teal transition-all dark:bg-ajzakhana-teal-dark"
                        style={{ width: `${exam.percent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenId(openId === exam.id ? null : exam.id)}
                    className="mt-3 text-xs font-bold text-[#6b5027] dark:text-[#d4af5a]"
                  >
                    {openId === exam.id ? "إخفاء الخطة" : "اعرض الخطة"}
                  </button>

                  {openId === exam.id ? <PlanTimeline examId={exam.id} onChange={refresh} /> : null}
                  <ExamLecturePlanner subject={exam.subject} examDate={exam.examDate} />
                </Surface>
              ))}
            </div>
          )}
        </SectionGroup>
      </main>
    </DashboardLayout>
  );
}

function PlanTimeline({ examId, onChange }: { examId: number; onChange: () => void }) {
  const utils = trpc.useUtils();
  const plan = trpc.product.exams.getPlan.useQuery({ examId });
  const mark = trpc.product.exams.markDayDone.useMutation({
    onSuccess: () => {
      void utils.product.exams.getPlan.invalidate({ examId });
      onChange();
    },
    onError: (error) => toast.error(error.message),
  });

  if (plan.isLoading) return <p className="mt-3 text-xs text-[#705466]">جارٍ تحميل الخطة…</p>;
  if (plan.isError) {
    return (
      <div className="mt-3 text-xs text-[#705466] dark:text-[#ead9dd]">
        <p role="alert">تعذر تحميل الخطة.</p>
        <button type="button" onClick={() => void plan.refetch()} className="mt-2 font-bold text-[#6b5027] dark:text-[#d4af5a]">إعادة المحاولة</button>
      </div>
    );
  }
  if (!plan.data?.length) {
    return <p className="mt-3 text-xs text-[#705466] dark:text-[#ead9dd]">الامتحان عدّى أو مفيش أيام متبقية.</p>;
  }

  return (
    <ul className="mt-3 space-y-1.5">
      {plan.data.map((day) => (
        <li key={day.id}>
          <button
            type="button"
            onClick={() => mark.mutate({ planDayId: day.id, completed: !day.completed })}
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-right text-xs transition-colors ${
              day.completed
                ? "bg-ajzakhana-teal/10 text-[#1d6b62] dark:bg-ajzakhana-teal-dark/20 dark:text-[#7fc4b8]"
                : "bg-[#ead9dd]/60 text-[#371931] hover:bg-[#ead9dd] dark:bg-white/5 dark:text-[#fff3e5]"
            }`}
          >
            <span className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${day.completed ? "border-ajzakhana-teal bg-ajzakhana-teal text-white" : "border-current/40"}`}>
              {day.completed ? <Check className="h-3 w-3" /> : null}
            </span>
            <span className="flex-1">{shortDate(day.date)}</span>
            <span className="font-bold">{day.hoursPlanned} س</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
