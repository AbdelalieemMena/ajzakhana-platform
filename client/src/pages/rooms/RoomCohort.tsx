// FR-ROM-11..17 — the cohort surfaces of a room: silent session, weekly
// challenge, scheduling, safe absence, cohort rhythm.
//
// Kept in one file because they share a cadence and a set of invalidations, and
// because each is small: five files of forty lines would hide how much they
// have in common rather than clarify it.
import React, { useEffect, useState } from "react";
import { BellOff, CalendarClock, Flame, Target, UserMinus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { ALERT_POLL_INTERVAL_MS } from "@shared/alerts";
import {
  ABSENCE_LABELS,
  CHALLENGE_STATUS_DISPLAY,
  CHALLENGE_STATUSES,
  describeCohortRhythm,
  describeScheduledSession,
  REFLECTION_MAX_LENGTH,
  type ChallengeStatus,
} from "@shared/roomCohort";

// FR-ROM-17 says the score is recomputed every ten minutes, not on the ten
// second alert cadence the timer and presence use.
const RHYTHM_POLL_INTERVAL_MS = 600_000;

type RoomRole = "owner" | "leader" | "member";
const canLead = (role: RoomRole) => role === "owner" || role === "leader";

// ---------------------------------------------------------------------------
// FR-ROM-17 — cohort rhythm
// ---------------------------------------------------------------------------

/**
 * One number for the whole room. No per-member breakdown anywhere in this
 * component: FR-ROM-17 is explicit that individual scores are not visible to
 * other members, and a room where everyone can see who fell short is a room
 * that punishes the honest.
 */
export function CohortRhythmStat({ roomId, className = "" }: { roomId: number; className?: string }) {
  const score = trpc.product.rooms.cohortRhythm.useQuery(
    { roomId },
    { refetchInterval: RHYTHM_POLL_INTERVAL_MS, refetchOnWindowFocus: true }
  );
  if (!score.data) return null;
  const streak = score.data.streak ?? 0;
  const strip = score.data.last7Days ?? [];
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`room-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${className}`}
        title={describeCohortRhythm(score.data)}
      >
        <Flame className="h-3.5 w-3.5" />
        {score.data.complete} / {score.data.total} إيقاع اليوم
      </span>
      {streak > 0 ? (
        <span
          className="inline-flex items-center gap-1.5 rounded-full bg-[#9b7b3d]/18 px-2.5 py-1 text-[11px] font-bold text-[#6b5027] dark:bg-[#d4af5a]/20 dark:text-[#d4af5a]"
          title="سلسلة أيام الغرفة المتواصلة (على الأقل نصف الأعضاء أكملوا الإيقاع اليومي)"
        >
          <span>🔥 سلسلة الغرفة: {streak} يوم</span>
          {strip.length === 7 ? (
            <span className="inline-flex items-center gap-0.5" aria-hidden="true">
              {strip.map((day) => (
                <span
                  key={day.dateKey}
                  className={`h-1.5 w-1.5 rounded-full ${day.active ? "bg-[#9b7b3d] dark:bg-[#d4af5a]" : "bg-[#371931]/20 dark:bg-white/20"}`}
                />
              ))}
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// FR-ROM-15 — scheduling
// ---------------------------------------------------------------------------

/** The read-only banner, for the room card and /today. */
export function ScheduledSessionBanner({ scheduledAt, className = "" }: { scheduledAt: Date | string; className?: string }) {
  const text = describeScheduledSession(scheduledAt);
  if (!text) return null;
  return (
    <p className={`room-badge rounded-xl px-3 py-2 text-[11px] font-bold leading-5 ${className}`}>
      ⏰ جلسة قادمة: {text}
    </p>
  );
}

/** The same banner, fetched per room. Used where only a room id is to hand. */
export function RoomScheduleBanner({ roomId }: { roomId: number }) {
  const scheduled = trpc.product.rooms.scheduledSession.useQuery({ roomId });
  if (!scheduled.data) return null;
  return <ScheduledSessionBanner scheduledAt={scheduled.data.scheduledAt} />;
}

export function RoomSchedule({ roomId, role }: { roomId: number; role: RoomRole }) {
  const utils = trpc.useUtils();
  const scheduled = trpc.product.rooms.scheduledSession.useQuery({ roomId });
  const [value, setValue] = useState("");
  const refresh = () => {
    void utils.product.rooms.scheduledSession.invalidate({ roomId });
    void utils.product.rooms.upcomingSessions.invalidate();
  };
  const schedule = trpc.product.rooms.scheduleSession.useMutation({
    onSuccess: () => { setValue(""); toast.success("حُدّد موعد الجلسة القادمة"); refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const cancel = trpc.product.rooms.cancelScheduledSession.useMutation({
    onSuccess: () => { toast.success("أُلغي موعد الجلسة"); refresh(); },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="rounded-2xl bg-[#ead9dd]/60 p-3 dark:bg-white/5" dir="rtl">
      <p className="flex items-center gap-1 text-xs font-bold text-[#705466] dark:text-[#9b7b3d]">
        <CalendarClock className="h-4 w-4" />الجلسة القادمة
      </p>
      {scheduled.data ? (
        <ScheduledSessionBanner scheduledAt={scheduled.data.scheduledAt} className="mt-2" />
      ) : (
        <p className="mt-2 text-[11px] text-[#705466] dark:text-[#fff3e5]">
          {canLead(role) ? "اختر وقتًا ليعرف الجميع متى نلتقي." : "لم يحدّد القائد موعدًا بعد."}
        </p>
      )}
      {canLead(role) ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Input
            type="datetime-local"
            aria-label="موعد الجلسة القادمة"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="h-9 flex-1 border-[#371931]/10 bg-white text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
          />
          <Button
            size="sm"
            disabled={!value || schedule.isPending}
            // The input is naive local time; the server rejects anything already
            // past, so a mistyped date fails loudly instead of showing a banner
            // for a session that has been and gone.
            onClick={() => schedule.mutate({ roomId, scheduledAt: new Date(value) })}
            className="h-9 bg-[#5b334f] text-white hover:bg-[#9b7b3d]"
          >
            حفظ الموعد
          </Button>
          {scheduled.data ? (
            <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate({ roomId })} className="h-9 text-xs">
              إلغاء
            </Button>
          ) : null}
        </div>
      ) : null}
      {/* NFR-CST-01: a banner, never a push notification. */}
      <p className="mt-2 text-[10px] leading-4 text-[#705466] dark:text-[#fff3e5]">
        تذكير داخل التطبيق فقط — لا إشعارات على الهاتف.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// FR-ROM-12 — weekly challenge
// ---------------------------------------------------------------------------

export function RoomWeeklyChallenge({ roomId, role }: { roomId: number; role: RoomRole }) {
  const utils = trpc.useUtils();
  const challenge = trpc.product.rooms.weeklyChallenge.useQuery(
    { roomId },
    { refetchInterval: ALERT_POLL_INTERVAL_MS, refetchOnWindowFocus: true }
  );
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const refresh = () => utils.product.rooms.weeklyChallenge.invalidate({ roomId });
  const setChallenge = trpc.product.rooms.setWeeklyChallenge.useMutation({
    onSuccess: () => { setEditing(false); setDraft(""); toast.success("حُدّد تحدي الأسبوع"); void refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const record = trpc.product.rooms.recordChallengeStatus.useMutation({
    onSuccess: () => void refresh(),
    onError: (error) => toast.error(error.message),
  });

  const data = challenge.data;
  const leader = canLead(role);

  return (
    <div className="rounded-2xl bg-[#ead9dd] p-3 dark:bg-white/10" dir="rtl">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1 text-xs font-bold text-[#705466] dark:text-[#9b7b3d]">
          <Target className="h-4 w-4" />تحدي الأسبوع
        </p>
        {leader && data?.challenge && !editing ? (
          <button type="button" onClick={() => { setDraft(data.challenge?.challengeText ?? ""); setEditing(true); }} className="text-[11px] font-bold text-[#9b7b3d]">
            تعديل
          </button>
        ) : null}
      </div>

      {leader && (editing || !data?.challenge) ? (
        <div className="mt-2 flex gap-2">
          <Input
            aria-label="تحدي الأسبوع"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="هدف واحد للأسبوع: ننهي الفصل الثالث"
            className="h-9 border-[#371931]/10 bg-white text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
          />
          <Button size="sm" disabled={!draft.trim() || setChallenge.isPending} onClick={() => setChallenge.mutate({ roomId, challengeText: draft })} className="h-9 bg-[#5b334f] text-white hover:bg-[#9b7b3d]">
            حفظ
          </Button>
          {editing ? (
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)} className="h-9 text-xs">إلغاء</Button>
          ) : null}
        </div>
      ) : null}

      {data?.challenge && !editing ? (
        <>
          <p className="mt-2 text-sm font-medium leading-6 text-[#371931] dark:text-[#fff3e5]">{data.challenge.challengeText}</p>
          {/* FR-ROM-12: an icon and nothing else. No text field, no chat. */}
          <div className="mt-3 flex gap-2">
            {CHALLENGE_STATUSES.map((status) => {
              const display = CHALLENGE_STATUS_DISPLAY[status];
              const chosen = data.myStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-label={display.label}
                  aria-pressed={chosen}
                  disabled={record.isPending}
                  onClick={() => record.mutate({ roomId, status: status as ChallengeStatus })}
                  className={`grid h-10 w-10 place-items-center rounded-xl text-lg transition ${chosen ? "bg-[#371931] ring-2 ring-[#9b7b3d]" : "bg-white/70 dark:bg-white/10"}`}
                >
                  {display.icon}
                </button>
              );
            })}
          </div>
          {data.statuses.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {data.statuses.map((entry) => (
                <span key={entry.userId} className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-1 text-[11px] text-[#5b334f] dark:bg-white/10 dark:text-[#fff3e5]">
                  {CHALLENGE_STATUS_DISPLAY[entry.status as ChallengeStatus]?.icon}
                  {entry.name ?? "عضو"}
                </span>
              ))}
            </div>
          ) : null}
        </>
      ) : null}

      {!data?.challenge && !leader ? (
        <p className="mt-2 text-[11px] text-[#705466] dark:text-[#fff3e5]">لم يضع القائد تحديًا لهذا الأسبوع بعد.</p>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// FR-ROM-16 — safe absence, on the member list
// ---------------------------------------------------------------------------

export function RoomRoster({ roomId }: { roomId: number }) {
  const utils = trpc.useUtils();
  const statuses = trpc.product.rooms.memberStatuses.useQuery(
    { roomId },
    { refetchInterval: ALERT_POLL_INTERVAL_MS, refetchOnWindowFocus: true }
  );
  const refresh = () => {
    void utils.product.rooms.memberStatuses.invalidate({ roomId });
    // An absence changes the denominator of FR-ROM-17, so the score must not
    // keep showing the old total until its ten-minute poll comes round.
    void utils.product.rooms.cohortRhythm.invalidate({ roomId });
  };
  const markAbsent = trpc.product.rooms.markAbsent.useMutation({
    onSuccess: () => { toast.success("سُجّل غيابك اليوم. مكانك محفوظ."); refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const cancelAbsence = trpc.product.rooms.cancelAbsence.useMutation({
    onSuccess: () => { toast.success("أهلًا بعودتك."); refresh(); },
    onError: (error) => toast.error(error.message),
  });

  const data = statuses.data;
  if (!data) return null;
  const pending = markAbsent.isPending || cancelAbsence.isPending;

  return (
    <div className="rounded-2xl bg-[#ead9dd]/60 p-3 dark:bg-white/5" dir="rtl">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1 text-xs font-bold text-[#705466] dark:text-[#9b7b3d]">
          <Users className="h-4 w-4" />أعضاء الغرفة
        </p>
        <CohortRhythmStat roomId={roomId} />
      </div>
      <ul className="mt-3 space-y-1.5">
        {data.members.map((member) => (
          <li key={member.userId} className="flex items-center justify-between gap-2 text-xs text-[#371931] dark:text-[#fff3e5]">
            <span className="truncate">
              {member.name ?? "عضو"}
              {member.role !== "member" ? (
                <span className="mr-1 text-[10px] text-[#9b7b3d]"> · {member.role === "owner" ? "مالك" : "قائد"}</span>
              ) : null}
            </span>
            {member.isAbsentToday ? (
              // Stated plainly, without apology: FR-ROM-16 exists so a day off
              // costs nothing, and a badge that hedged would reintroduce the cost.
              <span className="shrink-0 rounded-full bg-[#5b334f]/10 px-2 py-0.5 text-[10px] font-bold text-[#5b334f] dark:bg-white/15 dark:text-[#fff3e5]">
                {ABSENCE_LABELS.absent}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => (data.iAmAbsent ? cancelAbsence.mutate({ roomId }) : markAbsent.mutate({ roomId }))}
        className={`mt-3 w-full text-xs ${data.iAmAbsent ? "border-[#2F6B4F]/40 text-[#2F6B4F]" : "border-[#A33B45]/40 text-[#A33B45]"}`}
      >
        <UserMinus className="ml-1 h-3.5 w-3.5" />
        {data.iAmAbsent ? ABSENCE_LABELS.markPresent : ABSENCE_LABELS.markAbsent}
      </Button>
      <p className="mt-2 text-[10px] leading-4 text-[#705466] dark:text-[#fff3e5]">
        الغياب لا يُخرجك من الغرفة، ولا يُحسب عليها في إيقاع اليوم. يُلغى تلقائيًا بعد منتصف الليل.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// FR-ROM-11 — silent session
// ---------------------------------------------------------------------------

/**
 * The leader's switch, the room's banner, and the "أنهيت إيه؟" modal.
 *
 * The lock itself is enforced on the server (assertBoardEditable); everything
 * here is the part the room can see.
 */
export function SilentSession({
  roomId,
  role,
  sessionId,
  sessionStatus,
}: {
  roomId: number;
  role: RoomRole;
  sessionId: number | null;
  sessionStatus: "running" | "paused" | "completed" | null;
}) {
  const utils = trpc.useUtils();
  const state = trpc.product.rooms.silentMode.useQuery(
    { roomId },
    { refetchInterval: ALERT_POLL_INTERVAL_MS, refetchOnWindowFocus: true }
  );
  const [reflection, setReflection] = useState("");
  const refresh = () => {
    void utils.product.rooms.silentMode.invalidate({ roomId });
    void utils.product.rooms.board.invalidate({ roomId });
  };
  const start = trpc.product.rooms.startSilentMode.useMutation({
    onSuccess: () => { toast.success("الغرفة الآن في مود صامت"); refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const end = trpc.product.rooms.endSilentMode.useMutation({
    onSuccess: () => { toast.success("فُتح البورد"); refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const submit = trpc.product.rooms.submitReflection.useMutation({
    onSuccess: () => { setReflection(""); toast.success("وصلت إجابتك"); refresh(); },
    onError: (error) => toast.error(error.message),
  });

  const data = state.data;
  const leader = canLead(role);
  const active = Boolean(data?.active);

  // Poll faster while the room is waiting on the last answers, so the board
  // reopens for everyone close to when the last person submits.
  useEffect(() => {
    if (!data?.awaitingReflection && !active) return;
    const timer = window.setInterval(() => void state.refetch(), 5_000);
    return () => window.clearInterval(timer);
  }, [active, data?.awaitingReflection]);

  return (
    <div className="space-y-3" dir="rtl">
      {leader && sessionId && sessionStatus !== "completed" ? (
        <Button
          size="sm"
          variant={active ? "default" : "outline"}
          disabled={start.isPending || end.isPending}
          onClick={() => (active
            ? end.mutate({ roomId, sessionId: data?.sessionId ?? sessionId })
            : start.mutate({ roomId, sessionId }))}
          className={`w-full text-xs ${active ? "bg-[#371931] text-[#fff3e5]" : ""}`}
        >
          <BellOff className="ml-1 h-3.5 w-3.5" />
          {active ? "إنهاء المود الصامت" : "🔇 مود صامت"}
        </Button>
      ) : null}

      {active ? (
        <div role="status" className="rounded-2xl border border-[#371931]/15 bg-[#371931] px-4 py-3 text-sm text-[#ead9dd]">
          <p className="font-bold">🔇 الغرفة في مود صامت</p>
          <p className="mt-1 text-xs leading-5 text-[#9b7b3d]">
            {data?.timerEnded
              ? `انتهى المؤقت. ${data.reflectionCount} من ${data.memberCount} أجابوا، ويُفتح البورد بعد إجابة الجميع أو بعد دقيقتين.`
              : "البورد مغلق حتى ينتهي المؤقت. ركّز على هدف الجلسة وحده."}
          </p>
        </div>
      ) : null}

      {data?.awaitingReflection && data.sessionId ? (
        // FR-ROM-11's gate back to the board: one field, 140 characters.
        <div role="dialog" aria-label="أنهيت إيه؟" className="rounded-2xl border border-[#9b7b3d]/40 bg-[#fff3e5] p-4 dark:bg-white/5">
          <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">أنهيت إيه؟</p>
          <p className="mt-1 text-[11px] text-[#705466] dark:text-[#fff3e5]">سطر واحد يكفي. يُلحق بملخص الجلسة.</p>
          <Input
            aria-label="ما الذي أنهيته"
            value={reflection}
            maxLength={REFLECTION_MAX_LENGTH}
            onChange={(event) => setReflection(event.target.value)}
            placeholder="مثال: خلّصت عشر مسائل من الفصل الثاني"
            className="mt-3 h-9 border-[#371931]/10 bg-white text-xs dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[10px] text-[#705466]">{reflection.length} / {REFLECTION_MAX_LENGTH}</span>
            <Button
              size="sm"
              disabled={!reflection.trim() || submit.isPending}
              onClick={() => submit.mutate({ roomId, sessionId: data.sessionId as number, reflectionText: reflection })}
              className="h-9 bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]"
            >
              إرسال
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
