// Distraction-free "Exam Sprint Mode" (وضع ليلة الامتحان).
// Gives a student a serene full-screen focus room with countdown, study dua,
// 45-minute FocusTimer (with ambient Web Audio sounds), weakest lectures first,
// due flashcards link, and next prayer indicator.
import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, Clock3, Layers, MoonStar, Sparkles } from "lucide-react";
import { Link, useRoute } from "wouter";
import { toast } from "sonner";
import { FocusTimer } from "@/components/FocusTimer";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { brandMascot } from "@/lib/brandAssets";

function countdownParts(examDateStr: string, nowMs: number) {
  const target = new Date(`${examDateStr}T09:00:00`).getTime();
  const diff = Math.max(0, target - nowMs);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  return { days, hours, minutes, expired: target <= nowMs };
}

export default function ExamSprint() {
  const [, params] = useRoute("/exams/:examId/sprint");
  const examId = Number(params?.examId);
  const { user } = useAuth();
  const enabled = Boolean(user) && Number.isInteger(examId) && examId > 0;
  const utils = trpc.useUtils();

  const exams = trpc.product.exams.listExams.useQuery(undefined, { enabled: Boolean(user) });
  const subjects = trpc.product.study.list.useQuery(undefined, { enabled: Boolean(user) });
  const decks = trpc.product.flashcards.listDecks.useQuery(undefined, { enabled: Boolean(user) });
  const settings = trpc.product.settings.get.useQuery(undefined, { enabled: Boolean(user) });
  const prayer = trpc.prayer.get.useQuery(undefined, { enabled: Boolean(user) });
  const addFocus = trpc.product.today.addFocus.useMutation({
    onSuccess: () => {
      toast.success("عاشت إيدك! اتسجلت جلسة ليلة الامتحان.");
      void utils.product.study.list.invalidate();
      void utils.product.today.get.invalidate();
    },
    onError: () => toast.error("تعذر حفظ الجلسة الآن."),
  });
  const toggleItem = trpc.product.study.toggleItem.useMutation({
    onSuccess: () => void utils.product.study.list.invalidate(),
    onError: () => toast.error("تعذر تحديث العنصر."),
  });

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const exam = exams.data?.find((e) => e.id === examId);
  const subjectName = exam?.subject?.trim().toLowerCase() ?? "";

  // Match lectures belonging to the same subject name (or fallback to all pending lectures).
  const priorityLectures = useMemo(() => {
    const allSubjects = subjects.data ?? [];
    const matched = subjectName
      ? allSubjects.filter(
          (s) =>
            s.title.toLowerCase().includes(subjectName) ||
            subjectName.includes(s.title.toLowerCase())
        )
      : [];
    const pool = matched.length ? matched : allSubjects;
    return pool
      .flatMap((s) =>
        s.items
          .filter((item) => item.itemType === "lecture")
          .map((item) => ({
            ...item,
            subjectId: s.id,
            subjectTitle: s.title,
            focusMinutes: (item as { focusMinutes?: number }).focusMinutes ?? 0,
          }))
      )
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === "done" ? 1 : -1;
        return a.focusMinutes - b.focusMinutes;
      })
      .slice(0, 8);
  }, [subjects.data, subjectName]);

  const dueFlashcards = useMemo(() => {
    const list = decks.data ?? [];
    const matched = subjectName
      ? list.filter(
          (d) =>
            (d.subject ?? "").toLowerCase().includes(subjectName) ||
            d.title.toLowerCase().includes(subjectName)
        )
      : [];
    const pool = matched.length ? matched : list;
    return pool.reduce((sum, d) => sum + (d.dueCount ?? 0), 0);
  }, [decks.data, subjectName]);

  const countdown = exam ? countdownParts(exam.examDate, nowMs) : null;
  const firstPrayer = prayer.data?.timings?.[0];

  if (!enabled || exams.isLoading) {
    return (
      <main
        dir="rtl"
        className="grid min-h-screen place-items-center bg-[#1e0d1b] p-6 text-[#fff3e5]"
      >
        <p className="text-sm text-[#ead9dd]">بنجهّز لك وضع ليلة الامتحان الهادئ…</p>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[radial-gradient(circle_at_top,#3f1d38_0%,#1e0d1b_65%,#140812_100%)] px-4 py-6 text-[#fff3e5] sm:px-8 sm:py-10"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/exams"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-[#ead9dd] transition hover:bg-white/10"
          >
            <ArrowRight className="h-4 w-4" />
            العودة إلى الامتحانات
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af5a]/35 bg-[#d4af5a]/10 px-3.5 py-1.5 text-xs font-bold text-[#d4af5a]">
            <Sparkles className="h-3.5 w-3.5" />
            وضع ليلة الامتحان — بدون تشتيت
          </span>
        </header>

        <section className="overflow-hidden rounded-[2.2rem] border border-[#d4af5a]/25 bg-white/[.04] p-6 backdrop-blur-sm sm:p-8">
          <div className="flex flex-col-reverse items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1 text-center sm:text-right">
              <p className="text-xs font-bold text-[#d4af5a]">
                {exam ? `امتحان ${exam.subject}` : "جلسة مراجعة مركّزة"}
              </p>
              <h1 className="mt-2 font-display text-3xl leading-snug sm:text-4xl">
                {countdown
                  ? countdown.expired
                    ? "بالتوفيق في امتحانك — توكّل على الله!"
                    : `باقي ${countdown.days} يوم · ${countdown.hours} س · ${countdown.minutes} د`
                  : "هدوء… تركيز… وتوكّل على الله"}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-[#ead9dd]">
                «اللَّهُمَّ إِنِّي أَسْأَلُكَ فَهْمَ النَّبِيِّينَ وَحِفْظَ الْمُرْسَلِينَ وَالْمَلَائِكَةِ الْمُقَرَّبِينَ»
              </p>
            </div>
            <picture className="shrink-0">
              <source srcSet={brandMascot.webp} type="image/webp" />
              <img
                src={brandMascot.png}
                alt="رفيق أجزخانة"
                className="tour-mascot-float h-24 w-24 object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,.5)] sm:h-28 sm:w-28"
              />
            </picture>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
          <div className="space-y-4">
            <FocusTimer
              initialMinutes={45}
              soundEnabled={settings.data?.soundEnabled ?? true}
              soundVolume={settings.data?.soundVolume ?? 70}
              onComplete={(durationMinutes) =>
                addFocus.mutate({
                  goal: exam ? `مراجعة ليلة امتحان ${exam.subject}` : "جلسة ليلة الامتحان",
                  durationMinutes,
                  activityType: "review",
                })
              }
            />

            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/flashcards"
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.06] p-4 transition hover:bg-white/[.1]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#4e7a74]/40 text-[#b8e2dc]">
                  <Layers className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <strong className="block text-sm">البطاقات</strong>
                  <small className="text-xs text-[#d4af5a]">{dueFlashcards} مستحقة</small>
                </span>
              </Link>
              <Link
                href="/today#worship-section"
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.06] p-4 transition hover:bg-white/[.1]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#d4af5a]/20 text-[#d4af5a]">
                  <MoonStar className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <strong className="block text-sm">صلاتك وذكرك</strong>
                  <small className="text-xs text-[#ead9dd]">
                    {firstPrayer ? `${firstPrayer.label} ${firstPrayer.time}` : "راجع مواقيتك"}
                  </small>
                </span>
              </Link>
            </div>
          </div>

          <section className="rounded-[2rem] border border-white/10 bg-white/[.05] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#d4af5a]">الأهم فالمهم</p>
                <h2 className="mt-1 font-display text-2xl">أولويات المراجعة</h2>
              </div>
              <BookOpen className="h-5 w-5 text-[#d4af5a]" />
            </div>
            <p className="mt-1.5 text-xs text-[#ead9dd]/80">
              مرتّبة بحيث تبدأ بالمحاضرات الأقل تركيزًا واللي لسه ما خلّصتهاش.
            </p>
            <div className="mt-4 space-y-2">
              {priorityLectures.length ? (
                priorityLectures.map((item) => {
                  const isDone = item.status === "done";
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItem.mutate({ id: item.id })}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-right transition ${
                        isDone
                          ? "border-white/5 bg-white/[.03] opacity-60"
                          : "border-white/12 bg-white/[.07] hover:border-[#d4af5a]/45"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                            isDone ? "bg-[#4e7a74] text-white" : "border border-white/30"
                          }`}
                        >
                          {isDone ? <Check className="h-3.5 w-3.5" /> : null}
                        </span>
                        <span className="min-w-0">
                          <strong className={`block truncate text-sm ${isDone ? "line-through" : ""}`}>
                            {item.title}
                          </strong>
                          <small className="text-[11px] text-[#ead9dd]/75">
                            {item.subjectTitle}
                          </small>
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#d4af5a]">
                        <Clock3 className="h-3.5 w-3.5" />
                        {item.focusMinutes} د
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-[#ead9dd]/80">
                  أضف محاضراتك في «خريطة مادتي» عشان تظهر لك هنا بالترتيب.
                </p>
              )}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}
