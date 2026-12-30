import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { BookOpen, Check, ChevronLeft, Clock3, Flame, MoonStar, Plus, RefreshCw, TimerReset, Users, Sparkles, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import FirstDayActivation from "@/components/FirstDayActivation";
import { FocusTimer } from "@/components/FocusTimer";
import HisnMuslim from "@/components/HisnMuslim";
import QuranWird from "@/components/QuranWird";
import PrayerSchedule from "@/components/PrayerSchedule";
import { GraduateGrowthCard } from "@/components/GraduateGrowthCard";
import { HighSchoolReviewCard } from "@/components/HighSchoolReviewCard";
import { AzharBalanceCard } from "@/components/AzharBalanceCard";
import {
  DueLecturesReviewCard,
  EnergyModeBar,
  EveningWrapUpModal,
  ResumeLastLectureCard,
} from "@/components/study/StudyFlowWidgets";
import { readEnergyMode, writeLastLecture, type EnergyMode } from "@/lib/studyFlowStore";
import { dailySeed, GENERAL_LIGHT_HUMOR, isAzharProfile, pickHumorLine } from "@shared/azharSupport";
import { trpc } from "@/lib/trpc";
import { describeScheduledSession, weekStartDateKey } from "@shared/roomCohort";
import { getTodayCopy, resolveUserExperience } from "@shared/userExperience";
import { TRPCClientError } from "@trpc/client";
import { useCurrentDateKey } from "@/hooks/useCurrentDateKey";
import { formatSlotTime, SLOT_TYPE_ICONS } from "@shared/schedule";
import { applyOfflineWorshipSnapshot, clearQueuedOperations, hasQueuedOperations, queueOfflineOperation, queuedToggleForCreatedTask, readQueuedOperations, readTodaySnapshot, removeQueuedOperation, saveTodaySnapshot } from "@/lib/offline";

const prayerLabels = [["fajrDone", "الفجر"], ["dhuhrDone", "الظهر"], ["asrDone", "العصر"], ["maghribDone", "المغرب"], ["ishaDone", "العشاء"]] as const;
const anchorLabels: Record<string, string> = { fajr: "بعد الفجر", dhuhr: "قبل الظهر", asr: "بعد العصر", maghrib: "بعد المغرب", isha: "بعد العشاء", anytime: "مرنة" };

function browserTimezone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return "Africa/Cairo"; } }
function dayLabel(dateKey: string) { return new Intl.DateTimeFormat("ar-EG", { weekday: "short" }).format(new Date(`${dateKey}T12:00:00`)); }
// One offline flush at a time. The flush was guarded only by its effect
// cleanup, so going offline and back online while a queued request was still
// in flight started a second flush that re-sent the same operation.
let offlineFlushInProgress = false;

export default function Today() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const settings = trpc.product.settings.get.useQuery(undefined, { enabled: Boolean(user) });
  const timezone = settings.data?.timezone ?? browserTimezone();
  const dateKey = useCurrentDateKey(timezone);
  const [taskTitle, setTaskTitle] = useState("");
  const [anchor, setAnchor] = useState("anytime");
  const [goal, setGoal] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [subjectItemId, setSubjectItemId] = useState("");
  const [activityType, setActivityType] = useState<"study" | "review" | "problem_set" | "project" | "reading" | "planning">("study");
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | undefined>();
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);
  const [offlineSnapshot, setOfflineSnapshot] = useState(() => user ? readTodaySnapshot(user.id, dateKey) : null);
  const today = trpc.product.today.get.useQuery({ dateKey }, { enabled: Boolean(user) });
  const weekStartDate = useMemo(() => weekStartDateKey(dateKey), [dateKey]);
  const weeklyProgress = trpc.product.today.weeklyProgress.useQuery({ weekStartDate }, { enabled: Boolean(user) });
  const study = trpc.product.study.list.useQuery(undefined, { enabled: Boolean(user) });
  const academic = trpc.profile.getAcademic.useQuery(undefined, { enabled: Boolean(user) });
  const profileMeta = academic.data as
    | {
        userCategory?: string | null;
        studentLevel?: string | null;
        university?: string | null;
        college?: string | null;
        jobTitle?: string | null;
        workplace?: string | null;
        highSchoolTrack?: string | null;
        academicYear?: string | null;
      }
    | null
    | undefined;
  const experience = resolveUserExperience(profileMeta);
  const isAzhar = isAzharProfile(profileMeta);
  const [smileOffset, setSmileOffset] = useState(0);
  const [energyMode, setEnergyMode] = useState<EnergyMode>(() => readEnergyMode(dateKey));
  const [wrapUpOpen, setWrapUpOpen] = useState(false);
  const todayCopy = getTodayCopy(experience);
  const [focusPresetMinutes, setFocusPresetMinutes] = useState(25);
  const prayer = trpc.prayer.get.useQuery(coordinates, { enabled: Boolean(user) });
  const utils = trpc.useUtils();
  const refreshWeekly = () => utils.product.today.weeklyProgress.invalidate({ weekStartDate });
  const addTask = trpc.product.today.addTask.useMutation({ onSuccess: () => { utils.product.today.get.invalidate({ dateKey }); refreshWeekly(); } });
  const toggleTask = trpc.product.today.toggleTask.useMutation({ onSuccess: () => { utils.product.today.get.invalidate({ dateKey }); refreshWeekly(); } });
  // Worship saves send the whole day (every prayer flag plus wird pages), so
  // two quick taps used to race: the second request was built from the
  // pre-refetch data and undid the first. Now each tap is applied to the cache
  // at once, the next tap builds on that, the saves run one at a time (scope),
  // and the day is refetched only once the last of them has settled.
  const worshipSavesInFlight = useRef(0);
  const saveWorship = trpc.product.today.saveWorship.useMutation({
    scope: { id: "today-save-worship" },
    onMutate: async (input) => {
      worshipSavesInFlight.current += 1;
      const key = { dateKey: input.dateKey };
      await utils.product.today.get.cancel(key);
      const previous = utils.product.today.get.getData(key);
      utils.product.today.get.setData(key, (old) => old ? { ...old, worship: { ...old.worship, ...input } as typeof old.worship } : old);
      return { previous };
    },
    onError: (_error, input, context) => {
      if (context?.previous) utils.product.today.get.setData({ dateKey: input.dateKey }, context.previous);
      if (navigator.onLine) toast.error("تعذر حفظ عبادتك الآن. حاول مرة أخرى.");
    },
    onSettled: () => {
      worshipSavesInFlight.current -= 1;
      if (worshipSavesInFlight.current > 0) return;
      utils.product.today.get.invalidate({ dateKey });
      refreshWeekly();
    },
  });
  const addFocus = trpc.product.today.addFocus.useMutation({ onSuccess: () => { utils.product.today.get.invalidate({ dateKey }); utils.product.study.list.invalidate(); void utils.product.study.detail.invalidate(); refreshWeekly(); } });
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkedSubjectId = params.get("subjectId");
    const linkedItemId = params.get("itemId") ?? params.get("subjectItemId");
    const linkedGoal = params.get("goal");
    if (linkedSubjectId) setSubjectId(linkedSubjectId);
    if (linkedItemId) setSubjectItemId(linkedItemId);
    if (linkedGoal) setGoal(linkedGoal);
  }, []);
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => { window.removeEventListener("online", handleOnline); window.removeEventListener("offline", handleOffline); };
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    setOfflineSnapshot(readTodaySnapshot(user.id, dateKey));
  }, [user?.id, dateKey]);

  useEffect(() => {
    if (!user?.id || !today.data) return;
    const snapshot = { userId: user.id, dateKey, tasks: today.data.tasks.map((task) => ({ ...task, createdAt: task.createdAt.toISOString() })), worship: today.data.worship, savedAt: new Date().toISOString() };
    saveTodaySnapshot(snapshot);
    setOfflineSnapshot(snapshot);
  }, [today.data, user?.id, dateKey]);

  useEffect(() => {
    if (!user?.id || isOffline || !hasQueuedOperations(user.id) || offlineFlushInProgress) return;
    let cancelled = false;
    const flush = async () => {
      offlineFlushInProgress = true;
      try {
      for (const operation of readQueuedOperations(user.id)) {
        if (cancelled) return;
        try {
          if (operation.kind === "add-task") {
            const result = await addTask.mutateAsync(operation.input as never) as { taskId?: number | null };
            const queuedDateKey = String(operation.input.dateKey ?? dateKey);
            const toggle = queuedToggleForCreatedTask(operation.input, result.taskId, readTodaySnapshot(user.id, queuedDateKey));
            if (toggle) await toggleTask.mutateAsync(toggle);
          }
          if (operation.kind === "toggle-task" && Number(operation.input.id) > 0) await toggleTask.mutateAsync(operation.input as never);
          if (operation.kind === "save-worship") await saveWorship.mutateAsync(operation.input as never);
          removeQueuedOperation(user.id, operation.id);
        } catch (error) {
          // The server answered and refused this operation (validation, a
          // task that no longer exists). Retrying can never succeed, and
          // stopping here used to block every operation queued after it.
          if (error instanceof TRPCClientError && error.data?.code) {
            removeQueuedOperation(user.id, operation.id);
            continue;
          }
          // No answer at all: the network dropped again. Keep the rest.
          return;
        }
      }
      clearQueuedOperations(user.id);
      void today.refetch();
      void weeklyProgress.refetch();
      } finally {
        offlineFlushInProgress = false;
      }
    };
    void flush();
    return () => { cancelled = true; };
  }, [user?.id, isOffline]);

  const data = today.data ?? (offlineSnapshot ? { tasks: offlineSnapshot.tasks, worship: offlineSnapshot.worship as never, sessions: [] } : undefined);
  const selectedSubject = study.data?.find((subject) => subject.id === Number(subjectId));
  const progress = useMemo(() => { if (!data) return 0; const tasks = data.tasks.filter((task) => task.isDone).length; const prayers = prayerLabels.filter(([key]) => data.worship[key]).length; return Math.round((tasks + prayers + Math.min(data.worship.wirdPages, 1)) / Math.max(data.tasks.length + 6, 1) * 100); }, [data]);

  const addNewTask = () => {
    if (!taskTitle.trim() || !user?.id) return;
    const input = { dateKey, title: taskTitle, prayerAnchor: anchor as "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" | "anytime" };
    if (isOffline) {
      const clientId = -Date.now();
      queueOfflineOperation({ userId: user.id, kind: "add-task", input: { ...input, clientId } });
      setOfflineSnapshot((snapshot) => { if (!snapshot) return snapshot; const next = { ...snapshot, tasks: [...snapshot.tasks, { id: clientId, userId: user.id, title: input.title, dateKey, prayerAnchor: input.prayerAnchor, isDone: false, createdAt: new Date().toISOString() }], savedAt: new Date().toISOString() }; saveTodaySnapshot(next); return next; });
      toast.info("حُفظت المهمة على جهازك وستتزامن عند عودة الاتصال.");
      setTaskTitle("");
    } else {
      if (addTask.isPending) return;
      addTask.mutate(input, {
        onSuccess: () => setTaskTitle(""),
        onError: () => toast.error("تعذر إضافة المهمة الآن. حاول مرة أخرى."),
      });
    }
  };
  const toggleTaskOfflineAware = (id: number) => {
    if (!user?.id || !isOffline) {
      // toggleTask flips on the server, so a double tap used to flip twice.
      if (toggleTask.isPending && toggleTask.variables?.id === id) return;
      toggleTask.mutate({ id }, { onError: () => toast.error("تعذر تحديث المهمة الآن. حاول مرة أخرى.") });
      return;
    }
    if (id > 0) queueOfflineOperation({ userId: user.id, kind: "toggle-task", input: { id } });
    setOfflineSnapshot((snapshot) => { if (!snapshot) return snapshot; const next = { ...snapshot, tasks: snapshot.tasks.map((task) => task.id === id ? { ...task, isDone: !task.isDone } : task), savedAt: new Date().toISOString() }; saveTodaySnapshot(next); return next; });
    toast.info(id > 0 ? "سيتزامن إنجاز المهمة عند عودة الاتصال." : "سيتزامن إنجاز المهمة الجديدة عند عودة الاتصال.");
  };

  // The latest worship state: the optimistic cache when online (so a second
  // quick tap builds on the first), the render-time data otherwise.
  const currentWorship = () => utils.product.today.get.getData({ dateKey })?.worship ?? data?.worship;
  const saveWorshipOfflineAware = (input: Parameters<typeof saveWorship.mutate>[0]) => {
    if (!user?.id || !isOffline) { saveWorship.mutate(input); return; }
    queueOfflineOperation({ userId: user.id, kind: "save-worship", input: input as unknown as Record<string, unknown> });
    setOfflineSnapshot((snapshot) => { const next = applyOfflineWorshipSnapshot(snapshot, input as unknown as Record<string, unknown>); if (next) saveTodaySnapshot(next); return next; });
    toast.info("حُفظ تقدم عبادتك على جهازك وسيُزامن لاحقًا.");
  };

  const finishFocus = (durationMinutes: number, linked?: { subjectId?: string; subjectItemId?: string; goal?: string }) => {
    const sessionGoal = (linked?.goal ?? goal).trim();
    if (!sessionGoal) { toast.error("أضف هدف الجلسة قبل البدء."); return; }
    const linkedSubject = linked?.subjectId ?? subjectId;
    const linkedItem = linked?.subjectItemId ?? subjectItemId;
    addFocus.mutate({ goal: sessionGoal, durationMinutes, activityType, subjectId: linkedSubject ? Number(linkedSubject) : null, subjectItemId: linkedItem ? Number(linkedItem) : null }, {
      // Report success only once the session is stored; on failure the goal
      // stays in the field so the student can see what was not saved.
      onSuccess: () => { setGoal(""); toast.success("اكتملت الجلسة وسُجلت في يومك."); },
      onError: () => toast.error("اكتملت الجلسة لكن تعذر حفظها. تأكد من الاتصال."),
    });
  };
  const requestLocation = () => { if (!navigator.geolocation) { toast.error("المتصفح لا يدعم تحديد الموقع. أضف مدينتك من الإعدادات."); return; } navigator.geolocation.getCurrentPosition((position) => { setCoordinates({ latitude: position.coords.latitude, longitude: position.coords.longitude }); toast.success("سنحدّث المواقيت من موقعك الحالي."); }, () => toast.error("تعذر الوصول إلى موقعك. يمكنك إدخال المدينة من الإعدادات."), { enableHighAccuracy: false, timeout: 10000 }); };

  useEffect(() => {
    setEnergyMode(readEnergyMode(dateKey));
  }, [dateKey]);

  const startGuidedSession = (minutes: number, nextGoal: string, linked?: { subjectId?: number; subjectItemId?: number }) => {
    if (linked?.subjectId) setSubjectId(String(linked.subjectId));
    if (linked?.subjectItemId) setSubjectItemId(String(linked.subjectItemId));
    setGoal(nextGoal);
    setFocusPresetMinutes(minutes);
    document.getElementById("focus-timer")?.scrollIntoView({ behavior: "smooth", block: "start" });
    toast.success(`جهّزنا لك جلسة ${minutes} دقيقة — اضغط ابدأ وقت ما تكون جاهز.`);
  };

  const todayFocusMinutes = useMemo(
    () => (data?.sessions ?? []).reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0),
    [data?.sessions]
  );

  if (user && ((today.isLoading && !offlineSnapshot && !isOffline) || (study.isLoading && !isOffline) || (weeklyProgress.isLoading && !isOffline))) return <DashboardLayout><StatePanel icon={<Clock3 className="h-7 w-7 animate-pulse text-[#705466]" />} title="نرتّب يومك بهدوء…" /></DashboardLayout>;
  if (user && ((study.isError && !isOffline) || (today.isError && !offlineSnapshot))) return <DashboardLayout><StatePanel icon={<RefreshCw className="h-7 w-7 text-[#705466]" />} title="تعذر تحميل يومك الآن" retry={() => { today.refetch(); study.refetch(); weeklyProgress.refetch(); }} /></DashboardLayout>;

  return <DashboardLayout><main className="mx-auto max-w-6xl space-y-7" dir="rtl">
    {isOffline ? <div role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-[#9b7b3d]/25 bg-[#ead9dd] px-4 py-3 text-sm text-[#705466] dark:border-[#9b7b3d]/20 dark:bg-[#371931] dark:text-[#9b7b3d]"><span><strong>أنت تعمل دون اتصال.</strong> المهام والورد محفوظان على جهازك وسيُزامنان عند عودة الشبكة.</span><span className="hidden text-xs sm:inline">Offline</span></div> : null}
    {user && !academic.isLoading ? <FirstDayActivation
      hasAcademicProfile={Boolean(academic.data)}
      subjects={study.data ?? []}
      soundEnabled={settings.data?.soundEnabled ?? true}
      soundVolume={settings.data?.soundVolume ?? 70}
      experience={experience}
      onReadyToFocus={(input) => { setSubjectId(input.subjectId); setSubjectItemId(input.subjectItemId); setGoal(input.goal); }}
      onCompleteSession={(durationMinutes, linked) => finishFocus(durationMinutes, linked)}
    /> : null}
    <header className="relative overflow-hidden rounded-[2.4rem] border border-[#9b7b3d]/20 bg-[linear-gradient(135deg,#ead9dd_0%,#ead9dd_52%,#ead9dd_100%)] p-7 shadow-[0_22px_65px_rgba(55,25,49,.1)] dark:border-white/10 dark:bg-[linear-gradient(135deg,#371931_0%,#5b334f_55%,#371931_100%)] sm:p-9"><div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full border border-[#9b7b3d]/25" /><div className="pointer-events-none absolute -bottom-28 right-24 h-52 w-52 rounded-full border border-[#5b334f]/20" /><div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end"><div><p className="text-sm font-bold tracking-wide text-[#9b7b3d]">لوحة اليوم</p><h1 className="today-hero-title mt-2 font-display text-5xl leading-tight text-[#371931] dark:text-[#fff3e5]">{todayCopy.heroTitle}</h1><p className="today-supporting-copy mt-3 max-w-xl text-[#705466] dark:text-[#fff3e5]">{todayCopy.heroSubtitle}</p></div><button onClick={() => setLocation(todayCopy.primaryCtaHref)} className="inline-flex items-center justify-center rounded-full bg-[#371931] px-5 py-3 text-sm font-bold text-[#fff3e5] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#5b334f]">{todayCopy.primaryCtaLabel} <ChevronLeft className="mr-1 inline h-4 w-4" /></button></div></header>
    <EnergyModeBar
      dateKey={dateKey}
      mode={energyMode}
      onChangeMode={setEnergyMode}
      onQuickSession={(minutes, nextGoal) => startGuidedSession(minutes, nextGoal)}
      onOpenWrapUp={() => setWrapUpOpen(true)}
    />
    {experience !== "graduate" ? (
      <ResumeLastLectureCard
        onStartFiveMinutes={(last) => {
          if (last) {
            writeLastLecture({
              subjectId: last.subjectId,
              subjectTitle: last.subjectTitle,
              lectureId: last.lectureId,
              lectureTitle: last.lectureTitle,
            });
            startGuidedSession(5, `بداية سريعة: ${last.lectureTitle}`, {
              subjectId: last.subjectId,
              subjectItemId: last.lectureId,
            });
          } else {
            startGuidedSession(5, "بداية 5 دقايق لكسر التسويف");
          }
        }}
      />
    ) : null}
    {experience !== "graduate" && study.data?.length ? (
      <DueLecturesReviewCard
        subjects={study.data}
        dateKey={dateKey}
        onStartReview={({ subjectId: revSubj, subjectItemId: revItem, title }) =>
          startGuidedSession(20, title, { subjectId: revSubj, subjectItemId: revItem })
        }
      />
    ) : null}
    {experience === "graduate" ? (
      <GraduateGrowthCard
        jobTitle={profileMeta?.jobTitle}
        workplace={profileMeta?.workplace}
        onStartGrowthHour={({ goal: growthGoal, durationMinutes }) => {
          setGoal(growthGoal);
          setActivityType("project");
          setFocusPresetMinutes(durationMinutes);
          document.getElementById("focus-timer")?.scrollIntoView({ behavior: "smooth", block: "start" });
          toast.success(`جهّزنا لك جلسة ${durationMinutes} دقيقة — اضغط ابدأ وقت ما تكون جاهز.`);
        }}
        onScheduleTask={({ title: growthTitle, anchor: growthAnchor }) => {
          addTask.mutate(
            { dateKey, title: growthTitle, prayerAnchor: growthAnchor as "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" | "anytime" },
            {
              onSuccess: () => toast.success("اتضافت هدف تطويرك لمهام النهارده."),
              onError: () => toast.error("تعذر إضافة المهمة الآن."),
            }
          );
        }}
      />
    ) : null}
    {experience === "high_school" ? (
      <HighSchoolReviewCard
        track={profileMeta?.highSchoolTrack}
        grade={profileMeta?.academicYear}
        schoolName={profileMeta?.university}
        onStartReview={({ goal: reviewGoal, durationMinutes }) => {
          setGoal(reviewGoal);
          setActivityType("review");
          setFocusPresetMinutes(durationMinutes);
          document.getElementById("focus-timer")?.scrollIntoView({ behavior: "smooth", block: "start" });
          toast.success(`جهّزنا لك مراجعة ${durationMinutes} دقيقة — اضغط ابدأ وقت ما تكون جاهز.`);
        }}
        onScheduleTask={({ title: reviewTitle, anchor: reviewAnchor }) => {
          addTask.mutate(
            { dateKey, title: reviewTitle, prayerAnchor: reviewAnchor as "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" | "anytime" },
            {
              onSuccess: () => toast.success("اتضافت المراجعة لمهام النهارده."),
              onError: () => toast.error("تعذر إضافة المهمة الآن."),
            }
          );
        }}
      />
    ) : null}
    {isAzhar ? (
      <AzharBalanceCard
        isHighSchool={experience === "high_school"}
        dateKey={dateKey}
        onStartSession={({ goal: azharGoal, durationMinutes }) => {
          setGoal(azharGoal);
          setActivityType("review");
          setFocusPresetMinutes(durationMinutes);
          document.getElementById("focus-timer")?.scrollIntoView({ behavior: "smooth", block: "start" });
          toast.success(`جهّزنا لك جلسة ${durationMinutes} دقيقة — اضغط ابدأ وقت ما تكون جاهز.`);
        }}
        onScheduleTask={({ title: azharTitle, anchor: azharAnchor }) => {
          addTask.mutate(
            { dateKey, title: azharTitle, prayerAnchor: azharAnchor as "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" | "anytime" },
            {
              onSuccess: () => toast.success("اتضافت المهمة لجدول يومك."),
              onError: () => toast.error("تعذر إضافة المهمة الآن."),
            }
          );
        }}
      />
    ) : experience === "university" ? (
      <div
        dir="rtl"
        className="flex items-center justify-between gap-3 rounded-2xl border border-[#371931]/10 bg-white/60 px-4 py-3 text-xs leading-6 text-[#5b334f] dark:border-white/10 dark:bg-white/[.06] dark:text-[#ead9dd]"
      >
        <p className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-[#9b7b3d]" />
          <span>{pickHumorLine(false, dailySeed(dateKey) + smileOffset)}</span>
        </p>
        <button
          type="button"
          onClick={() => setSmileOffset((n) => (n + 1) % GENERAL_LIGHT_HUMOR.length)}
          className="shrink-0 rounded-full border border-[#371931]/12 px-2.5 py-1 text-[11px] font-bold text-[#9b7b3d] transition hover:bg-[#ead9dd] dark:border-white/15"
        >
          غيرها
        </button>
      </div>
    ) : null}
    <section aria-label="اختصارات يومك" className="grid gap-3 sm:grid-cols-4">{todayCopy.shortcuts.map(({ label, hint, href }, index) => { const Icon = [BookOpen, Users, Sparkles, CalendarDays][index] ?? BookOpen; return <button key={href} onClick={() => setLocation(href)} className="group flex items-center gap-3 rounded-2xl border border-[#371931]/10 bg-white/55 p-4 text-right transition hover:-translate-y-0.5 hover:border-[#9b7b3d]/40 hover:bg-white"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ead9dd] text-[#705466] transition group-hover:bg-[#371931] group-hover:text-[#fff3e5]"><Icon className="h-4 w-4" /></span><span><strong className="block text-sm text-[#371931]">{label}</strong><small className="mt-1 block text-xs text-[#705466]">{hint}</small></span><ChevronLeft className="mr-auto h-4 w-4 text-[#705466] transition group-hover:-translate-x-1" /></button>; })}</section>
    <section id="focus-timer" className="grid gap-6 lg:grid-cols-[1.15fr_.85fr]"><div className="rounded-[2rem] bg-[#371931] p-6 text-[#fff3e5] shadow-[0_20px_60px_rgba(55,25,49,.18)]"><div className="flex items-start justify-between"><div><p className="text-sm text-[#fff3e5]">إيقاع اليوم</p><h2 className="mt-2 font-display text-4xl">خطوة واحدة تكفي.</h2></div><div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><Clock3 className="h-5 w-5" /></div></div><div className="mt-8 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#9b7b3d] transition-all" style={{ width: `${progress}%` }} /></div><div className="mt-3 flex justify-between text-sm text-[#fff3e5]"><span>تقدمك اليوم</span><span>{progress}%</span></div><div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-white/8 p-4"><p className="text-xs text-[#fff3e5]">جلسات مكتملة</p><p className="mt-2 text-3xl font-bold">{data?.sessions.length ?? 0}</p></div><div className="rounded-2xl bg-white/8 p-4"><p className="text-xs text-[#fff3e5]">صفحات الورد</p><p className="mt-2 text-3xl font-bold">{data?.worship.wirdPages ?? 0}</p></div></div></div>
      <section className="rounded-[2rem] border border-[#371931]/10 bg-white/45 p-6"><div className="flex items-center gap-3"><TimerReset className="h-5 w-5 text-[#705466]" /><div><p className="font-display text-3xl">جلسة جديدة</p><p className="text-sm text-[#705466]">ابدأ، وسيُسمع تنبيه هادئ عند الاكتمال.</p></div></div><input value={goal} onChange={(event) => setGoal(event.target.value)} placeholder={todayCopy.goalPlaceholder} className="mt-5 w-full rounded-2xl border border-[#371931]/12 bg-[#ead9dd] px-4 py-3 outline-none" /><div className="mt-3 grid grid-cols-2 gap-2"><select value={subjectId} onChange={(event) => { setSubjectId(event.target.value); setSubjectItemId(""); }} className="min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-sm"><option value="">{experience === "graduate" ? "اختر مسارًا أو كورسًا" : "اختر مادة"}</option>{study.data?.map((subject) => <option key={subject.id} value={subject.id}>{subject.title}</option>)}</select><select disabled={!selectedSubject} value={subjectItemId} onChange={(event) => setSubjectItemId(event.target.value)} className="min-w-0 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-sm disabled:opacity-50"><option value="">{experience === "graduate" ? "درس أو مهمة" : "محاضرة أو عنصر"}</option>{selectedSubject?.items.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></div><select value={activityType} onChange={(event) => setActivityType(event.target.value as typeof activityType)} className="mt-3 w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-sm"><option value="study">{experience === "graduate" ? "تعلّم وفهم" : "مذاكرة وفهم"}</option><option value="review">مراجعة واسترجاع</option><option value="problem_set">حل مسائل</option><option value="project">عمل على مشروع</option><option value="reading">قراءة مرجع</option><option value="planning">تخطيط</option></select><div className="mt-4"><FocusTimer key={`focus-${focusPresetMinutes}`} initialMinutes={focusPresetMinutes} sessionLabel={goal.trim() || undefined} subjectName={selectedSubject?.title} soundEnabled={settings.data?.soundEnabled ?? true} soundVolume={settings.data?.soundVolume ?? 70} canStart={Boolean(goal.trim())} onStartBlocked={() => toast.error("أضف هدف الجلسة قبل البدء.")} onComplete={finishFocus} /></div></section></section>
    <WeeklyProgressCard report={weeklyProgress.data} />
    <TodayClasses />
    <UpcomingRoomSessions />
    <section id="worship-section" className="grid gap-6 lg:grid-cols-2"><section className="rounded-[2rem] border border-[#371931]/10 bg-white/45 p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-[#705466]">عبادتي</p><h2 className="font-display text-3xl">الصلاة والورد</h2></div><MoonStar className="h-6 w-6 text-[#9b7b3d]" /></div><PrayerSchedule timings={prayer.data?.timings ?? []} location={prayer.data?.location} timezone={prayer.data?.timezone ?? timezone} loading={prayer.isLoading} onRequestLocation={requestLocation} /><div className="mt-5 grid grid-cols-5 gap-2">{prayerLabels.map(([key, label]) => <button key={key} onClick={() => { const worship = currentWorship(); if (worship) saveWorshipOfflineAware({ ...worship, dateKey, [key]: !worship[key] }); }} className={`rounded-2xl p-3 text-center text-xs font-bold transition ${data?.worship[key] ? "bg-[#371931] text-[#fff3e5]" : "bg-[#9b7b3d] text-[#705466]"}`}><span className="block text-lg">{data?.worship[key] ? "✓" : "○"}</span>{label}</button>)}</div><div className="mt-5 flex items-center justify-between rounded-2xl bg-[#ead9dd] p-4"><div className="flex items-center gap-3"><BookOpen className="h-4 w-4 text-[#705466]" /><span className="font-bold">ورد القرآن</span></div><div className="flex items-center gap-2"><button onClick={() => { const worship = currentWorship(); if (worship) saveWorshipOfflineAware({ ...worship, dateKey, wirdPages: Math.max(0, worship.wirdPages - 1) }); }} className="h-8 w-8 rounded-full bg-white">−</button><span className="w-7 text-center font-bold">{data?.worship.wirdPages ?? 0}</span><button onClick={() => { const worship = currentWorship(); if (worship) saveWorshipOfflineAware({ ...worship, dateKey, wirdPages: worship.wirdPages + 1 }); }} className="h-8 w-8 rounded-full bg-[#371931] text-[#fff3e5]">+</button></div></div></section>
      <section className="rounded-[2rem] border border-[#371931]/10 bg-white/45 p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-[#705466]">مهامي</p><h2 className="font-display text-3xl">خفيفة وواضحة</h2></div><Check className="h-6 w-6 text-[#705466]" /></div><div className="mt-5 flex gap-2"><input value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addNewTask()} placeholder="أضف مهمة صغيرة" className="min-w-0 flex-1 rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 outline-none" /><select value={anchor} onChange={(event) => setAnchor(event.target.value)} className="rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-2 text-xs">{Object.entries(anchorLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button onClick={addNewTask} disabled={addTask.isPending} aria-label="أضف المهمة" className="grid h-10 w-10 disabled:opacity-60 place-items-center rounded-xl bg-[#371931] text-[#fff3e5]"><Plus className="h-4 w-4" /></button></div><div className="mt-4 space-y-2">{data?.tasks.length ? data.tasks.map((task) => <button onClick={() => toggleTaskOfflineAware(task.id)} key={task.id} className="flex w-full items-center justify-between rounded-xl bg-[#ead9dd] px-3 py-3 text-right"><span className={task.isDone ? "text-[#705466] line-through" : "font-semibold"}>{task.title}</span><span className={`rounded-full px-2 py-1 text-xs ${task.isDone ? "bg-[#9b7b3d] text-[#9b7b3d]" : "bg-[#ead9dd] text-[#705466]"}`}>{task.isDone ? "تم" : anchorLabels[task.prayerAnchor]}</span></button>) : <p className="rounded-xl border border-dashed border-[#371931]/15 p-4 text-center text-sm text-[#705466]">أضف أول مهمة لتظهر هنا.</p>}</div>    </section></section>
    <div id="quran-wird-section"><QuranWird /></div>
    <div id="hisn-muslim-section"><HisnMuslim /></div>
    <EveningWrapUpModal
      open={wrapUpOpen}
      onClose={() => setWrapUpOpen(false)}
      dateKey={dateKey}
      completedTasks={(data?.tasks ?? []).filter((t) => t.isDone).length}
      totalTasks={(data?.tasks ?? []).length}
      focusMinutes={todayFocusMinutes}
      sessionsCount={data?.sessions.length ?? 0}
    />
  </main></DashboardLayout>;

}

function WeeklyProgressCard({ report }: { report: { days: Array<{ dateKey: string; completedTasks: number; focusMinutes: number; worshipScore: number; isActive: boolean }>; totals: { activeDays: number; focusMinutes: number; completedTasks: number; prayerCount: number; wirdPages: number }; currentStreak: number; timezone: string } | undefined }) {
  const maxValue = Math.max(...(report?.days.map((day) => Math.max(day.focusMinutes, day.completedTasks * 15, day.worshipScore * 10)) ?? [1]), 1);
  const message = !report ? "نجهّز إيقاع أسبوعك…" : report.currentStreak >= 7 ? "رائع، بنيت أسبوعًا ثابتًا. حافظ على هذا الهدوء." : report.currentStreak >= 3 ? "ثلاثة أيام متصلة؛ الاستمرارية تصنع الفرق." : report.totals.activeDays > 0 ? "بداية طيبة. اجعل خطوتك الصغيرة عادة اليوم." : "ابدأ بخطوة واحدة اليوم، وسنحتفظ بالتقدم معك.";
  return <section className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6" dir="rtl"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div><p className="text-sm font-bold text-[#9b7b3d]">تقرير هذا الأسبوع</p><h2 className="mt-1 font-display text-3xl text-[#371931]">تقدمك يتراكم بهدوء.</h2><p className="mt-2 text-sm text-[#705466]">{message}</p></div><div className="flex items-center gap-2 rounded-2xl bg-[#ead9dd] px-4 py-3"><Flame className="h-5 w-5 text-[#5b334f]" /><div><p className="text-xs text-[#705466]">السلسلة الحالية</p><p className="text-xl font-bold text-[#371931]">{report?.currentStreak ?? 0} يوم</p></div></div></div><div className="mt-7 grid h-36 grid-cols-7 items-end gap-2 sm:gap-4">{report?.days.map((day) => { const value = Math.max(day.focusMinutes, day.completedTasks * 15, day.worshipScore * 10); const height = Math.max(value ? (value / maxValue) * 100 : 5, 5); return <div key={day.dateKey} className="flex h-full flex-col items-center justify-end gap-2"><div className={`w-full max-w-9 rounded-t-xl transition-all ${day.isActive ? "bg-[#705466]" : "bg-[#9b7b3d]"}`} style={{ height: `${height}%` }} title={`${day.completedTasks} مهام، ${day.focusMinutes} دقيقة، ${day.worshipScore} عبادات`} /><span className="text-[11px] text-[#705466]">{dayLabel(day.dateKey)}</span></div>; })}</div><div className="mt-6 grid grid-cols-2 gap-3 text-center sm:grid-cols-4"><Metric label="أيام نشطة" value={report?.totals.activeDays ?? 0} /><Metric label="دقائق التركيز" value={report?.totals.focusMinutes ?? 0} /><Metric label="مهام مكتملة" value={report?.totals.completedTasks ?? 0} /><Metric label="صلوات" value={report?.totals.prayerCount ?? 0} /></div></section>;
}
// FR-ROM-15. The banner belongs on /today as well as the room card: a student
// who is not thinking about rooms is exactly the one who needs reminding that
// their cohort is meeting. A banner and nothing else — NFR-CST-01 rules out a
// push notification, and this is what replaces it.
// Feature 5: today's lectures, as a row of chips at the top of the day. The
// timetable is the one thing on this page the student did not choose today —
// it is fixed, so it frames everything else rather than competing with it.
function TodayClasses() {
  const classes = trpc.product.schedule.getTodayClasses.useQuery();
  const slots = classes.data ?? [];
  if (!slots.length) return null;
  return (
    <section aria-label="\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647" className="flex flex-wrap items-center gap-2" dir="rtl">
      <span className="text-xs font-bold text-[#9b7b3d]">\u0645\u062d\u0627\u0636\u0631\u0627\u062a \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647</span>
      {slots.map((slot) => (
        <span
          key={slot.id}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#ead9dd] px-3 py-1.5 text-xs font-bold text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]"
        >
          {SLOT_TYPE_ICONS[slot.type] ?? "\ud83d\udcda"} {slot.subject} {formatSlotTime(slot.startTime)}
        </span>
      ))}
    </section>
  );
}

function UpcomingRoomSessions() {
  const [, navigate] = useLocation();
  const upcoming = trpc.product.rooms.upcomingSessions.useQuery();
  const sessions = upcoming.data ?? [];
  if (!sessions.length) return null;
  return (
    <section aria-label="\u063a\u0631\u0641 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629" className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#9b7b3d]">\u063a\u0631\u0641 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629</p>
          <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">\u062c\u0644\u0633\u0627\u062a \u0642\u0627\u062f\u0645\u0629 \u0645\u0639 \u062f\u0641\u0639\u062a\u0643.</h2>
        </div>
        <Users className="h-6 w-6 text-[#9b7b3d]" />
      </div>
      <div className="mt-5 space-y-2">
        {sessions.map((session) => (
          <button
            key={session.roomId}
            type="button"
            onClick={() => navigate(`/rooms/${session.roomId}`)}
            className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#ead9dd] px-4 py-3 text-right transition hover:-translate-y-0.5"
          >
            <strong className="text-sm text-[#371931]">{session.title}</strong>
            <span className="room-badge rounded-xl px-3 py-1 text-[11px] font-bold">
              \u23f0 \u062c\u0644\u0633\u0629 \u0642\u0627\u062f\u0645\u0629: {describeScheduledSession(session.scheduledAt)}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl bg-[#ead9dd] px-3 py-3"><p className="text-xs text-[#705466]">{label}</p><p className="mt-1 text-xl font-bold text-[#371931]">{value}</p></div>; }

function StatePanel({ icon, title, retry }: { icon: React.ReactNode; title: string; retry?: () => void }) { return <div className="grid min-h-[62vh] place-items-center px-4" dir="rtl"><div className="relative w-full max-w-2xl overflow-hidden rounded-[2.5rem] border border-[#9b7b3d]/20 bg-[linear-gradient(135deg,#ead9dd,#ead9dd_55%,#ead9dd)] px-8 py-14 text-center shadow-[0_24px_75px_rgba(55,25,49,.1)] dark:border-white/10 dark:bg-[linear-gradient(135deg,#371931,#5b334f_55%,#371931)]"><span className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full border border-[#5b334f]/25" /><span className="pointer-events-none absolute -bottom-24 -right-12 h-56 w-56 rounded-full border border-[#9b7b3d]/25" /><div className="relative mx-auto grid h-20 w-20 place-items-center rounded-full border-8 border-[#9b7b3d]/20 bg-[#371931] text-[#9b7b3d] shadow-[0_0_0_8px_rgba(55,25,49,.06)]">{icon}</div><p className="relative mt-6 font-display text-4xl text-[#371931] dark:text-[#fff3e5]">{title}</p><p className="relative mx-auto mt-3 max-w-md text-sm leading-7 text-[#705466] dark:text-[#fff3e5]">نرتّب مساحتك بهدوء، ونحضر لك الخطوة التالية دون استعجال.</p>{retry && <button onClick={retry} className="relative mt-6 rounded-full bg-[#371931] px-5 py-2.5 font-bold text-[#fff3e5] shadow-lg transition hover:-translate-y-0.5">إعادة المحاولة</button>}</div></div>; }
