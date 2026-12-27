import React, { useEffect, useState } from "react";
import { BookOpen, CalendarDays, Check, ClipboardList, Plus, Trophy } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { AddStudyItemDialog } from "@/components/study/AddStudyItemDialog";
import { LectureStudyCard } from "@/components/study/LectureStudyCard";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { formatLinkedFocusSession } from "@/lib/productPresentation";
import { resolveUserExperience } from "@shared/userExperience";

const activityLabels: Record<string, string> = {
  study: "مذاكرة",
  review: "مراجعة",
  problem_set: "حل مسائل",
  project: "مشروع",
  reading: "قراءة",
  planning: "تخطيط",
};

// Handles both <input type="date"> ("YYYY-MM-DD") and
// <input type="datetime-local"> ("YYYY-MM-DDTHH:mm") without creating Invalid Date.
function parseInputDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const candidate = trimmed.includes("T") ? new Date(trimmed) : new Date(`${trimmed}T12:00:00`);
  if (Number.isNaN(candidate.getTime())) return null;
  const year = candidate.getFullYear();
  if (year < 2000 || year > 2100) return null;
  return candidate;
}

export default function Subjects() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const study = trpc.product.study.list.useQuery(undefined, { enabled: Boolean(user) });
  const terms = trpc.product.academic.terms.useQuery(undefined, { enabled: Boolean(user) });
  const exams = trpc.product.academic.exams.useQuery(undefined, { enabled: Boolean(user) });
  const academic = trpc.profile.getAcademic.useQuery(undefined, { enabled: Boolean(user) });
  const experience = resolveUserExperience(
    academic.data as { userCategory?: string | null; studentLevel?: string | null } | null | undefined
  );
  const isGrad = experience === "graduate";
  const isHs = experience === "high_school";

  const copy = {
    kicker: isGrad ? "تعلّمي وتطويري" : "مذاكرتي",
    title: isGrad ? "مساراتي وكورساتي." : "خريطة فصلك الدراسي.",
    subtitle: isGrad
      ? "اربط كورساتك ومشاريعك بمواعيد أهدافك وجلسات التركيز، عشان تشوف تقدمك في صورة واحدة."
      : "اربط المواد بالامتحانات والجلسات، حتى تعرف ما أنجزته وما يستحق خطوتك التالية.",
    unitPlural: isGrad ? "مسارات" : "مواد",
    milestonePlural: isGrad ? "أهداف" : "امتحانات",
    termsKicker: isGrad ? "المرحلة الحالية" : "الإطار الأكاديمي",
    termsTitle: isGrad ? "مراحل وخطط التعلّم" : "فصولك الدراسية",
    termPlaceholder: isGrad ? "مثال: خطة الربع الأول" : "مثال: خريف 2026",
    termCurrentLabel: isGrad ? "المرحلة الحالية" : "الفصل الحالي",
    termAddBtn: isGrad ? "إضافة مرحلة" : "إضافة فصل دراسي",
    newSubjectKicker: isGrad ? "مسار أو كورس جديد" : "مادة جديدة",
    newSubjectTitle: isGrad ? "ابدأ بمسار واحد" : "ابدأ بمادة واحدة",
    subjectPlaceholder: isGrad ? "اسم الكورس أو المهارة" : "اسم المادة",
    noTermLabel: isGrad ? "بدون مرحلة محددة" : "بدون فصل محدد",
    addSubjectBtn: isGrad ? "أضف المسار" : "أضف المادة",
    newSubjectHint: isGrad
      ? "كل مسار بيجمع دروسك ومواعيد أهدافك ودقايق تركيزك في مكان واحد."
      : "كل مادة تصبح مساحة تجمع المحاضرات والامتحانات ووقت التركيز، بدل أن تبقى قائمة منفصلة.",
    examsKicker: "المواعيد الحاسمة",
    examsTitle: isGrad ? "الأهداف والمواعيد القادمة" : "الامتحانات القادمة",
    examSelectLabel: isGrad ? "اختر المسار" : "اختر المادة",
    examPlaceholder: isGrad ? "اسم الهدف أو التسليم" : "اسم الامتحان",
    examNotesPlaceholder: isGrad
      ? "ملاحظة اختيارية: تفاصيل الهدف أو متطلبات التسليم"
      : "ملاحظة اختيارية: الفصول الداخلة أو شكل الاختبار",
    examEmpty: isGrad
      ? "سجّل أول هدف أو موعد مهم حتى يظهر هنا."
      : "سجّل أول امتحان حتى يظهر موعده في لوحة اليوم.",
    addItemTrigger: isGrad ? "أضف درسًا أو مهمة" : isHs ? "أضف حصة" : "أضف محاضرة",
    itemNoun: isGrad ? "درس" : isHs ? "حصة" : "محاضرة",
    emptyTitle: isGrad ? "ابدأ بأول مسار أو كورس" : "ابدأ بأول مادة",
    emptyBody: isGrad
      ? "أضف أول كورس أو مهارة من فوق، أو ارجع للوحة اليوم وجهّز أول جلسة 25 دقيقة."
      : "أضف مادة من هنا، أو ارجع ليومك وأكمل الخطوات الثلاث: كلية، محاضرة، جلسة 25 دقيقة.",
  };

  // Forms clear only once the server has the entry, so a failed save keeps what was typed.
  const addTerm = trpc.product.academic.addTerm.useMutation({
    onSuccess: () => {
      setTermTitle("");
      setTermStartsAt("");
      setTermEndsAt("");
      void utils.product.academic.terms.invalidate();
      toast.success(isGrad ? "أُضيفت المرحلة بنجاح." : "أُضيف الفصل الدراسي.");
    },
    onError: (error) => toast.error(error.message || "تعذر إضافة الفصل الدراسي."),
  });
  const addSubject = trpc.product.study.addSubject.useMutation({
    onSuccess: () => {
      setSubjectTitle("");
      void utils.product.study.list.invalidate();
      toast.success(isGrad ? "أُضيف المسار." : "أُضيفت المادة.");
    },
    onError: (error) => toast.error(error.message || "تعذر إضافة المادة."),
  });
  const addExam = trpc.product.academic.addExam.useMutation({
    onSuccess: () => {
      setExamTitle("");
      setExamDate("");
      setExamNotes("");
      void utils.product.academic.exams.invalidate();
      void utils.product.study.list.invalidate();
      toast.success(isGrad ? "تم تسجيل الموعد." : "تم تسجيل الامتحان.");
    },
    onError: (error) => toast.error(error.message || "تعذر تسجيل الامتحان."),
  });
  const settings = trpc.product.settings.get.useQuery(undefined, { enabled: Boolean(user) });
  const addItem = trpc.product.study.addItem.useMutation({
    onSuccess: () => {
      void utils.product.study.list.invalidate();
      toast.success("أُضيف العنصر بنجاح.");
    },
    onError: (error) => toast.error(error.message || "تعذر إضافة العنصر الآن."),
  });
  const updateItemTarget = trpc.product.study.updateItemTarget.useMutation({
    onSuccess: () => void utils.product.study.list.invalidate(),
    onError: (error) => toast.error(error.message || "تعذر تحديث الوقت المستهدف."),
  });
  const addFocus = trpc.product.today.addFocus.useMutation({
    onSuccess: () => {
      void utils.product.study.list.invalidate();
      void utils.product.today.get.invalidate();
    },
    onError: (error) => toast.error(error.message || "تعذر حفظ جلسة التركيز."),
  });

  // Lock each toggled id until its request and refetch settle so double taps cannot flip back.
  const [togglingItems, setTogglingItems] = useState<ReadonlySet<number>>(() => new Set());
  const [togglingExams, setTogglingExams] = useState<ReadonlySet<number>>(() => new Set());
  const lock = (set: typeof setTogglingItems, id: number, on: boolean) =>
    set((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const toggleItem = trpc.product.study.toggleItem.useMutation({
    onMutate: ({ id }) => lock(setTogglingItems, id, true),
    onSuccess: () => utils.product.study.list.invalidate(),
    onError: (error) => toast.error(error.message || "تعذر تحديث العنصر."),
    onSettled: (_data, _error, { id }) => lock(setTogglingItems, id, false),
  });
  const toggleExam = trpc.product.academic.toggleExam.useMutation({
    onMutate: ({ id }) => lock(setTogglingExams, id, true),
    onSuccess: () =>
      Promise.all([utils.product.academic.exams.invalidate(), utils.product.study.list.invalidate()]),
    onError: (error) => toast.error(error.message || "تعذر تحديث حالة الامتحان."),
    onSettled: (_data, _error, { id }) => lock(setTogglingExams, id, false),
  });
  const itemToggling = (id: number) => togglingItems.has(id);
  const examToggling = (id: number) => togglingExams.has(id);

  const [termTitle, setTermTitle] = useState("");
  const [termStartsAt, setTermStartsAt] = useState("");
  const [termEndsAt, setTermEndsAt] = useState("");
  const [termCurrent, setTermCurrent] = useState(true);
  const [subjectTitle, setSubjectTitle] = useState("");
  const [subjectTermId, setSubjectTermId] = useState("");
  const [examSubjectId, setExamSubjectId] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examNotes, setExamNotes] = useState("");

  // Default new subjects to the active term when loaded.
  useEffect(() => {
    if (subjectTermId || !terms.data?.length) return;
    const currentTerm = terms.data.find((t) => t.isCurrent);
    if (currentTerm) setSubjectTermId(String(currentTerm.id));
  }, [terms.data, subjectTermId]);

  // Default exam subject when only one subject exists.
  useEffect(() => {
    if (examSubjectId || !study.data?.length) return;
    if (study.data.length === 1) setExamSubjectId(String(study.data[0].id));
  }, [study.data, examSubjectId]);

  const createTerm = () => {
    const trimmed = termTitle.trim();
    if (trimmed.length < 2 || !termStartsAt || !termEndsAt) {
      toast.error("أكمل الاسم وتاريخ البداية والنهاية أولًا.");
      return;
    }
    const startsAt = parseInputDate(termStartsAt);
    const endsAt = parseInputDate(termEndsAt);
    if (!startsAt || !endsAt) {
      toast.error("اكتب تاريخ بداية ونهاية صحيحين (بين سنة 2000 و2100).");
      return;
    }
    if (endsAt <= startsAt) {
      toast.error("تاريخ النهاية لازم يكون بعد تاريخ البداية.");
      return;
    }
    if (addTerm.isPending) return;
    addTerm.mutate({ title: trimmed, startsAt, endsAt, isCurrent: termCurrent });
  };

  const createSubject = () => {
    const trimmed = subjectTitle.trim();
    if (trimmed.length < 2) {
      toast.error(isGrad ? "اكتب اسم المسار أو الكورس (حرفان على الأقل)." : "اكتب اسم المادة (حرفان على الأقل).");
      return;
    }
    if (addSubject.isPending) return;
    addSubject.mutate({
      title: trimmed,
      termId: subjectTermId ? Number(subjectTermId) : null,
      color: "#705466",
    });
  };

  const createExam = () => {
    const trimmed = examTitle.trim();
    if (!examSubjectId || trimmed.length < 2 || !examDate) {
      toast.error(
        isGrad ? "اختر المسار واكتب اسم الهدف وموعده." : "أكمل المادة واسم الامتحان وموعده."
      );
      return;
    }
    const scheduledFor = parseInputDate(examDate);
    if (!scheduledFor) {
      toast.error("تاريخ أو وقت الموعد غير صحيح — اختر تاريخًا من القائمة.");
      return;
    }
    if (addExam.isPending) return;
    addExam.mutate({
      subjectId: Number(examSubjectId),
      title: trimmed,
      scheduledFor,
      notes: examNotes.trim() || null,
    });
  };

  const formatExamDate = (raw: Date | string) => {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime()) || d.getUTCFullYear() < 2000) return "بدون تاريخ صحيح";
    return d.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
  };

  if (user && (study.isLoading || terms.isLoading || exams.isLoading)) {
    return (
      <DashboardLayout>
        <LoadingState />
      </DashboardLayout>
    );
  }
  if (user && (study.isError || terms.isError || exams.isError)) {
    return (
      <DashboardLayout>
        <ErrorState
          retry={() => {
            void study.refetch();
            void terms.refetch();
            void exams.refetch();
          }}
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <main className="mx-auto max-w-6xl space-y-7" dir="rtl">
        <header className="relative overflow-hidden rounded-[2.4rem] border border-[#9b7b3d]/20 bg-[linear-gradient(135deg,#ead9dd_0%,#f2e5e8_100%)] p-7 shadow-[0_22px_65px_rgba(55,25,49,.1)] dark:border-white/10 dark:bg-[linear-gradient(135deg,#371931_0%,#5b334f_55%,#371931_100%)] sm:p-9">
          <div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full border border-[#9b7b3d]/25" />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-bold text-[#9b7b3d]">{copy.kicker}</p>
              <h1 className="mt-2 font-display text-4xl leading-tight text-[#371931] dark:text-[#fff3e5] sm:text-5xl">
                {copy.title}
              </h1>
              <p className="mt-2 max-w-xl text-[#705466] dark:text-[#ead9dd]">{copy.subtitle}</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#5b334f] dark:text-[#d4af5a]">
              <span className="h-2 w-2 rounded-full bg-[#9b7b3d]" /> {study.data?.length ?? 0}{" "}
              {copy.unitPlural} · {exams.data?.length ?? 0} {copy.milestonePlural}
            </div>
          </div>
        </header>

        <section className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
          <section className="min-w-0 rounded-[2rem] border border-[#371931]/10 bg-white/55 p-5 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ead9dd] text-[#705466] dark:bg-white/10 dark:text-[#d4af5a]">
                <CalendarDays className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#9b7b3d]">{copy.termsKicker}</p>
                <h2 className="font-display text-2xl text-[#371931] dark:text-[#fff3e5]">
                  {copy.termsTitle}
                </h2>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {terms.data?.length ? (
                terms.data.map((term) => (
                  <div
                    key={term.id}
                    className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 ${
                      term.isCurrent
                        ? "bg-[#371931] text-[#fff3e5]"
                        : "bg-[#ead9dd] text-[#5b334f] dark:bg-white/10 dark:text-[#fff3e5]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold">{term.title}</p>
                      <p className="mt-1 text-[11px] opacity-80">
                        {new Date(term.startsAt).toLocaleDateString("ar-EG")} —{" "}
                        {new Date(term.endsAt).toLocaleDateString("ar-EG")}
                      </p>
                    </div>
                    {term.isCurrent ? (
                      <span className="shrink-0 rounded-full bg-[#9b7b3d] px-2.5 py-1 text-[10px] font-bold text-[#fff3e5]">
                        الحالي
                      </span>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-[#371931]/15 p-3 text-center text-xs text-[#705466] dark:border-white/15 dark:text-[#ead9dd]">
                  أضف أول مرحلة لتبني خريطتك.
                </p>
              )}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <input
                value={termTitle}
                onChange={(event) => setTermTitle(event.target.value)}
                placeholder={copy.termPlaceholder}
                className="min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-sm text-[#371931] outline-none placeholder:text-[#705466]/70 dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5] dark:placeholder:text-[#ead9dd]/60"
              />
              <label className="flex min-w-0 cursor-pointer items-center gap-2 rounded-xl bg-[#ead9dd] px-3 py-2 text-xs font-bold text-[#5b334f] dark:bg-white/10 dark:text-[#fff3e5]">
                <input
                  type="checkbox"
                  checked={termCurrent}
                  onChange={(event) => setTermCurrent(event.target.checked)}
                />{" "}
                {copy.termCurrentLabel}
              </label>
              <label className="min-w-0 text-[11px] font-bold text-[#705466] dark:text-[#ead9dd]">
                من
                <input
                  type="date"
                  value={termStartsAt}
                  onChange={(event) => setTermStartsAt(event.target.value)}
                  className="mt-1 w-full min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-xs text-[#371931] dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5] dark:[color-scheme:dark]"
                />
              </label>
              <label className="min-w-0 text-[11px] font-bold text-[#705466] dark:text-[#ead9dd]">
                إلى
                <input
                  type="date"
                  value={termEndsAt}
                  onChange={(event) => setTermEndsAt(event.target.value)}
                  className="mt-1 w-full min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-xs text-[#371931] dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5] dark:[color-scheme:dark]"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={createTerm}
              disabled={addTerm.isPending}
              className="mt-3 min-h-11 w-full rounded-xl bg-[#371931] px-4 py-2.5 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              {addTerm.isPending ? "جارٍ الحفظ…" : copy.termAddBtn}
            </button>
          </section>

          <section className="min-w-0 rounded-[2rem] border border-[#371931]/10 bg-[#371931] p-5 text-[#fff3e5] shadow-[0_18px_50px_rgba(55,25,49,.14)]">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[#d4af5a]">
                <Plus className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#d4af5a]">{copy.newSubjectKicker}</p>
                <h2 className="font-display text-2xl">{copy.newSubjectTitle}</h2>
              </div>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_.8fr_auto]">
              <input
                value={subjectTitle}
                onChange={(event) => setSubjectTitle(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && createSubject()}
                placeholder={copy.subjectPlaceholder}
                className="min-w-0 rounded-xl border border-white/15 bg-white/10 px-3 py-3 text-sm text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/65 focus:border-[#d4af5a]"
              />
              <select
                value={subjectTermId}
                onChange={(event) => setSubjectTermId(event.target.value)}
                className="min-w-0 rounded-xl border border-white/15 bg-white/10 px-3 py-3 text-sm text-[#fff3e5] outline-none focus:border-[#d4af5a]"
              >
                <option className="text-[#371931]" value="">
                  {copy.noTermLabel}
                </option>
                {terms.data?.map((term) => (
                  <option className="text-[#371931]" key={term.id} value={term.id}>
                    {term.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={createSubject}
                disabled={addSubject.isPending}
                className="min-h-11 rounded-xl bg-[#d4af5a] px-5 py-2.5 text-sm font-bold text-[#241021] transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                {addSubject.isPending ? "جارٍ الإضافة…" : copy.addSubjectBtn}
              </button>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#ead9dd]">{copy.newSubjectHint}</p>
          </section>
        </section>

        <section className="min-w-0 rounded-[2rem] border border-[#371931]/10 bg-white/55 p-5 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ead9dd] text-[#705466] dark:bg-white/10 dark:text-[#d4af5a]">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#9b7b3d]">{copy.examsKicker}</p>
              <h2 className="font-display text-2xl text-[#371931] dark:text-[#fff3e5]">
                {copy.examsTitle}
              </h2>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {exams.data?.length ? (
              exams.data.map(({ exam, subjectTitle }) => {
                const isDone = exam.status === "done";
                return (
                  <button
                    key={exam.id}
                    type="button"
                    aria-pressed={isDone}
                    disabled={examToggling(exam.id)}
                    onClick={() => toggleExam.mutate({ id: exam.id })}
                    className={`flex min-w-0 items-center justify-between gap-3 rounded-xl p-3.5 text-right transition hover:-translate-y-0.5 disabled:opacity-60 ${
                      isDone
                        ? "bg-[#4e7a74] text-[#fff3e5]"
                        : "bg-[#ead9dd] text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]"
                    }`}
                  >
                    <span className="min-w-0">
                      <strong className={`block truncate ${isDone ? "line-through opacity-90" : ""}`}>
                        {exam.title}
                      </strong>
                      <small className="mt-1 block text-xs opacity-80">
                        {subjectTitle} · {formatExamDate(exam.scheduledFor)}
                      </small>
                    </span>
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                        isDone ? "bg-white/20 text-[#fff3e5]" : "border border-[#371931]/20 dark:border-white/20"
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </span>
                  </button>
                );
              })
            ) : (
              <p className="rounded-xl border border-dashed border-[#371931]/15 p-4 text-center text-xs text-[#705466] sm:col-span-2 dark:border-white/15 dark:text-[#ead9dd]">
                {copy.examEmpty}
              </p>
            )}
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-[.8fr_1fr_1fr_auto]">
            <select
              value={examSubjectId}
              onChange={(event) => setExamSubjectId(event.target.value)}
              className="min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-sm text-[#371931] dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
            >
              <option className="text-[#371931]" value="">
                {copy.examSelectLabel}
              </option>
              {study.data?.map((subject) => (
                <option className="text-[#371931]" key={subject.id} value={subject.id}>
                  {subject.title}
                </option>
              ))}
            </select>
            <input
              value={examTitle}
              onChange={(event) => setExamTitle(event.target.value)}
              placeholder={copy.examPlaceholder}
              className="min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-sm text-[#371931] outline-none placeholder:text-[#705466]/70 dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5] dark:placeholder:text-[#ead9dd]/60"
            />
            <input
              type="datetime-local"
              value={examDate}
              onChange={(event) => setExamDate(event.target.value)}
              className="min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-xs text-[#371931] dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5] dark:[color-scheme:dark]"
            />
            <button
              type="button"
              onClick={createExam}
              disabled={addExam.isPending}
              className="min-h-11 rounded-xl bg-[#371931] px-5 py-2 text-sm font-bold text-[#fff3e5] disabled:opacity-60"
            >
              {addExam.isPending ? "جارٍ التسجيل…" : "تسجيل"}
            </button>
          </div>
          <textarea
            value={examNotes}
            onChange={(event) => setExamNotes(event.target.value)}
            placeholder={copy.examNotesPlaceholder}
            className="mt-2 min-h-16 w-full resize-none rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-sm text-[#371931] outline-none placeholder:text-[#705466]/70 dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5] dark:placeholder:text-[#ead9dd]/60"
          />
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
          {study.data?.length ? (
            study.data.map((subject) => {
              const done = subject.items.filter((item) => item.status === "done").length;
              const itemPercent = subject.items.length
                ? Math.round((done / subject.items.length) * 100)
                : 0;
              return (
                <article
                  key={subject.id}
                  className="min-w-0 overflow-hidden rounded-[2rem] border border-[#371931]/10 bg-white/50 dark:border-white/10 dark:bg-white/5"
                >
                  <div
                    className="border-b border-[#371931]/10 p-6 dark:border-white/10"
                    style={{ borderRight: `8px solid ${subject.color}` }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="font-display text-3xl text-[#371931] dark:text-[#fff3e5]">
                            {subject.title}
                          </h2>
                          <Link
                            href={`/subjects/${subject.id}`}
                            className="rounded-full bg-[#ead9dd] px-3 py-1.5 text-[11px] font-bold text-[#705466] transition hover:-translate-y-0.5 dark:bg-white/10 dark:text-[#d4af5a]"
                          >
                            التفاصيل
                          </Link>
                        </div>
                        <p className="mt-2 text-sm text-[#705466] dark:text-[#ead9dd]">
                          {subject.termTitle ?? copy.noTermLabel} · {done}/{subject.items.length} عناصر ·{" "}
                          {subject.totalFocusMinutes} دقيقة تركيز
                        </p>
                      </div>
                      <BookOpen className="h-5 w-5 shrink-0 text-[#705466] dark:text-[#d4af5a]" />
                    </div>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#ead9dd] dark:bg-white/10">
                        <div className="h-full bg-[#9b7b3d]" style={{ width: `${itemPercent}%` }} />
                      </div>
                      <span className="text-xs font-bold text-[#705466] dark:text-[#d4af5a]">
                        {itemPercent}%
                      </span>
                    </div>
                  </div>
                  <div className="space-y-3 p-5">
                    {subject.items.map((item) =>
                      item.itemType === "lecture" ? (
                        <LectureStudyCard
                          key={item.id}
                          item={item}
                          subjectId={subject.id}
                          soundEnabled={settings.data?.soundEnabled ?? true}
                          soundVolume={settings.data?.soundVolume ?? 70}
                          onToggle={() => {
                            if (!itemToggling(item.id)) toggleItem.mutate({ id: item.id });
                          }}
                          onUpdateTarget={(targetMinutes) =>
                            updateItemTarget.mutate({ id: item.id, targetMinutes })
                          }
                          onCompleteSession={(input) =>
                            addFocus.mutate({ ...input, activityType: "study" })
                          }
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleItem.mutate({ id: item.id })}
                          disabled={itemToggling(item.id)}
                          key={item.id}
                          className="flex w-full items-center justify-between rounded-xl bg-[#ead9dd] p-3 text-right disabled:opacity-60 dark:bg-white/10"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                                item.status === "done"
                                  ? "bg-[#371931] text-[#fff3e5]"
                                  : "border border-[#371931]/20 dark:border-white/20"
                              }`}
                            >
                              {item.status === "done" ? <Check className="h-3.5 w-3.5" /> : null}
                            </span>
                            <span
                              className={`truncate ${
                                item.status === "done"
                                  ? "text-[#705466] line-through dark:text-[#ead9dd]/65"
                                  : "font-semibold text-[#5b334f] dark:text-[#fff3e5]"
                              }`}
                            >
                              {item.title}
                            </span>
                          </div>
                          <span className="flex shrink-0 items-center gap-1 text-xs text-[#705466] dark:text-[#ead9dd]">
                            <CalendarDays className="h-3.5 w-3.5" />
                            اختبار
                          </span>
                        </button>
                      )
                    )}
                    {subject.exams.length ? (
                      <div className="rounded-2xl bg-[#ead9dd] p-3 text-[#5b334f] dark:bg-[#2a1525] dark:text-[#d4af5a]">
                        <p className="text-xs font-bold">{copy.examsTitle}</p>
                        {subject.exams.map((exam) => (
                          <p key={exam.id} className="mt-1 text-xs">
                            {exam.title} · {formatExamDate(exam.scheduledFor)}
                          </p>
                        ))}
                      </div>
                    ) : null}
                    {subject.sessions.length ? (
                      <div className="rounded-2xl bg-[#ead9dd] p-3 dark:bg-white/10">
                        <p className="text-xs font-bold text-[#705466] dark:text-[#d4af5a]">
                          جلسات مرتبطة
                        </p>
                        <div className="mt-2 space-y-2">
                          {subject.sessions.map((session) => {
                            const view = formatLinkedFocusSession(session);
                            return (
                              <div
                                key={session.id}
                                className="flex items-center justify-between gap-3 text-sm"
                              >
                                <span className="truncate font-semibold text-[#5b334f] dark:text-[#fff3e5]">
                                  {view.label}
                                  <small className="mr-2 text-xs font-normal text-[#705466] dark:text-[#ead9dd]/80">
                                    {activityLabels[session.activityType] ?? "مذاكرة"}
                                  </small>
                                </span>
                                <span className="mr-3 shrink-0 text-xs text-[#705466] dark:text-[#ead9dd]">
                                  {view.duration}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-[#371931]/12 p-3 text-center text-xs text-[#705466] dark:border-white/15 dark:text-[#ead9dd]">
                        ابدأ جلسة سريعة من بطاقة ال{copy.itemNoun}، أو اربط جلسة من لوحة اليوم.
                      </p>
                    )}
                    <AddStudyItemDialog
                      subjectTitle={subject.title}
                      triggerLabel={copy.addItemTrigger}
                      pending={addItem.isPending}
                      onCreate={(input) => addItem.mutateAsync({ subjectId: subject.id, ...input })}
                    />
                  </div>
                </article>
              );
            })
          ) : (
            <div className="rounded-[2rem] border border-dashed border-[#371931]/20 bg-white/30 p-12 text-center lg:col-span-2 dark:border-white/15 dark:bg-white/5">
              <Trophy className="mx-auto h-8 w-8 text-[#9b7b3d]" />
              <h2 className="mt-4 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">
                {copy.emptyTitle}
              </h2>
              <p className="mt-2 text-[#705466] dark:text-[#ead9dd]">{copy.emptyBody}</p>
              <Link
                href="/today"
                className="mt-5 inline-flex rounded-full bg-[#371931] px-5 py-2.5 text-sm font-bold text-[#fff3e5]"
              >
                أول يومك من لوحة اليوم
              </Link>
            </div>
          )}
        </section>
      </main>
    </DashboardLayout>
  );
}

function LoadingState() {
  return (
    <div className="grid min-h-[55vh] place-items-center" dir="rtl">
      <div className="rounded-[2rem] border border-[#371931]/10 bg-white/45 px-8 py-10 text-center dark:border-white/10 dark:bg-white/5">
        <BookOpen className="mx-auto h-7 w-7 animate-pulse text-[#705466]" />
        <p className="mt-4 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">
          نفتح خريطة مساراتك…
        </p>
      </div>
    </div>
  );
}

function ErrorState({ retry }: { retry: () => void }) {
  return (
    <div className="grid min-h-[55vh] place-items-center" dir="rtl">
      <div className="rounded-[2rem] border border-[#5b334f]/30 bg-[#ead9dd] px-8 py-10 text-center dark:bg-[#5b334f]">
        <p className="font-display text-3xl text-[#371931] dark:text-[#fff3e5]">
          تعذر تحميل خريطة المواد
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-5 rounded-full bg-[#371931] px-5 py-2.5 font-bold text-[#fff3e5]"
        >
          إعادة المحاولة
        </button>
      </div>
    </div>
  );
}
