// Floating mini focus/break timer rendered inside DashboardLayout so the
// countdown stays visible and interactive while the student moves between
// /today, /flashcards, /subjects, /exams, and /rooms.
import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { ArrowUpRight, Coffee, Flame, Pause, Play, X } from "lucide-react";
import { toast } from "sonner";
import {
  ACTIVE_FOCUS_KEY,
  FOCUS_STORE_EVENT,
  computeRemainingSeconds,
  getRecommendedBreakMinutes,
  pickBreakTip,
  readPersistedFocus,
  writePersistedFocus,
  type PersistedFocusSession,
} from "@/lib/persistentFocusStore";
import { playTourFinishSound } from "@/lib/tourSound";

function formatClock(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function FloatingFocusBar({
  soundEnabled = true,
  soundVolume = 70,
}: {
  soundEnabled?: boolean;
  soundVolume?: number;
}) {
  const [location, setLocation] = useLocation();
  const [session, setSession] = useState<PersistedFocusSession | null>(() => readPersistedFocus());
  const [remaining, setRemaining] = useState<number>(() => {
    const current = readPersistedFocus();
    return current ? computeRemainingSeconds(current) : 0;
  });
  const finishedHandledRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = (event?: Event) => {
      if (event && event.type === FOCUS_STORE_EVENT) {
        const key = (event as CustomEvent<{ key?: string }>).detail?.key;
        if (key && key !== ACTIVE_FOCUS_KEY) return;
      }
      const next = readPersistedFocus();
      setSession(next);
      setRemaining(next ? computeRemainingSeconds(next) : 0);
    };
    window.addEventListener(FOCUS_STORE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FOCUS_STORE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!session?.isRunning) return;
    const tick = () => {
      const nextRem = computeRemainingSeconds(session, Date.now());
      setRemaining(nextRem);
      if (nextRem <= 0 && finishedHandledRef.current !== session.updatedAt) {
        finishedHandledRef.current = session.updatedAt;
        const completed: PersistedFocusSession = {
          ...session,
          remainingSeconds: 0,
          isRunning: false,
          finished: true,
          endsAt: undefined,
          updatedAt: Date.now(),
        };
        writePersistedFocus(completed);
        setSession(completed);

        if (soundEnabled && soundVolume > 0) {
          playTourFinishSound(soundVolume);
        }
        const originPath = session.originPath || "/today";
        if (location !== originPath) {
          if (session.phase === "focus") {
            const breakMins = getRecommendedBreakMinutes(session.selectedMinutes);
            toast.success("أحسنت، اكتملت جلسة التركيز!", {
              description: pickBreakTip(Date.now()),
              duration: 12_000,
              action: {
                label: `استراحة ${breakMins} د`,
                onClick: () => {
                  const now = Date.now();
                  writePersistedFocus({
                    phase: "break",
                    selectedMinutes: breakMins,
                    remainingSeconds: breakMins * 60,
                    isRunning: true,
                    finished: false,
                    endsAt: now + breakMins * 60_000,
                    label: "استراحة قصيرة",
                    originPath,
                    updatedAt: now,
                  });
                },
              },
            });
          } else {
            toast.info("انتهت الاستراحة — جاهز للجولة الجاية؟", {
              description: "ارجع لمكان الجلسة وابدأ خطوة جديدة بهدوء.",
              duration: 9_000,
            });
          }
        }
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [session, location, soundEnabled, soundVolume]);

  if (!session) return null;

  const originPath = session.originPath || "/today";
  const isOnOrigin = location === originPath;
  const hasProgress =
    session.isRunning ||
    session.phase === "break" ||
    (session.remainingSeconds > 0 && session.remainingSeconds < session.selectedMinutes * 60);

  // Only float when the student navigates away from the page hosting the full timer.
  if (isOnOrigin || !hasProgress) return null;

  const toggle = () => {
    const now = Date.now();
    if (session.isRunning) {
      const nextRem = computeRemainingSeconds(session, now);
      writePersistedFocus({
        ...session,
        remainingSeconds: nextRem,
        isRunning: false,
        finished: nextRem === 0,
        endsAt: undefined,
        updatedAt: now,
      });
    } else {
      const nextRem =
        session.finished || session.remainingSeconds <= 0
          ? session.selectedMinutes * 60
          : session.remainingSeconds;
      writePersistedFocus({
        ...session,
        remainingSeconds: nextRem,
        isRunning: true,
        finished: false,
        endsAt: now + nextRem * 1000,
        updatedAt: now,
      });
    }
  };

  const dismiss = () => {
    writePersistedFocus(null);
  };

  const isBreak = session.phase === "break";

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 left-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-full border px-3 py-2 shadow-[0_14px_40px_rgba(36,16,33,.28)] backdrop-blur-md transition ${
        isBreak
          ? "border-[#4e7a74]/50 bg-[#1f3b38]/95 text-[#fff3e5]"
          : "border-[#d4af5a]/45 bg-[#2a1525]/95 text-[#fff3e5]"
      }`}
    >
      <span
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
          isBreak ? "bg-[#4e7a74] text-white" : "bg-[#d4af5a] text-[#2a1525]"
        }`}
      >
        {isBreak ? <Coffee className="h-4 w-4" /> : <Flame className="h-4 w-4" />}
      </span>

      <button
        type="button"
        onClick={() => setLocation(originPath)}
        className="min-w-0 text-right leading-tight focus:outline-none"
        title="العودة إلى المؤقت"
      >
        <span className="block font-mono text-sm font-bold tabular-nums">
          {formatClock(remaining)}
        </span>
        <span className="block max-w-[140px] truncate text-[10px] text-[#ead9dd]">
          {isBreak ? "استراحة قصيرة" : session.label || session.subjectName || "جلسة تركيز"}
        </span>
      </button>

      <button
        type="button"
        onClick={toggle}
        aria-label={session.isRunning ? "إيقاف مؤقت" : "استئناف"}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/15 text-[#fff3e5] transition hover:bg-white/25"
      >
        {session.isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
      </button>

      <button
        type="button"
        onClick={() => setLocation(originPath)}
        aria-label="افتح المؤقت"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-[#d4af5a] transition hover:bg-white/20"
      >
        <ArrowUpRight className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={dismiss}
        aria-label="إغلاق الشريط"
        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#ead9dd]/75 transition hover:bg-white/10 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
