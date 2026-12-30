// Smart auto study plan generator for Exams.tsx: matches unfinished lectures
// from the student's Subjects (or takes a custom lecture count), spreads them
// across available days before the exam, reserves exam eve for light revision,
// and lets the student copy the full schedule in one click.
import React, { useMemo, useState } from "react";
import { CalendarPlus, Check, Copy, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { formatStudyPlanText, generateExamStudyPlan } from "@shared/studyFlow";
import { localDateKey } from "@/lib/persistentFocusStore";

export function ExamLecturePlanner({
  subject,
  examDate,
}: {
  subject: string;
  examDate: string | Date;
}) {
  const [open, setOpen] = useState(false);
  const [manualCount, setManualCount] = useState("6");
  const [copied, setCopied] = useState(false);

  const studyQuery = trpc.product.study.list.useQuery(undefined, {
    enabled: open,
    staleTime: 60_000,
  });

  const examDateKey = useMemo(() => {
    if (examDate instanceof Date) return examDate.toISOString().slice(0, 10);
    return String(examDate).slice(0, 10);
  }, [examDate]);

  const linkedLectures = useMemo(() => {
    if (!studyQuery.data?.length) return [];
    const needle = subject.trim().toLowerCase();
    const matched = studyQuery.data.find(
      (s) =>
        s.title.trim().toLowerCase() === needle ||
        s.title.trim().toLowerCase().includes(needle) ||
        needle.includes(s.title.trim().toLowerCase())
    );
    if (!matched) return [];
    return matched.items
      .filter((item) => item.itemType === "lecture" && item.status !== "done")
      .map((item) => item.title);
  }, [studyQuery.data, subject]);

  const effectiveLectures = useMemo(() => {
    if (linkedLectures.length > 0) return linkedLectures;
    const count = Math.max(0, Math.min(40, Math.round(Number(manualCount) || 0)));
    return Array.from({ length: count }, (_, idx) => `محاضرة / وحدة ${idx + 1}`);
  }, [linkedLectures, manualCount]);

  const plan = useMemo(
    () =>
      generateExamStudyPlan({
        subject,
        examDateKey,
        todayDateKey: localDateKey(),
        lectures: effectiveLectures,
      }),
    [subject, examDateKey, effectiveLectures]
  );

  const copyPlan = async () => {
    try {
      await navigator.clipboard.writeText(formatStudyPlanText(plan));
      setCopied(true);
      toast.success("اتنسخت الخطة — تقدر تلصقها في Telegram أو ملاحظاتك!");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذر نسخ الخطة تلقائيًا.");
    }
  };

  return (
    <div className="mt-3 border-t border-[#371931]/10 pt-3 dark:border-white/10" dir="rtl">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4e7a74] hover:underline dark:text-[#9be0c8]"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {open ? "إخفاء توزيع المحاضرات الذكي" : "وزّعلي المحاضرات على الأيام الفاضية"}
      </button>

      {open ? (
        <div className="mt-3 space-y-3 rounded-2xl bg-[#ead9dd]/65 p-4 dark:bg-white/[.04]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#5b334f] dark:text-[#ead9dd]">
              {linkedLectures.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-[#4e7a74] dark:text-[#9be0c8]">
                  <CalendarPlus className="h-3.5 w-3.5" />
                  سحبنا {linkedLectures.length} محاضرة متبقية من مادة «{subject}» تلقائيًا
                </span>
              ) : (
                <label className="inline-flex items-center gap-2 font-bold">
                  عدد المحاضرات المتبقية:
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={manualCount}
                    onChange={(event) => setManualCount(event.target.value)}
                    className="w-16 rounded-lg border border-[#371931]/15 bg-white px-2 py-1 text-center text-xs text-[#371931] dark:border-white/15 dark:bg-[#371931] dark:text-[#fff3e5]"
                  />
                </label>
              )}
            </div>

            <button
              type="button"
              onClick={() => void copyPlan()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#371931] px-3 py-1.5 text-[11px] font-bold text-[#fff3e5] dark:bg-[#d4af5a] dark:text-[#241021]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "تم النسخ" : "نسخ الخطة"}
            </button>
          </div>

          <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5 text-xs">
            {plan.days.map((day, idx) => (
              <li
                key={`${day.dateKey}-${idx}`}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 ${
                  day.isRevisionDay
                    ? "bg-[#4e7a74]/15 text-[#2b4d48] dark:bg-[#4e7a74]/25 dark:text-[#dff5ee]"
                    : "bg-white/75 text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]"
                }`}
              >
                <span className="font-bold">
                  اليوم {idx + 1} · {day.dateKey}
                </span>
                <span className="text-[11px] opacity-90">{day.items.join(" + ")}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-[#705466] dark:text-[#ead9dd]/80">
            تم حجز ليلة الامتحان للمراجعة الخفيفة وحل النماذج فقط (عند وجود يومين أو أكثر).
          </p>
        </div>
      ) : null}
    </div>
  );
}
