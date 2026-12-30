// Student study-flow widgets for /today:
// 1. EnergyModeBar ("طاقة النهاردة": فايق / متوسط / تعبان) + tomorrow's morning note
// 2. ResumeLastLectureCard ("كمّل من حيث وقفت" + "ابدأ 5 دقايق بس")
// 3. DueLecturesReviewCard ("مراجعة المحاضرات النهاردة" spaced review)
// 4. EveningWrapUpModal ("قفلة اليوم" 30-second nightly closeout with mascot)
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "wouter";
import {
  BatteryCharging,
  BatteryLow,
  BatteryMedium,
  BookOpen,
  Check,
  ChevronLeft,
  Flame,
  MoonStar,
  Play,
  RefreshCw,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { brandMascot } from "@/lib/brandAssets";
import { readDailyFocusLog } from "@/lib/persistentFocusStore";
import {
  ENERGY_MODE_PREFIX,
  LAST_LECTURE_KEY,
  LECTURE_META_KEY,
  STUDY_FLOW_EVENT,
  TOMORROW_TASK_KEY,
  readAllLectureMeta,
  readEnergyMode,
  readLastLecture,
  readTomorrowTask,
  setLectureMastery,
  writeEnergyMode,
  writeTomorrowTask,
  type EnergyMode,
  type LastVisitedLecture,
  type LectureFlowMeta,
} from "@/lib/studyFlowStore";
import {
  LECTURE_MASTERY_META,
  addDaysToDateKey,
  isLectureDueForReview,
  type LectureMastery,
} from "@shared/studyFlow";

const ENERGY_OPTIONS: ReadonlyArray<{
  id: EnergyMode;
  label: string;
  desc: string;
  icon: typeof BatteryCharging;
}> = [
  { id: "high", label: "فايق", desc: "50/10 وابدأ بالأتقل", icon: BatteryCharging },
  { id: "medium", label: "متوسط", desc: "محاضرة + مراجعة خفيفة", icon: BatteryMedium },
  { id: "tired", label: "تعبان النهاردة", desc: "مهمتين خفاف وبدون ذنب", icon: BatteryLow },
];

export function EnergyModeBar({
  dateKey,
  mode,
  onChangeMode,
  onQuickSession,
  onOpenWrapUp,
}: {
  dateKey: string;
  mode: EnergyMode;
  onChangeMode: (next: EnergyMode) => void;
  onQuickSession: (minutes: number, goal: string) => void;
  onOpenWrapUp: () => void;
}) {
  const [tomorrowNote, setTomorrowNote] = useState(() => readTomorrowTask());
  const isEvening = useMemo(() => new Date().getHours() >= 19, []);

  useEffect(() => {
    const sync = (event?: Event) => {
      if (event && event.type === STUDY_FLOW_EVENT) {
        const key = (event as CustomEvent<{ key?: string }>).detail?.key;
        if (key && key !== TOMORROW_TASK_KEY && key !== ENERGY_MODE_PREFIX) return;
      }
      setTomorrowNote(readTomorrowTask());
    };
    window.addEventListener(STUDY_FLOW_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STUDY_FLOW_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const showMorningPromise = tomorrowNote && tomorrowNote.forDateKey === dateKey;

  return (
    <section
      dir="rtl"
      className="space-y-3 rounded-[2rem] border border-[#371931]/10 bg-white/60 p-4 shadow-[0_14px_40px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.05] sm:p-5"
    >
      {showMorningPromise ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d4af5a]/45 bg-[#fff3e5] px-3.5 py-2.5 text-xs text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]">
          <p className="flex items-center gap-2 font-bold">
            <Sun className="h-4 w-4 shrink-0 text-[#9b7b3d]" />
            <span>
              أول خطوة اخترتها لنفسك امبارح: <span className="text-[#9b7b3d] dark:text-[#d4af5a]">{tomorrowNote.text}</span>
            </span>
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onQuickSession(15, tomorrowNote.text)}
              className="rounded-full bg-[#371931] px-3 py-1 text-[11px] font-bold text-[#fff3e5] dark:bg-[#d4af5a] dark:text-[#241021]"
            >
              ابدأها (15 د)
            </button>
            <button
              type="button"
              onClick={() => {
                writeTomorrowTask(null);
                toast.success("عاش إنك بدأت بيها!");
              }}
              aria-label="إخفاء مهمة الصباح"
              className="grid h-6 w-6 place-items-center rounded-full text-[#705466] hover:bg-black/5 dark:text-[#ead9dd]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#5b334f] dark:text-[#d4af5a]">طاقتك النهاردة:</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="مستوى طاقة النهاردة">
            {ENERGY_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    writeEnergyMode(dateKey, opt.id);
                    onChangeMode(opt.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? opt.id === "tired"
                        ? "border-[#4e7a74] bg-[#4e7a74] text-white"
                        : "border-[#371931] bg-[#371931] text-[#fff3e5] dark:border-[#d4af5a] dark:bg-[#d4af5a] dark:text-[#241021]"
                      : "border-[#371931]/12 bg-white/75 text-[#5b334f] hover:border-[#9b7b3d]/50 dark:border-white/10 dark:bg-white/5 dark:text-[#ead9dd]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWrapUp}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition hover:-translate-y-0.5 ${
            isEvening
              ? "border-[#d4af5a]/60 bg-[#371931] text-[#fff3e5] dark:bg-[#d4af5a] dark:text-[#241021]"
              : "border-[#371931]/15 bg-[#ead9dd] text-[#371931] dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"
          }`}
        >
          <MoonStar className="h-3.5 w-3.5 text-[#d4af5a] dark:text-current" />
          قفلة اليوم (30 ثانية)
        </button>
      </div>

      {mode === "tired" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#4e7a74]/12 px-3.5 py-2.5 text-xs text-[#2b4d48] dark:bg-[#4e7a74]/25 dark:text-[#dff5ee]">
          <p className="leading-6">
            <strong>مفيش ذنب خالص:</strong> النهاردة يكفيك إنجاز خفيف — 10 بطاقات مراجعة أو جلسة هادية 15 دقيقة.
          </p>
          <button
            type="button"
            onClick={() => onQuickSession(15, "مراجعة خفيفة ليوم تعبان")}
            className="shrink-0 rounded-full bg-[#4e7a74] px-3 py-1.5 text-[11px] font-bold text-white"
          >
            ابدأ 15 د خفيفة
          </button>
        </div>
      ) : mode === "high" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#d4af5a]/15 px-3.5 py-2.5 text-xs text-[#5b334f] dark:bg-[#d4af5a]/15 dark:text-[#f4dca2]">
          <p className="leading-6">
            <strong>طاقتك عالية:</strong> استغلها في أتقل محاضرة أو بلوك تركيز عميق 50 دقيقة!
          </p>
          <button
            type="button"
            onClick={() => onQuickSession(50, "جلسة تركيز عميق")}
            className="shrink-0 rounded-full bg-[#371931] px-3 py-1.5 text-[11px] font-bold text-[#fff3e5] dark:bg-[#d4af5a] dark:text-[#241021]"
          >
            ابدأ بلوك 50 د
          </button>
        </div>
      ) : null}
    </section>
  );
}

export function ResumeLastLectureCard({
  onStartFiveMinutes,
}: {
  onStartFiveMinutes: (lecture: LastVisitedLecture | null) => void;
}) {
  const [last, setLast] = useState<LastVisitedLecture | null>(() => readLastLecture());

  useEffect(() => {
    const sync = (event?: Event) => {
      if (event && event.type === STUDY_FLOW_EVENT) {
        const key = (event as CustomEvent<{ key?: string }>).detail?.key;
        if (key && key !== LAST_LECTURE_KEY) return;
      }
      setLast(readLastLecture());
    };
    window.addEventListener(STUDY_FLOW_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STUDY_FLOW_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <section
      dir="rtl"
      className="flex flex-col gap-3 rounded-[2rem] border border-[#d4af5a]/35 bg-[linear-gradient(135deg,#371931,#5b334f)] p-4 text-[#fff3e5] shadow-[0_14px_38px_rgba(55,25,49,.14)] sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div className="min-w-0">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#d4af5a]">
          <Flame className="h-3.5 w-3.5" />
          {last ? "كمّل من حيث وقفت" : "مكسّل تبدأ؟"}
        </p>
        <p className="mt-1 truncate text-sm font-bold sm:text-base">
          {last
            ? `${last.lectureTitle}${last.subjectTitle ? ` · ${last.subjectTitle}` : ""}`
            : "قاعدة الـ 5 دقايق: افتح جلسة صغيرة بس… وأصعب جزء هو البداية."}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onStartFiveMinutes(last)}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#d4af5a] px-4 py-2 text-xs font-bold text-[#241021] transition hover:-translate-y-0.5 hover:bg-[#e5c477]"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          ابدأ 5 دقايق بس
        </button>
        {last ? (
          <Link
            href={`/subjects/${last.subjectId}`}
            className="inline-flex items-center gap-1 rounded-full border border-white/25 px-3.5 py-2 text-xs font-bold text-[#fff3e5] transition hover:bg-white/10"
          >
            افتح المحاضرة
            <ChevronLeft className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
    </section>
  );
}

type StudySubjectLite = {
  id: number;
  title: string;
  items: Array<{ id: number; title: string; itemType: string }>;
};

export function DueLecturesReviewCard({
  subjects,
  dateKey,
  onStartReview,
}: {
  subjects: readonly StudySubjectLite[];
  dateKey: string;
  onStartReview: (input: { subjectId: number; subjectItemId: number; title: string }) => void;
}) {
  const [metaMap, setMetaMap] = useState<Record<string, LectureFlowMeta>>(() => readAllLectureMeta());

  useEffect(() => {
    const sync = (event?: Event) => {
      if (event && event.type === STUDY_FLOW_EVENT) {
        const key = (event as CustomEvent<{ key?: string }>).detail?.key;
        if (key && key !== LECTURE_META_KEY) return;
      }
      setMetaMap(readAllLectureMeta());
    };
    window.addEventListener(STUDY_FLOW_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STUDY_FLOW_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const dueLectures = useMemo(() => {
    const list: Array<{
      subjectId: number;
      subjectTitle: string;
      lectureId: number;
      lectureTitle: string;
      mastery: LectureMastery;
    }> = [];
    for (const subject of subjects) {
      for (const item of subject.items) {
        if (item.itemType !== "lecture") continue;
        const meta = metaMap[String(item.id)];
        if (!meta?.mastery) continue;
        if (!isLectureDueForReview(meta.nextReviewDate, dateKey)) continue;
        list.push({
          subjectId: subject.id,
          subjectTitle: subject.title,
          lectureId: item.id,
          lectureTitle: item.title,
          mastery: meta.mastery,
        });
      }
    }
    return list;
  }, [subjects, metaMap, dateKey]);

  if (!dueLectures.length) return null;

  const markReviewed = (lectureId: number, current: LectureMastery) => {
    const nextTier: LectureMastery =
      current === "needs_review" ? "partial" : current === "partial" ? "mastered" : "mastered";
    setLectureMastery(lectureId, nextTier, dateKey);
    setMetaMap(readAllLectureMeta());
    toast.success(`أحسنت! اتجدولت مراجعتها الجاية (${LECTURE_MASTERY_META[nextTier].nextHint}).`);
  };

  return (
    <section
      dir="rtl"
      className="rounded-[2rem] border border-[#9b7b3d]/25 bg-white/65 p-5 dark:border-white/10 dark:bg-white/[.05]"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9b7b3d]">
            <RefreshCw className="h-3.5 w-3.5" />
            مراجعة متباعدة تلقائية
          </p>
          <h2 className="mt-1 font-display text-2xl text-[#371931] dark:text-[#fff3e5]">
            محاضرات مستحقة للمراجعة اليوم ({dueLectures.length})
          </h2>
        </div>
        <BookOpen className="h-5 w-5 text-[#705466] dark:text-[#d4af5a]" />
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {dueLectures.slice(0, 6).map((item) => {
          const m = LECTURE_MASTERY_META[item.mastery];
          return (
            <div
              key={item.lectureId}
              className="flex items-center justify-between gap-2 rounded-2xl bg-[#ead9dd]/75 p-3 dark:bg-white/10"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
                  <span className="ml-1">{m.emoji}</span>
                  {item.lectureTitle}
                </p>
                <p className="truncate text-[11px] text-[#705466] dark:text-[#ead9dd]">
                  {item.subjectTitle} · {m.label}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onStartReview({
                      subjectId: item.subjectId,
                      subjectItemId: item.lectureId,
                      title: `مراجعة: ${item.lectureTitle}`,
                    })
                  }
                  className="rounded-full bg-[#371931] px-2.5 py-1.5 text-[10px] font-bold text-[#fff3e5] dark:bg-[#d4af5a] dark:text-[#241021]"
                >
                  راجع
                </button>
                <button
                  type="button"
                  onClick={() => markReviewed(item.lectureId, item.mastery)}
                  className="grid h-7 w-7 place-items-center rounded-full bg-[#4e7a74] text-white"
                  title="علّمها كمراجَعة اليوم"
                  aria-label={`تمت مراجعة ${item.lectureTitle}`}
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function EveningWrapUpModal({
  open,
  onClose,
  dateKey,
  completedTasks,
  totalTasks,
  focusMinutes,
  sessionsCount,
}: {
  open: boolean;
  onClose: () => void;
  dateKey: string;
  completedTasks: number;
  totalTasks: number;
  focusMinutes: number;
  sessionsCount: number;
}) {
  const [tomorrowTask, setTomorrowTask] = useState(() => readTomorrowTask()?.text ?? "");
  const reflectionsCount = useMemo(() => (open ? readDailyFocusLog().sessions.length : 0), [open]);

  useEffect(() => {
    if (!open) return;
    setTomorrowTask(readTomorrowTask()?.text ?? "");
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const saveAndClose = () => {
    const clean = tomorrowTask.trim();
    if (clean) {
      writeTomorrowTask({
        forDateKey: addDaysToDateKey(dateKey, 1),
        text: clean,
        createdAt: Date.now(),
      });
      toast.success("اتحفظت أول خطوة لبكرة — نوم هادي بإذن الله!");
    } else {
      toast.success("الحمد لله على إنجاز النهاردة — تصبح على خير!");
    }
    onClose();
  };

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="قفلة اليوم"
      className="fixed inset-0 z-[130] grid place-items-center bg-[#1c0c19]/70 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-[#d4af5a]/35 bg-[#2a1525] p-6 text-[#fff3e5] shadow-[0_24px_80px_rgba(0,0,0,.55)]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute left-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-white/10 text-[#ead9dd] hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <img
            src={brandMascot.webp}
            alt="رفيق أجزخانة"
            className="h-16 w-16 shrink-0 object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,.4)]"
          />
          <div>
            <p className="inline-flex items-center gap-1 text-xs font-bold text-[#d4af5a]">
              <MoonStar className="h-3.5 w-3.5" />
              قفلة اليوم · 30 ثانية
            </p>
            <h2 className="mt-1 font-display text-2xl">الحمد لله على خطوات النهاردة</h2>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-white/8 p-3">
            <p className="text-xl font-bold text-[#d4af5a]">{focusMinutes}</p>
            <p className="mt-0.5 text-[10px] text-[#ead9dd]">دقيقة تركيز</p>
          </div>
          <div className="rounded-2xl bg-white/8 p-3">
            <p className="text-xl font-bold text-[#9be0c8]">
              {completedTasks}/{totalTasks}
            </p>
            <p className="mt-0.5 text-[10px] text-[#ead9dd]">مهمة خلصت</p>
          </div>
          <div className="rounded-2xl bg-white/8 p-3">
            <p className="text-xl font-bold text-[#fff3e5]">{Math.max(sessionsCount, reflectionsCount)}</p>
            <p className="mt-0.5 text-[10px] text-[#ead9dd]">جلسة النهاردة</p>
          </div>
        </div>

        <div className="mt-5">
          <label className="block text-xs font-bold text-[#d4af5a]">
            إيه أول مهمة بسيطة تبدأ بيها بكرة الصبح؟
          </label>
          <input
            value={tomorrowTask}
            onChange={(event) => setTomorrowTask(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") saveAndClose();
            }}
            placeholder="مثال: مراجعة محاضرة 3 + 10 بطاقات"
            className="mt-2 w-full rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/60 focus:border-[#d4af5a]"
          />
          <p className="mt-1.5 text-[11px] leading-5 text-[#ead9dd]/80">
            اللي فاضل من النهاردة مش ذنب — بكرة يوم جديد وهتلاقي المهمة دي أول حاجة بتستناك.
          </p>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-center text-xs text-[#d4af5a]">
          <Sparkles className="h-3.5 w-3.5" />
          «الحمدُ للهِ الَّذي بنعمتِهِ تتمُّ الصَّالحاتُ»
        </p>

        <button
          type="button"
          onClick={saveAndClose}
          className="mt-4 w-full rounded-full bg-[#d4af5a] py-3 text-sm font-bold text-[#241021] transition hover:bg-[#e5c477]"
        >
          حفظ واختِم يومي
        </button>
      </div>
    </div>,
    document.body
  );
}
