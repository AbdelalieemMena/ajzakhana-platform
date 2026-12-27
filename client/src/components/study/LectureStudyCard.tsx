import React, { useEffect, useState } from "react";
import { CalendarDays, Check, Clock3, Play, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { FocusTimer } from "@/components/FocusTimer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DEFAULT_LECTURE_TARGET_MINUTES,
  QUICK_SESSION_MINUTES,
  lectureMilestone,
  lectureMilestoneCopy,
  lectureProgressPercent,
} from "@shared/lectureProgress";

type FocusHistoryItem = {
  id: number;
  goal: string;
  durationMinutes: number;
  completedAt: Date | string;
};

type LectureItem = {
  id: number;
  title: string;
  itemType: string;
  status: string;
  targetMinutes?: number | null;
  focusMinutes?: number;
  progressPercent?: number;
  focusHistory?: FocusHistoryItem[];
};

export function LectureStudyCard({
  item,
  subjectId,
  soundEnabled,
  soundVolume,
  onToggle,
  onUpdateTarget,
  onCompleteSession,
}: {
  item: LectureItem;
  subjectId: number;
  soundEnabled: boolean;
  soundVolume: number;
  onToggle: () => void;
  onUpdateTarget: (targetMinutes: number) => void;
  onCompleteSession: (input: {
    subjectId: number;
    subjectItemId: number;
    goal: string;
    durationMinutes: number;
  }) => void;
}) {
  const [sessionOpen, setSessionOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [target, setTarget] = useState(String(item.targetMinutes ?? DEFAULT_LECTURE_TARGET_MINUTES));
  const [glow, setGlow] = useState(false);
  const focusMinutes = item.focusMinutes ?? 0;
  const targetMinutes = item.targetMinutes ?? DEFAULT_LECTURE_TARGET_MINUTES;
  const percent = item.progressPercent ?? lectureProgressPercent(focusMinutes, targetMinutes);
  const history = item.focusHistory ?? [];

  useEffect(() => {
    setTarget(String(item.targetMinutes ?? DEFAULT_LECTURE_TARGET_MINUTES));
  }, [item.targetMinutes]);

  const saveTarget = () => {
    const minutes = Number(target);
    if (!Number.isFinite(minutes) || minutes < 15 || minutes > 600) {
      toast.error("الوقت المستهدف بين 15 و600 دقيقة.");
      return;
    }
    onUpdateTarget(Math.round(minutes));
    toast.success("حُفظ الوقت المستهدف لهذه المحاضرة.");
  };

  const finishSession = (durationMinutes: number) => {
    const nextPercent = lectureProgressPercent(focusMinutes + durationMinutes, targetMinutes);
    const milestone = lectureMilestone(percent, nextPercent);
    onCompleteSession({
      subjectId,
      subjectItemId: item.id,
      goal: `مذاكرة: ${item.title}`,
      durationMinutes,
    });
    setSessionOpen(false);
    if (milestone) {
      const copy = lectureMilestoneCopy(milestone);
      setGlow(true);
      window.setTimeout(() => setGlow(false), 2400);
      toast.success(copy.title, { description: copy.body });
    } else {
      toast.success("سُجلت الجلسة على هذه المحاضرة.");
    }
  };

  return (
    <article
      className={`rounded-2xl bg-[#ead9dd] p-4 text-right dark:bg-white/10 ${glow ? "lecture-milestone-glow" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-0 items-center gap-3 text-right"
        >
          <span
            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${item.status === "done" ? "bg-[#371931] text-[#fff3e5]" : "border border-[#371931]/20 dark:border-white/20"}`}
          >
            {item.status === "done" ? <Check className="h-3.5 w-3.5" /> : null}
          </span>
          <span className="min-w-0">
            <strong
              className={`block truncate ${item.status === "done" ? "text-[#705466] line-through dark:text-[#ead9dd]/65" : "text-[#5b334f] dark:text-[#fff3e5]"}`}
            >
              {item.title}
            </strong>
            <small className="mt-1 flex items-center gap-1 text-xs text-[#705466] dark:text-[#ead9dd]">
              <Clock3 className="h-3.5 w-3.5" />
              {focusMinutes} د تركيز · الهدف {targetMinutes} د
            </small>
          </span>
        </button>
        <span className="shrink-0 text-xs font-bold text-[#9b7b3d]">{percent}%</span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#fff3e5] dark:bg-[#371931]">
        <div
          className={`h-full rounded-full transition-all ${percent >= 100 ? "bg-[#9b7b3d]" : percent >= 50 ? "bg-[#5b334f]" : "bg-[#705466]"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {percent >= 50 ? (
        <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-[#5b334f] dark:text-[#9b7b3d]">
          <Sparkles className="h-3.5 w-3.5" />
          {percent >= 100 ? "اكتمل هدف هذه المحاضرة." : "تجاوزت منتصف الوقت المستهدف."}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-[11px] font-bold text-[#705466] dark:text-[#ead9dd]">
          الهدف
          <input
            type="number"
            min={15}
            max={600}
            value={target}
            onChange={event => setTarget(event.target.value)}
            onBlur={saveTarget}
            className="w-16 rounded-lg border border-[#371931]/12 bg-[#fff3e5] px-2 py-1 text-center text-xs dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]"
          />
        </label>
        <button
          type="button"
          onClick={() => setSessionOpen(true)}
          className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[#371931] px-3 py-1.5 text-[11px] font-bold text-[#fff3e5]"
        >
          <Play className="h-3 w-3 fill-current" />
          جلسة سريعة {QUICK_SESSION_MINUTES} د
        </button>
        <button
          type="button"
          onClick={() => setHistoryOpen(open => !open)}
          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#371931]/12 px-3 py-1.5 text-[11px] font-bold text-[#5b334f] dark:border-white/15 dark:text-[#fff3e5]"
        >
          <CalendarDays className="h-3 w-3" />
          السجل {history.length}
        </button>
        <Link
          href={`/today?subjectId=${subjectId}&itemId=${item.id}&goal=${encodeURIComponent(`مذاكرة: ${item.title}`)}#focus-timer`}
          className="inline-flex min-h-9 items-center rounded-full px-2 py-1.5 text-[11px] font-bold text-[#705466] underline-offset-4 hover:underline dark:text-[#9b7b3d]"
        >
          جلسة أطول في يومك
        </Link>
      </div>

      {historyOpen ? (
        <div className="mt-3 space-y-2 rounded-xl bg-[#fff3e5]/80 p-3 dark:bg-[#371931]/70">
          <p className="text-[11px] font-bold text-[#9b7b3d]">جلسات هذه المحاضرة</p>
          {history.length ? (
            history.map(session => (
              <p
                key={session.id}
                className="flex items-center justify-between text-xs text-[#5b334f] dark:text-[#fff3e5]"
              >
                <span className="truncate">{session.goal}</span>
                <span className="mr-2 shrink-0">
                  {session.durationMinutes} د ·{" "}
                  {new Date(session.completedAt).toLocaleDateString("ar-EG")}
                </span>
              </p>
            ))
          ) : (
            <p className="text-xs text-[#705466] dark:text-[#ead9dd]">
              لم تُسجَّل جلسة بعد. ابدأ جلسة سريعة لتظهر هنا.
            </p>
          )}
        </div>
      ) : null}

      <Dialog open={sessionOpen} onOpenChange={setSessionOpen}>
        <DialogContent
          dir="rtl"
          className="border-[#371931]/12 bg-[#fff3e5] text-[#371931] sm:max-w-md dark:border-white/10 dark:bg-[#371931] dark:text-[#fff3e5]"
        >
          <DialogHeader className="text-right">
            <DialogTitle className="font-display text-2xl">جلسة سريعة</DialogTitle>
            <DialogDescription className="text-[#705466] dark:text-[#ead9dd]">
              مذاكرة {item.title} لمدة {QUICK_SESSION_MINUTES} دقيقة. الوقت يُحفظ على المحاضرة عند الاكتمال.
            </DialogDescription>
          </DialogHeader>
          <FocusTimer
            key={`${item.id}-${sessionOpen}`}
            compact
            autoStart
            initialMinutes={QUICK_SESSION_MINUTES}
            canStart
            soundEnabled={soundEnabled}
            soundVolume={soundVolume}
            onComplete={finishSession}
          />
        </DialogContent>
      </Dialog>
    </article>
  );
}
