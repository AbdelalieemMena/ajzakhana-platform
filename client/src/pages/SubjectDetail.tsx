import React, { useState } from "react";
import { ArrowRight, BookOpen, CalendarDays, Check, Clock3, ExternalLink, FileText, Link2, Target } from "lucide-react";
import { Link, useRoute } from "wouter";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { AddStudyItemDialog } from "@/components/study/AddStudyItemDialog";
import { LectureStudyCard } from "@/components/study/LectureStudyCard";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";

const kindLabels: Record<string, string> = { item: "عنصر دراسي", exam: "امتحان", source: "مصدر", focus: "جلسة تركيز" };
const kindIcons: Record<string, typeof BookOpen> = { item: BookOpen, exam: CalendarDays, source: Link2, focus: Clock3 };
const activityLabels: Record<string, string> = { study: "مذاكرة", review: "مراجعة", problem_set: "حل مسائل", project: "مشروع", reading: "قراءة", planning: "تخطيط" };

export default function SubjectDetail() {
  const [, params] = useRoute("/subjects/:subjectId");
  const subjectId = Number(params?.subjectId);
  const enabled = Number.isInteger(subjectId) && subjectId > 0;
  const utils = trpc.useUtils();
  const settings = trpc.product.settings.get.useQuery(undefined, { enabled });
  const detail = trpc.product.study.detail.useQuery({ subjectId }, { enabled });
  const addItem = trpc.product.study.addItem.useMutation({
    onSuccess: () => {
      void utils.product.study.detail.invalidate({ subjectId });
      void utils.product.study.list.invalidate();
      toast.success("أُضيف العنصر إلى المادة.");
    },
    onError: (error) => toast.error(error.message || "تعذر إضافة العنصر الآن."),
  });
  const updateItemTarget = trpc.product.study.updateItemTarget.useMutation({
    onSuccess: () => {
      void utils.product.study.detail.invalidate({ subjectId });
      void utils.product.study.list.invalidate();
    },
    onError: (error) => toast.error(error.message || "تعذر تحديث الوقت المستهدف."),
  });
  // toggleItem flips server-side and takes no target state, so each item stays
  // locked until its request and the refetch after it settle; otherwise a
  // double tap flips it straight back.
  const [togglingItems, setTogglingItems] = useState<ReadonlySet<number>>(() => new Set());
  const lockItem = (id: number, on: boolean) => setTogglingItems(current => {
    const next = new Set(current);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  });
  const toggleItem = trpc.product.study.toggleItem.useMutation({
    onMutate: ({ id }) => lockItem(id, true),
    onSuccess: () => Promise.all([
      utils.product.study.detail.invalidate({ subjectId }),
      utils.product.study.list.invalidate(),
    ]),
    onError: (error) => toast.error(error.message || "تعذر تحديث حالة العنصر."),
    onSettled: (_data, _error, { id }) => lockItem(id, false),
  });
  const addFocus = trpc.product.today.addFocus.useMutation({
    onSuccess: () => {
      void utils.product.study.detail.invalidate({ subjectId });
      void utils.product.study.list.invalidate();
      void utils.product.today.get.invalidate();
    },
    onError: (error) => toast.error(error.message || "تعذر حفظ جلسة التركيز."),
  });

  if (detail.isLoading) {
    return (
      <DashboardLayout>
        <main dir="rtl" className="mx-auto max-w-6xl space-y-5">
          <Skeleton className="h-52 rounded-[2rem]" />
          <Skeleton className="h-[28rem] rounded-[2rem]" />
        </main>
      </DashboardLayout>
    );
  }
  if (detail.isError || !detail.data) {
    return (
      <DashboardLayout>
        <main dir="rtl" className="mx-auto max-w-6xl">
          <div className="rounded-[2rem] border border-dashed border-[#371931]/20 p-10 text-center dark:border-white/15">
            <p className="font-display text-2xl text-[#371931] dark:text-[#fff3e5]">تعذر فتح تفاصيل المادة</p>
            <Link href="/subjects" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#371931] px-5 py-3 text-sm font-bold text-[#fff3e5]">
              العودة إلى المواد <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </main>
      </DashboardLayout>
    );
  }

  const subject = detail.data;
  const lectures = subject.items.filter(item => item.itemType === "lecture");
  const examItems = subject.items.filter(item => item.itemType === "exam");

  return (
    <DashboardLayout>
      <main dir="rtl" className="mx-auto max-w-6xl space-y-6">
        <Link href="/subjects" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#705466] transition hover:text-[#371931] dark:text-[#9b7b3d] dark:hover:text-[#fff3e5]">
          <ArrowRight className="h-4 w-4" />العودة إلى خريطة المواد
        </Link>
        <header
          className="relative overflow-hidden rounded-[2.4rem] border border-[#9b7b3d]/20 bg-[linear-gradient(135deg,#ead9dd,#ead9dd_55%,#ead9dd)] p-7 dark:border-white/10 dark:bg-[linear-gradient(135deg,#371931,#5b334f_55%,#371931)] sm:p-10"
          style={{ borderRight: `10px solid ${subject.color}` }}
        >
          <div className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full border border-[#9b7b3d]/25" />
          <div className="relative">
            <p className="text-sm font-bold text-[#9b7b3d]">تفاصيل المادة · {subject.termTitle ?? "فصل غير محدد"}</p>
            <h1 className="mt-2 font-display text-5xl leading-tight text-[#371931] dark:text-[#fff3e5]">{subject.title}</h1>
            <p className="mt-3 max-w-2xl leading-8 text-[#705466] dark:text-[#fff3e5]">
              أضف محاضرة، ابدأ جلسة سريعة، وتابع الدقائق مقابل هدفك. كل جلسة تُحفظ هنا على المحاضرة نفسها.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold text-[#5b334f] dark:text-[#9b7b3d]">
              <span className="rounded-full bg-white/60 px-3 py-2 dark:bg-white/10">{subject.totalFocusMinutes} دقيقة تركيز</span>
              <span className="rounded-full bg-white/60 px-3 py-2 dark:bg-white/10">{lectures.length} محاضرات</span>
              <span className="rounded-full bg-white/60 px-3 py-2 dark:bg-white/10">{subject.exams.length} امتحانات</span>
              <span className="rounded-full bg-white/60 px-3 py-2 dark:bg-white/10">{subject.sources.length} مصادر</span>
            </div>
          </div>
        </header>

        <section className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-5 dark:border-white/10 dark:bg-white/5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold text-[#9b7b3d]">المحاضرات وجلساتها</p>
              <h2 className="font-display text-3xl text-[#371931] dark:text-[#fff3e5]">وقت كل محاضرة في مكانه</h2>
            </div>
            <div className="sm:w-56">
              <AddStudyItemDialog
                subjectTitle={subject.title}
                pending={addItem.isPending}
                onCreate={input => addItem.mutateAsync({ subjectId: subject.id, ...input })}
              />
            </div>
          </div>
          <div className="mt-5 grid gap-3">
            {lectures.length ? lectures.map(item => (
              <LectureStudyCard
                key={item.id}
                item={item}
                subjectId={subject.id}
                subjectTitle={subject.title}
                soundEnabled={settings.data?.soundEnabled ?? true}
                soundVolume={settings.data?.soundVolume ?? 70}
                onToggle={() => {
                  if (!togglingItems.has(item.id)) toggleItem.mutate({ id: item.id });
                }}
                onUpdateTarget={targetMinutes => updateItemTarget.mutate({ id: item.id, targetMinutes })}
                onCompleteSession={input => addFocus.mutate({ ...input, activityType: "study" })}
              />
            )            ) : (
              <p className="rounded-2xl border border-dashed border-[#371931]/15 p-8 text-center text-sm text-[#705466] dark:border-white/15 dark:text-[#fff3e5]">
                لا محاضرات بعد. افتح النافذة وأضف أول محاضرة بوقتها المستهدف.
              </p>
            )}
            {examItems.length ? (
              <div className="mt-4 space-y-2">
                {examItems.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={togglingItems.has(item.id)}
                    onClick={() => toggleItem.mutate({ id: item.id })}
                    className="flex w-full items-center justify-between rounded-xl bg-[#ead9dd] p-3 text-right disabled:opacity-60 dark:bg-white/10"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`grid h-6 w-6 place-items-center rounded-full ${item.status === "done" ? "bg-[#371931] text-[#fff3e5]" : "border border-[#371931]/20 dark:border-white/20"}`}>
                        {item.status === "done" ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                      <span className={item.status === "done" ? "line-through text-[#705466]" : "font-semibold text-[#5b334f] dark:text-[#fff3e5]"}>{item.title}</span>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-[#705466]"><CalendarDays className="h-3.5 w-3.5" />اختبار</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
          <div className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-5 dark:border-white/10 dark:bg-white/5 sm:p-7">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#9b7b3d]">سجل المادة</p>
                <h2 className="font-display text-3xl text-[#371931] dark:text-[#fff3e5]">خطك الزمني</h2>
              </div>
              <Target className="h-6 w-6 text-[#5b334f]" />
            </div>
            {subject.timeline.length ? (
              <div className="relative mt-7 space-y-5 before:absolute before:right-[1.1rem] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-[#371931]/15 dark:before:bg-white/15">
                {subject.timeline.map(event => {
                  const Icon = kindIcons[event.kind] ?? FileText;
                  return (
                    <article key={event.id} className="relative flex gap-4">
                      <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#371931] text-[#9b7b3d] shadow-sm">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1 rounded-2xl bg-[#ead9dd] p-4 dark:bg-white/10">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#9b7b3d]">
                            {kindLabels[event.kind] ?? "نشاط"}
                            {event.activityType ? ` · ${activityLabels[event.activityType] ?? event.activityType}` : ""}
                          </span>
                          <time className="text-[11px] text-[#705466] dark:text-[#fff3e5]">
                            {new Date(event.date).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}
                          </time>
                        </div>
                        <h3 className="mt-1 font-bold text-[#5b334f] dark:text-[#fff3e5]">{event.title}</h3>
                        {event.notes ? <p className="mt-1 text-xs leading-6 text-[#705466]">{event.notes}</p> : null}
                        {event.durationMinutes ? <p className="mt-2 text-xs text-[#5b334f]">{event.durationMinutes} دقيقة</p> : null}
                        {event.url ? (
                          <a href={event.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#705466] underline-offset-4 hover:underline dark:text-[#9b7b3d]">
                            فتح المصدر <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#371931]/15 p-10 text-center text-sm text-[#705466] dark:border-white/15 dark:text-[#fff3e5]">
                لم يبدأ خط هذه المادة بعد. أضف محاضرة أو جلسة تركيز أو موعد امتحان.
              </div>
            )}
          </div>
          <aside className="space-y-4">
            <div className="rounded-[2rem] bg-[#371931] p-6 text-[#fff3e5]">
              <p className="text-xs font-bold text-[#9b7b3d]">المواعيد القادمة</p>
              <h2 className="mt-2 font-display text-2xl">الامتحانات</h2>
              <div className="mt-4 space-y-3">
                {subject.exams.length ? subject.exams.map(exam => (
                  <div key={exam.id} className="border-b border-white/10 pb-3 last:border-0">
                    <p className="font-bold">{exam.title}</p>
                    <p className="mt-1 text-xs text-[#fff3e5]">{new Date(exam.scheduledFor).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}</p>
                  </div>
                )) : <p className="text-sm text-[#fff3e5]">لا توجد امتحانات مسجلة بعد.</p>}
              </div>
            </div>
            <div className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-bold text-[#9b7b3d]">المصادر المرتبطة</p>
              <div className="mt-3 space-y-2">
                {subject.sources.length ? subject.sources.map(source => (
                  <a key={source.id} href={source.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-[#ead9dd] p-3 text-sm font-bold text-[#5b334f] hover:bg-[#ead9dd] dark:bg-white/10 dark:text-[#fff3e5]">
                    <span className="truncate">{source.name}</span>
                    <ExternalLink className="h-4 w-4 shrink-0" />
                  </a>
                )) : <p className="text-sm text-[#705466] dark:text-[#fff3e5]">أضف مصدرًا من قسم مصادري المفضلة واربطه بهذه المادة.</p>}
              </div>
            </div>
          </aside>
        </section>
      </main>
    </DashboardLayout>
  );
}
