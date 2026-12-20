import React, { useEffect, useState } from "react";
import { Check, CheckCircle2, Clock3, FileText, Pause, Play, Target, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingToggle } from "@/components/ui/surface";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { activityLabels, copyInviteCode, formatRoomTime, type RoomSummary } from "./roomTypes";
import { RoomLabelChips } from "./RoomLabels";
import { RoomRoster, RoomSchedule, RoomWeeklyChallenge, SilentSession } from "./RoomCohort";
import { RoomResources } from "./RoomResources";
import { formatRoomLabelInput, parseRoomLabelInput, ROOM_LABEL_MAX_COUNT } from "@shared/roomLabels";

export function RoomWorkspace({ room }: { room: RoomSummary }) {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const [goal, setGoal] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("25");
  const [activityType, setActivityType] = useState<"study" | "review" | "problem_set" | "project" | "reading" | "planning">(
    room.roomType === "capstone" ? "project" : "study"
  );
  const [meetingNotes, setMeetingNotes] = useState("");
  const [newRoomGoal, setNewRoomGoal] = useState("");
  const [newRoomGoalDueAt, setNewRoomGoalDueAt] = useState("");
  const [leaderUserId, setLeaderUserId] = useState("");
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [editedNotes, setEditedNotes] = useState("");
  const [labelsDraft, setLabelsDraft] = useState<string | null>(null);
  const [roomTelegramLink, setRoomTelegramLink] = useState<{ url: string; command: string } | null>(null);
  const roomTelegram = trpc.product.rooms.telegramStatus.useQuery({ roomId: room.id });
  const canEditLabels = room.myRole === "owner" || room.myRole === "leader";
  const telegramRequests = trpc.product.rooms.telegramRequests.useQuery(
    { roomId: room.id },
    { enabled: canEditLabels }
  );
  const decideTelegramRequest = trpc.product.rooms.decideTelegramRequest.useMutation({
    onSuccess: (result) => {
      toast.success(
        result.status === "approved"
          ? "تمت الموافقة على إرسال رسائل العضو لجروب الغرفة"
          : "تم رفض الطلب"
      );
      void telegramRequests.refetch();
    },
    onError: (error) => toast.error(error.message),
  });
  const createRoomTelegramLink = trpc.product.rooms.createTelegramLink.useMutation({
    onSuccess: (data) => {
      setRoomTelegramLink({ url: data.url, command: data.command });
      window.open(data.url, "_blank", "noopener,noreferrer");
    },
    onError: (error) => toast.error(error.message),
  });
  const unlinkRoomTelegram = trpc.product.rooms.unlinkTelegram.useMutation({
    onSuccess: () => {
      setRoomTelegramLink(null);
      toast.success("فُكّ ربط جروب الغرفة");
      void roomTelegram.refetch();
    },
    onError: (error) => toast.error(error.message),
  });
  const active = trpc.product.rooms.activeSession.useQuery({ roomId: room.id }, { refetchInterval: 10_000, refetchOnWindowFocus: true });
  const refresh = () => {
    void active.refetch();
    void utils.product.rooms.list.invalidate();
    void utils.product.rooms.get.invalidate({ roomId: room.id });
  };
  const create = trpc.product.rooms.createSession.useMutation({
    onSuccess: () => {
      setGoal("");
      setMeetingNotes("");
      toast.success("تم تجهيز جلسة الغرفة ومحضرها");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const addGoal = trpc.product.rooms.addGoal.useMutation({
    onSuccess: () => {
      setNewRoomGoal("");
      setNewRoomGoalDueAt("");
      toast.success("أُضيف هدف جديد للفريق");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  // Stays pending until the room is re-read, so a second tap cannot flip the
  // goal back before the first flip is on screen.
  const toggleGoal = trpc.product.rooms.toggleGoal.useMutation({
    onSuccess: () => Promise.all([active.refetch(), utils.product.rooms.list.invalidate(), utils.product.rooms.get.invalidate({ roomId: room.id })]),
    onError: (error) => toast.error(error.message),
  });
  const setLabels = trpc.product.rooms.setLabels.useMutation({
    onSuccess: () => {
      setLabelsDraft(null);
      toast.success("حُدّثت تخصصات الغرفة");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const setDiscoverable = trpc.product.rooms.setDiscoverable.useMutation({
    onSuccess: (result) => {
      toast.success(
        result.isDiscoverable
          ? "الغرفة ظاهرة الآن في اقتراحات الكلية"
          : "أُخفيت الغرفة من اقتراحات الكلية"
      );
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const start = trpc.product.rooms.startSession.useMutation({ onSuccess: () => { toast.success("بدأ المؤقت للجميع"); refresh(); }, onError: (error) => toast.error(error.message) });
  const resume = trpc.product.rooms.resumeSession.useMutation({ onSuccess: () => { toast.success("استؤنف المؤقت للجميع"); refresh(); }, onError: (error) => toast.error(error.message) });
  const pause = trpc.product.rooms.pauseSession.useMutation({ onSuccess: () => { toast.success("تم إيقاف المؤقت مؤقتًا"); refresh(); }, onError: (error) => toast.error(error.message) });
  const complete = trpc.product.rooms.completeSession.useMutation({
    onSuccess: () => {
      toast.success("أُنجزت جلسة الغرفة");
      refresh();
      void utils.product.profile.summary.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const leave = trpc.product.rooms.leave.useMutation({
    onSuccess: () => {
      toast.success("غادرت الغرفة");
      void utils.product.rooms.list.invalidate();
      setLocation("/rooms");
    },
    onError: (error) => toast.error(error.message),
  });
  const session = active.data;
  const timerBusy = start.isPending || resume.isPending || pause.isPending || complete.isPending;
  // The session is polled every 10s; between polls the ring counts down
  // locally from the last server value and the moment it arrived.
  const [now, setNow] = useState(() => Date.now());
  const running = session?.status === "running";
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  const sinceFetch = running ? Math.max(0, Math.floor((now - active.dataUpdatedAt) / 1000)) : 0;
  const liveRemaining = session ? Math.max(0, session.remainingSeconds - sinceFetch) : 0;
  const liveElapsed = session ? Math.min(session.durationSeconds, session.elapsedSeconds + sinceFetch) : 0;
  const history = trpc.product.rooms.history.useQuery({ roomId: room.id }, { enabled: room.myRole === "owner" || room.myRole === "leader" });
  const setLeader = trpc.product.rooms.setLeader.useMutation({
    onSuccess: () => {
      setLeaderUserId("");
      toast.success("تم تحديث صلاحية قائد الفريق");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const editNotes = trpc.product.rooms.editCompletedNotes.useMutation({
    onSuccess: () => {
      setEditingSessionId(null);
      toast.success("تم تحديث محضر الجلسة");
      void history.refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="space-y-4" dir="rtl">
      <div className="rounded-2xl bg-[#ead9dd] p-3 dark:bg-white/10">
        <div className="flex items-center justify-between text-xs font-bold text-[#705466] dark:text-[#9b7b3d]">
          <span className="flex items-center gap-1"><Target className="h-4 w-4" />أهداف الفريق</span>
          <span>{room.completedGoalCount}/{room.goalCount} · {room.completionPercent}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/70 dark:bg-white/10">
          <div className="h-full rounded-full bg-ajzakhana-teal transition-all dark:bg-ajzakhana-teal-dark" style={{ width: `${room.completionPercent}%` }} />
        </div>
        <div className="mt-3 space-y-2">
          {room.goals.map((roomGoal) => (
            <button type="button" key={roomGoal.id} disabled={toggleGoal.isPending} onClick={() => toggleGoal.mutate({ roomId: room.id, goalId: roomGoal.id })} className="flex w-full items-center gap-2 text-right text-xs text-[#5b334f] disabled:opacity-60 dark:text-[#fff3e5]">
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${roomGoal.isDone ? "border-ajzakhana-teal bg-ajzakhana-teal text-white" : "border-[#9b7b3d]/45"}`}>
                {roomGoal.isDone ? <Check className="h-3.5 w-3.5" /> : null}
              </span>
              <span className={roomGoal.isDone ? "line-through opacity-60" : ""}>{roomGoal.title}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Input value={newRoomGoal} onChange={(event) => setNewRoomGoal(event.target.value)} placeholder="هدف صغير جديد للفريق" className="h-9 border-[#371931]/10 bg-white text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]" />
          <Input type="date" value={newRoomGoalDueAt} onChange={(event) => setNewRoomGoalDueAt(event.target.value)} aria-label="موعد استحقاق الهدف" className="h-9 w-36 border-[#371931]/10 bg-white text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]" />
          <Button size="sm" disabled={!newRoomGoal.trim() || addGoal.isPending} onClick={() => addGoal.mutate({ roomId: room.id, title: newRoomGoal, dueAt: newRoomGoalDueAt ? new Date(`${newRoomGoalDueAt}T23:59:00`) : null })} className="h-9 bg-[#5b334f] text-white hover:bg-[#9b7b3d]">إضافة</Button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#ead9dd]/60 p-3 dark:bg-white/5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#5b334f] dark:text-[#fff3e5]">تخصص الغرفة</p>
          {canEditLabels && labelsDraft === null ? (
            <button type="button" onClick={() => setLabelsDraft(formatRoomLabelInput(room.labels))} className="text-[11px] font-bold text-[#9b7b3d]">تعديل</button>
          ) : null}
        </div>
        {labelsDraft === null ? (
          room.labels.length ? (
            <div className="mt-2"><RoomLabelChips labels={room.labels} /></div>
          ) : (
            <p className="mt-2 text-[11px] text-[#705466] dark:text-[#fff3e5]">{canEditLabels ? "أضف تخصصًا ليعرف زملاؤك موضوع الغرفة." : "لا تخصص محدد بعد."}</p>
          )
        ) : (
          <div className="mt-2 flex gap-2">
            <Input
              aria-label="تخصصات الغرفة"
              value={labelsDraft}
              onChange={(event) => setLabelsDraft(event.target.value)}
              placeholder={`حتى ${ROOM_LABEL_MAX_COUNT} تخصصات، افصل بفاصلة`}
              className="h-9 border-[#371931]/10 bg-white text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
            />
            <Button size="sm" disabled={setLabels.isPending} onClick={() => setLabels.mutate({ roomId: room.id, labels: parseRoomLabelInput(labelsDraft) })} className="h-9 bg-[#5b334f] text-white hover:bg-[#9b7b3d]">حفظ</Button>
            <Button size="sm" variant="ghost" onClick={() => setLabelsDraft(null)} className="h-9 text-xs">إلغاء</Button>
          </div>
        )}
      </div>

      {canEditLabels ? (
        <SettingToggle
          checked={room.isDiscoverable !== false}
          disabled={setDiscoverable.isPending}
          onChange={(next) => setDiscoverable.mutate({ roomId: room.id, isDiscoverable: next })}
          title="إظهار الغرفة في اقتراحات الكلية"
          description="عند إيقافها تبقى الغرفة خاصة ولا يراها إلا من معه كود الدعوة."
        />
      ) : null}

      {canEditLabels ? (
        <div className="rounded-2xl bg-[#ead9dd]/60 p-3 dark:bg-white/5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#5b334f] dark:text-[#fff3e5]">جروب Telegram للغرفة</p>
              <p className="mt-1 text-[11px] leading-5 text-[#705466] dark:text-[#ead9dd]">
                {roomTelegram.data?.linked
                  ? "مرتبط الآن — ملخصات الجلسات وتذكيرات الغرفة تصل لجروب الغرفة فقط."
                  : "اربط جروب الغرفة الخاص لتصل تنبيهات الغرفة وملخصات الجلسات له بدل الكميونتي."}
              </p>
            </div>
            {roomTelegram.data?.linked ? (
              <Button
                size="sm"
                variant="outline"
                disabled={unlinkRoomTelegram.isPending}
                onClick={() => unlinkRoomTelegram.mutate({ roomId: room.id })}
                className="h-8 border-[#A33B45]/40 text-xs text-[#A33B45]"
              >
                {unlinkRoomTelegram.isPending ? "جارٍ الفك…" : "فك الربط"}
              </Button>
            ) : (
              <Button
                size="sm"
                disabled={createRoomTelegramLink.isPending}
                onClick={() => createRoomTelegramLink.mutate({ roomId: room.id })}
                className="h-8 bg-ajzakhana-teal text-xs text-white hover:bg-ajzakhana-teal-dark"
              >
                {createRoomTelegramLink.isPending ? "جارٍ التجهيز…" : "اربط جروب الغرفة"}
              </Button>
            )}
          </div>
          {roomTelegramLink && !roomTelegram.data?.linked ? (
            <div className="mt-2 space-y-1.5 rounded-xl bg-white/80 p-2.5 text-[11px] leading-5 text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]">
              <p>
                لو Telegram مفتحش:{" "}
                <a href={roomTelegramLink.url} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                  اختَر جروب الغرفة
                </a>{" "}
                أو ضيف البوت للجروب وابعت الأمر ده:
              </p>
              <code className="block break-all rounded-lg bg-[#ead9dd]/70 px-2 py-1 text-[11px] dark:bg-black/20" dir="ltr">
                {roomTelegramLink.command}
              </code>
            </div>
          ) : null}
          {(telegramRequests.data?.length ?? 0) > 0 ? (
            <div className="mt-3 space-y-2 border-t border-[#371931]/10 pt-3 dark:border-white/10">
              <p className="text-[11px] font-bold text-[#5b334f] dark:text-[#fff3e5]">
                طلبات الأعضاء لتوجيه رسائلهم لجروب الغرفة
              </p>
              {telegramRequests.data?.map((req) => (
                <div
                  key={req.userId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/75 px-3 py-2 text-xs dark:bg-white/10"
                >
                  <div>
                    <span className="font-bold text-[#371931] dark:text-[#fff3e5]">{req.name?.trim() || "طالب"}</span>
                    <span className="mr-2 text-[11px] text-[#705466] dark:text-[#ead9dd]">
                      {req.status === "pending" ? "بانتظار الموافقة" : "معتمد"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {req.status === "pending" ? (
                      <Button
                        size="sm"
                        disabled={decideTelegramRequest.isPending}
                        onClick={() => decideTelegramRequest.mutate({ roomId: room.id, targetUserId: req.userId, approve: true })}
                        className="h-7 bg-ajzakhana-teal px-2.5 text-[11px] text-white"
                      >
                        موافقة
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={decideTelegramRequest.isPending}
                      onClick={() => decideTelegramRequest.mutate({ roomId: room.id, targetUserId: req.userId, approve: false })}
                      className="h-7 border-[#A33B45]/40 px-2.5 text-[11px] text-[#A33B45]"
                    >
                      {req.status === "pending" ? "رفض" : "إيقاف"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-center justify-between text-xs text-[#705466] dark:text-[#fff3e5]">
        <span className="flex items-center gap-1"><Users className="h-4 w-4" />{room.memberCount} أعضاء</span>
        <button type="button" onClick={() => copyInviteCode(room.inviteCode, toast)} className="rounded-full bg-white px-3 py-1 font-bold text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]" dir="ltr">{room.inviteCode} · نسخ للدفعة</button>
      </div>

      {active.isLoading ? (
        <Skeleton className="h-32 w-full rounded-2xl" />
      ) : session ? (
        <div className="rounded-2xl bg-[#371931] p-4 text-[#ead9dd]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm"><Clock3 className="h-4 w-4" />{activityLabels[session.activityType] ?? "جلسة"}</span>
            <span className="text-xs text-[#9b7b3d]">{session.status === "running" ? "يعمل الآن للجميع" : "متوقف مؤقتًا"}</span>
          </div>
          <p className="mt-2 font-medium text-[#9b7b3d]">{session.goal}</p>
          {session.meetingNotes ? <p className="mt-2 flex gap-2 text-xs leading-5 text-[#fff3e5]"><FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />{session.meetingNotes}</p> : null}
          {/* Feature 3: the shared countdown, drawn as a ring.
              Built on the session row already in the database rather than an
              in-memory timer — this deploys as a serverless function, so a
              Map on the server would read differently for every member
              depending on which instance answered them. Everyone here is
              reading the same row. */}
          <div className="relative mx-auto mt-3 grid h-40 w-40 place-items-center">
            <svg width="160" height="160" className="-rotate-90" aria-hidden="true">
              <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,243,229,.14)" strokeWidth="10" />
              <circle
                cx="80" cy="80" r="70" fill="none"
                stroke="#4a9d91" strokeLinecap="round" strokeWidth="10"
                strokeDasharray={2 * Math.PI * 70}
                strokeDashoffset={
                  2 * Math.PI * 70 * (session.durationSeconds > 0
                    ? Math.min(1, Math.max(0, liveElapsed / session.durationSeconds))
                    : 0)
                }
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
            <span className="absolute text-center font-mono text-3xl font-bold tabular-nums">
              {formatRoomTime(liveRemaining)}
            </span>
          </div>
          <p className="mt-2 text-center text-[11px] text-[#9b7b3d]">
            {session.status === "running" ? "المؤقت ماشي للجميع 🎯" : "متوقف مؤقتًا"}
          </p>
          <div className="mt-3 flex gap-2">
            {session.status !== "running" && (
              <Button size="sm" disabled={timerBusy} onClick={() => (session.status === "paused" ? resume.mutate({ roomId: room.id, sessionId: session.id }) : start.mutate({ roomId: room.id, sessionId: session.id }))} className="flex-1 bg-[#9b7b3d] text-[#371931] hover:bg-[#ead9dd]">
                <Play className="ml-1 h-4 w-4" />{session.status === "paused" ? "استئناف" : "بدء"}
              </Button>
            )}
            {session.status === "running" && (
              <Button size="sm" disabled={timerBusy} onClick={() => pause.mutate({ roomId: room.id, sessionId: session.id })} className="flex-1 bg-white/15 text-white hover:bg-white/25">
                <Pause className="ml-1 h-4 w-4" />إيقاف
              </Button>
            )}
            <Button size="sm" disabled={timerBusy} onClick={() => complete.mutate({ roomId: room.id, sessionId: session.id })} className="bg-white/15 text-white hover:bg-white/25"><CheckCircle2 className="h-4 w-4" /></Button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#fff3e5] bg-[#ead9dd] p-4 dark:border-white/10 dark:bg-white/5">
          <p className="mb-3 text-sm font-medium text-[#371931] dark:text-[#fff3e5]">أنشئ جلسة واضحة للفريق</p>
          <Input value={goal} onChange={(event) => setGoal(event.target.value)} placeholder={room.roomType === "capstone" ? "مثال: تنفيذ واجهة تسجيل الدخول" : "مثال: حل 20 مسألة"} className="mb-2 bg-white dark:bg-white/10 dark:text-[#fff3e5]" />
          <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
            <Input type="number" min="5" max="180" value={durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} aria-label="مدة الجلسة بالدقائق" className="bg-white dark:bg-white/10 dark:text-[#fff3e5] sm:w-28" />
            <select value={activityType} onChange={(event) => setActivityType(event.target.value as typeof activityType)} className="h-10 rounded-md border border-input bg-white px-3 text-sm dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]">
              <option value="study">مذاكرة</option>
              <option value="review">مراجعة</option>
              <option value="problem_set">حل مسائل</option>
              <option value="project">مشروع</option>
              <option value="reading">قراءة</option>
              <option value="planning">تخطيط</option>
            </select>
          </div>
          <textarea value={meetingNotes} onChange={(event) => setMeetingNotes(event.target.value)} placeholder="محضر الجلسة: ما الذي سننجزه أو نحتاج متابعته؟" className="mt-2 min-h-16 w-full resize-none rounded-md border border-input bg-white px-3 py-2 text-sm outline-none dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]" />
          <Button disabled={create.isPending || !goal.trim()} onClick={() => create.mutate({ roomId: room.id, goal, activityType, meetingNotes: meetingNotes.trim() || null, durationMinutes: Number(durationMinutes) })} className="mt-2 w-full bg-[#371931] hover:bg-[#5b334f]">
            {create.isPending ? "جارٍ التجهيز…" : "تجهيز المؤقت والمحضر"}
          </Button>
        </div>
      )}

      {/* FR-ROM-11. The switch sits with the timer it silences; the banner
          and the "أنهيت إيه؟" modal are part of the same component so the
          room never shows one without the other. */}
      <SilentSession
        roomId={room.id}
        role={room.myRole}
        sessionId={session?.id ?? null}
        sessionStatus={session?.status ?? null}
      />

      <RoomWeeklyChallenge roomId={room.id} role={room.myRole} />
      <RoomSchedule roomId={room.id} role={room.myRole} />
      <RoomRoster roomId={room.id} />
      <RoomResources roomId={room.id} />

      {(room.myRole === "owner" || room.myRole === "leader") && (
        <div className="rounded-2xl border border-[#9b7b3d]/20 bg-white/80 p-3 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#705466] dark:text-[#9b7b3d]">سجل ومحضر الفريق</span>
            <span className="text-[11px] text-[#705466]">للقائد والمالك</span>
          </div>
          {history.data?.map((completedSession) => (
            <div key={completedSession.id} className="mt-3 rounded-xl bg-[#ead9dd] p-3 dark:bg-white/10">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#5b334f] dark:text-[#fff3e5]">{completedSession.goal}</p>
                <span className="text-[11px] text-[#705466]">منتهية</span>
              </div>
              {editingSessionId === completedSession.id ? (
                <>
                  <textarea value={editedNotes} onChange={(event) => setEditedNotes(event.target.value)} className="mt-2 min-h-16 w-full rounded-md border border-input bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]" />
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => editNotes.mutate({ roomId: room.id, sessionId: completedSession.id, meetingNotes: editedNotes })} className="bg-[#371931] text-[#fff3e5]">حفظ المحضر</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingSessionId(null)}>إلغاء</Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-1 text-xs leading-6 text-[#705466]">{completedSession.meetingNotes || "لا يوجد محضر بعد."}</p>
                  <Button size="sm" variant="outline" className="mt-2" onClick={() => { setEditingSessionId(completedSession.id); setEditedNotes(completedSession.meetingNotes ?? ""); }}>تعديل المحضر</Button>
                </>
              )}
            </div>
          ))}
          {room.myRole === "owner" && (
            <div className="mt-3 flex gap-2">
              <Input value={leaderUserId} onChange={(event) => setLeaderUserId(event.target.value)} type="number" placeholder="رقم حساب العضو" className="h-9 bg-white text-xs dark:bg-white/10 dark:text-[#fff3e5]" />
              <Button size="sm" disabled={!leaderUserId || setLeader.isPending} onClick={() => setLeader.mutate({ roomId: room.id, userId: Number(leaderUserId), makeLeader: true })} className="h-9 bg-[#5b334f] text-white">تعيين قائد</Button>
            </div>
          )}
        </div>
      )}

      {room.myRole !== "owner" && (
        <Button variant="outline" size="sm" disabled={leave.isPending} onClick={() => leave.mutate({ roomId: room.id })} className="w-full">
          {leave.isPending ? "جارٍ المغادرة…" : "مغادرة الغرفة"}
        </Button>
      )}
    </div>
  );
}
