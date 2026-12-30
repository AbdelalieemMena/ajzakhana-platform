import { Coffee, Flame, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import React, { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { createFocusTimerState, reduceFocusTimer } from "@/lib/focusTimerModel";
import { AMBIENT_OPTIONS, createAmbientController, type AmbientPreset } from "@/lib/ambientSound";
import {
  FOCUS_PRESETS,
  FOCUS_STORE_EVENT,
  DAILY_FOCUS_LOG_KEY,
  computeRemainingSeconds,
  getRecommendedBreakMinutes,
  readDailyFocusLog,
  readPersistedFocus,
  writePersistedFocus,
  type FocusPhase,
} from "@/lib/persistentFocusStore";
import { DistractionPad, SessionReflectionCard } from "@/components/study/FocusExtras";

function formatSeconds(value: number) {
  const minutes = Math.floor(value / 60).toString().padStart(2, "0");
  const seconds = (value % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function shouldPlayCompletionTone(soundEnabled: boolean, soundVolume: number) { return soundEnabled && soundVolume > 0; }

export function normalizeCustomMinutes(value: string | number) {
  const parsed = typeof value === "number" ? value : Number(value.trim());
  if (!Number.isFinite(parsed)) return null;
  const minutes = Math.round(parsed);
  return minutes >= 1 && minutes <= 240 ? minutes : null;
}

function playCompletionTone(volume = 1) {
  if (typeof window === "undefined") return;
  const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return;
  const context = new AudioContextConstructor();
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.11 * volume), context.currentTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.1);
  gain.connect(context.destination);
  [523.25, 659.25].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    oscillator.start(context.currentTime + index * 0.18);
    oscillator.stop(context.currentTime + 0.52 + index * 0.18);
  });
  window.setTimeout(() => context.close(), 1400);
}

export function FocusTimer({
  initialMinutes = 25,
  onComplete,
  compact = false,
  canStart = true,
  onStartBlocked,
  soundEnabled = true,
  soundVolume = 70,
  autoStart = false,
  sessionLabel,
  subjectName,
  persist,
  showExtras,
}: {
  initialMinutes?: number;
  onComplete?: (durationMinutes: number) => void;
  compact?: boolean;
  canStart?: boolean;
  onStartBlocked?: () => void;
  soundEnabled?: boolean;
  soundVolume?: number;
  autoStart?: boolean;
  sessionLabel?: string;
  subjectName?: string;
  persist?: boolean;
  showExtras?: boolean;
}) {
  const shouldPersist = persist ?? !compact;
  const extrasEnabled = showExtras ?? !compact;

  const [state, dispatch] = useReducer(reduceFocusTimer, initialMinutes, createFocusTimerState);
  const [phase, setPhase] = useState<FocusPhase>("focus");
  const [customMinutes, setCustomMinutes] = useState(String(initialMinutes));
  const [customMinutesError, setCustomMinutesError] = useState("");
  const [ambient, setAmbient] = useState<AmbientPreset>("off");
  const [showReflection, setShowReflection] = useState(false);
  const [lastFocusMinutes, setLastFocusMinutes] = useState(initialMinutes);
  const [todayCount, setTodayCount] = useState(() => readDailyFocusLog().sessions.length);

  const ambientRef = useRef<ReturnType<typeof createAmbientController> | null>(null);
  const completionHandled = useRef(false);
  const hydratedRef = useRef(false);
  const progress = useMemo(
    () => Math.max(0, Math.min(1, 1 - state.remainingSeconds / (state.selectedMinutes * 60))),
    [state.remainingSeconds, state.selectedMinutes]
  );

  // Sync today's reflection session counter.
  useEffect(() => {
    if (!extrasEnabled) return;
    const sync = (event?: Event) => {
      if (event && event.type === FOCUS_STORE_EVENT) {
        const key = (event as CustomEvent<{ key?: string }>).detail?.key;
        if (key && key !== DAILY_FOCUS_LOG_KEY) return;
      }
      setTodayCount(readDailyFocusLog().sessions.length);
    };
    window.addEventListener(FOCUS_STORE_EVENT, sync);
    return () => window.removeEventListener(FOCUS_STORE_EVENT, sync);
  }, [extrasEnabled]);

  // Re-hydrate an active persisted session on mount (e.g. returning to /today).
  useEffect(() => {
    if (!shouldPersist || hydratedRef.current) return;
    hydratedRef.current = true;
    const saved = readPersistedFocus();
    if (!saved) return;
    const originPath = typeof window !== "undefined" ? window.location.pathname : "/today";
    if (saved.originPath && saved.originPath !== originPath) return;
    const remaining = computeRemainingSeconds(saved, Date.now());
    if (saved.isRunning && remaining > 0) {
      setPhase(saved.phase);
      setCustomMinutes(String(saved.selectedMinutes));
      dispatch({ type: "reset", minutes: saved.selectedMinutes });
      // Sync local state directly by starting with exact remaining seconds.
      const nowMs = Date.now();
      const diffMinutes = Math.max(1, saved.selectedMinutes);
      dispatch({ type: "toggle", canStart: true, now: nowMs - (diffMinutes * 60 - remaining) * 1000 });
      dispatch({ type: "tick", now: nowMs });
    } else if (!saved.isRunning && remaining === 0 && saved.finished && saved.phase === "focus") {
      setLastFocusMinutes(saved.selectedMinutes);
      setShowReflection(true);
    }
  }, [shouldPersist]);

  // Ambient focus audio: starts when selected and focus timer is running,
  // automatically stops when paused/finished/unmounted or on break.
  useEffect(() => {
    if (!ambientRef.current && typeof window !== "undefined") {
      ambientRef.current = createAmbientController();
    }
    const ctrl = ambientRef.current;
    if (!ctrl) return;
    if (ambient !== "off" && state.isRunning && phase === "focus" && soundEnabled && soundVolume > 0) {
      ctrl.start(ambient, soundVolume);
    } else {
      ctrl.stop();
    }
  }, [ambient, state.isRunning, phase, soundEnabled, soundVolume]);

  useEffect(() => {
    return () => {
      ambientRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (!autoStart) return;
    dispatch({ type: "toggle", canStart: true, now: Date.now() });
  }, [autoStart]);

  useEffect(() => {
    if (!state.isRunning) return;
    // Ticks only trigger a re-read of the wall clock; a throttled or frozen tab
    // catches up on the next tick or as soon as it becomes visible again.
    const sync = () => dispatch({ type: "tick", now: Date.now() });
    const interval = window.setInterval(sync, 1000);
    document.addEventListener("visibilitychange", sync);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", sync); };
  }, [state.isRunning]);

  // Keep localStorage in sync so FloatingFocusBar stays live across routes.
  useEffect(() => {
    if (!shouldPersist || !hydratedRef.current) return;
    if (state.isRunning || (state.remainingSeconds > 0 && state.remainingSeconds < state.selectedMinutes * 60) || state.finished) {
      writePersistedFocus({
        phase,
        selectedMinutes: state.selectedMinutes,
        remainingSeconds: state.remainingSeconds,
        isRunning: state.isRunning,
        finished: state.finished,
        endsAt: state.endsAt,
        label: sessionLabel || (phase === "break" ? "استراحة قصيرة" : undefined),
        subjectName,
        originPath: typeof window !== "undefined" ? window.location.pathname : "/today",
        updatedAt: Date.now(),
      });
    }
  }, [
    shouldPersist,
    phase,
    state.isRunning,
    state.remainingSeconds,
    state.selectedMinutes,
    state.finished,
    state.endsAt,
    sessionLabel,
    subjectName,
  ]);

  useEffect(() => {
    if (!state.finished) { completionHandled.current = false; return; }
    if (completionHandled.current) return;
    completionHandled.current = true;
    if (shouldPlayCompletionTone(soundEnabled, soundVolume)) playCompletionTone(Math.max(0, Math.min(100, soundVolume)) / 100);
    if (phase === "focus") {
      setLastFocusMinutes(state.selectedMinutes);
      if (extrasEnabled) setShowReflection(true);
      onComplete?.(state.selectedMinutes);
    }
  }, [state.finished, state.selectedMinutes, onComplete, soundEnabled, soundVolume, phase, extrasEnabled]);

  const circleSize = compact ? 120 : 156;
  const radius = compact ? 48 : 64;
  const circumference = 2 * Math.PI * radius;

  const toggle = () => {
    if (phase === "focus" && !state.isRunning && !canStart) { onStartBlocked?.(); return; }
    if (!state.isRunning) {
      const requestedMinutes = normalizeCustomMinutes(customMinutes);
      if (!requestedMinutes) { setCustomMinutesError("اكتب مدة صحيحة من 1 إلى 240 دقيقة."); return; }
      setCustomMinutesError("");
      setShowReflection(false);
      if (requestedMinutes !== state.selectedMinutes) dispatch({ type: "reset", minutes: requestedMinutes });
    }
    dispatch({ type: "toggle", canStart: phase === "break" ? true : canStart, now: Date.now() });
  };

  const applyMinutes = (minutes: number, nextPhase: FocusPhase = phase, autoRun = false) => {
    setPhase(nextPhase);
    setCustomMinutesError("");
    setCustomMinutes(String(minutes));
    setShowReflection(false);
    dispatch({ type: "reset", minutes });
    if (autoRun) {
      const now = Date.now();
      dispatch({ type: "toggle", canStart: true, now });
      if (shouldPersist) {
        writePersistedFocus({
          phase: nextPhase,
          selectedMinutes: minutes,
          remainingSeconds: minutes * 60,
          isRunning: true,
          finished: false,
          endsAt: now + minutes * 60_000,
          label: nextPhase === "break" ? "استراحة قصيرة" : sessionLabel,
          subjectName,
          originPath: typeof window !== "undefined" ? window.location.pathname : "/today",
          updatedAt: now,
        });
      }
    }
  };

  const applyCustomMinutes = () => {
    const minutes = normalizeCustomMinutes(customMinutes);
    if (!minutes) { setCustomMinutesError("اكتب مدة صحيحة من 1 إلى 240 دقيقة."); return; }
    applyMinutes(minutes, phase, false);
  };

  const resetAll = () => {
    setShowReflection(false);
    setPhase("focus");
    dispatch({ type: "reset", minutes: normalizeCustomMinutes(customMinutes) ?? initialMinutes });
    if (shouldPersist) writePersistedFocus(null);
  };

  const isBreak = phase === "break";
  const breakMinutes = getRecommendedBreakMinutes(lastFocusMinutes || state.selectedMinutes);

  return (
    <div
      className={
        compact
          ? `rounded-3xl p-4 text-[#fff3e5] ${isBreak ? "bg-[#1f3b38]" : "bg-[#371931]"}`
          : `rounded-[2rem] p-6 text-[#fff3e5] transition-colors ${isBreak ? "bg-[#1f3b38]" : "bg-[#371931]"}`
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex items-center gap-1 text-xs text-[#fff3e5]">
              {isBreak ? <Coffee className="h-3.5 w-3.5 text-[#9be0c8]" /> : <Flame className="h-3.5 w-3.5 text-[#d4af5a]" />}
              {isBreak ? "استراحة قصيرة" : "جلسة تركيز"}
            </p>
            {extrasEnabled && todayCount > 0 ? (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#d4af5a]">
                {todayCount} {todayCount === 1 ? "جلسة" : "جلسات"} اليوم
              </span>
            ) : null}
          </div>
          <p className={compact ? "mt-1 font-display text-2xl" : "mt-2 font-display text-4xl"}>
            {state.finished
              ? isBreak
                ? "جاهز للجولة الجاية"
                : "أحسنت، اكتملت"
              : state.isRunning
                ? isBreak
                  ? "خُد نفسك وريّح"
                  : "في قلب الجلسة"
                : isBreak
                  ? "وقت استراحة"
                  : "جاهزة للبدء"}
          </p>
        </div>
        {extrasEnabled ? (
          <button
            type="button"
            onClick={() => applyMinutes(isBreak ? initialMinutes : getRecommendedBreakMinutes(state.selectedMinutes), isBreak ? "focus" : "break", false)}
            className="shrink-0 rounded-full border border-white/20 px-2.5 py-1 text-[10px] font-bold text-[#ead9dd] transition hover:bg-white/10"
          >
            {isBreak ? "رجوع للتركيز" : "استراحة"}
          </button>
        ) : (
          <Volume2 className="h-5 w-5 text-[#9b7b3d]" />
        )}
      </div>

      {extrasEnabled && !state.isRunning && !isBreak ? (
        <div className="mt-3 flex flex-wrap gap-1.5" dir="rtl" role="group" aria-label="مدد مقترحة">
          {FOCUS_PRESETS.map((preset) => {
            const active = state.selectedMinutes === preset.minutes;
            return (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => applyMinutes(preset.minutes, "focus", false)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? "bg-[#d4af5a] text-[#241021]"
                    : "bg-white/10 text-[#ead9dd] hover:bg-white/20"
                }`}
                title={preset.hint}
              >
                {preset.minutes === 5 ? "5 د · كسر التسويف" : preset.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="mx-auto mt-4 grid place-items-center" style={{ height: circleSize, width: circleSize }}>
        <svg width={circleSize} height={circleSize} className="-rotate-90">
          <circle cx={circleSize / 2} cy={circleSize / 2} r={radius} fill="none" stroke="rgba(255,243,229,.16)" strokeWidth="8" />
          <circle
            cx={circleSize / 2}
            cy={circleSize / 2}
            r={radius}
            fill="none"
            stroke={isBreak ? "#9be0c8" : "#9b7b3d"}
            strokeLinecap="round"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-500"
          />
        </svg>
        <span className="absolute text-center text-2xl font-bold tabular-nums">{formatSeconds(state.remainingSeconds)}</span>
      </div>

      <div className="mt-4">
        <label className="sr-only" htmlFor="focus-custom-minutes">مدة جلسة التركيز بالدقائق</label>
        <div className="flex items-center gap-2">
          <input
            id="focus-custom-minutes"
            type="number"
            min="1"
            max="240"
            step="1"
            inputMode="numeric"
            value={customMinutes}
            disabled={state.isRunning}
            onChange={(event) => { setCustomMinutes(event.target.value); setCustomMinutesError(""); }}
            onKeyDown={(event) => { if (event.key === "Enter") applyCustomMinutes(); }}
            aria-invalid={Boolean(customMinutesError)}
            aria-describedby={customMinutesError ? "focus-custom-minutes-error" : undefined}
            className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-center text-sm font-bold text-[#fff3e5] outline-none placeholder:text-[#fff3e5]/70 focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/25 disabled:opacity-50"
            placeholder="بالدقائق"
          />
          <button
            type="button"
            disabled={state.isRunning}
            onClick={applyCustomMinutes}
            className="rounded-full bg-[#9b7b3d] px-4 py-2 text-xs font-bold text-[#371931] transition hover:bg-[#b18e48] disabled:opacity-50"
          >
            تطبيق
          </button>
        </div>
        {customMinutesError ? (
          <p id="focus-custom-minutes-error" role="alert" className="mt-2 text-center text-xs font-bold text-[#d4af5a]">{customMinutesError}</p>
        ) : (
          <p className="mt-2 text-center text-[11px] text-[#fff3e5]/85">
            {isBreak ? "استراحة سريعة لتجديد طاقتك" : "اختر أي مدة من دقيقة إلى 240 دقيقة"}
          </p>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <button onClick={toggle} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#fff3e5] px-4 py-2.5 text-sm font-bold text-[#371931]">
          {state.isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
          {state.isRunning
            ? "إيقاف مؤقت"
            : state.finished
              ? isBreak
                ? "ابدأ جولة تركيز"
                : "جلسة جديدة"
              : "ابدأ"}
        </button>
        <button onClick={resetAll} aria-label="إعادة ضبط المؤقت" className="grid h-10 w-10 place-items-center rounded-full border border-white/25">
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {extrasEnabled && showReflection && phase === "focus" ? (
        <SessionReflectionCard
          focusMinutes={lastFocusMinutes}
          breakMinutes={breakMinutes}
          subjectName={subjectName}
          onStartBreak={() => applyMinutes(breakMinutes, "break", true)}
          onDismiss={() => setShowReflection(false)}
        />
      ) : null}

      {extrasEnabled && state.finished && phase === "break" ? (
        <button
          type="button"
          onClick={() => applyMinutes(lastFocusMinutes || initialMinutes, "focus", false)}
          className="mt-3 w-full rounded-full bg-[#d4af5a] px-4 py-2 text-xs font-bold text-[#241021] transition hover:bg-[#e5c477]"
        >
          ارجع لجلسة {lastFocusMinutes || initialMinutes} دقيقة
        </button>
      ) : null}

      {!isBreak ? (
        <div className="mt-3 border-t border-white/10 pt-3" dir="rtl">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#ead9dd]">
            <span className="inline-flex items-center gap-1 font-bold">
              {ambient === "off" ? <VolumeX className="h-3.5 w-3.5 opacity-70" /> : <Volume2 className="h-3.5 w-3.5 text-[#d4af5a]" />}
              صوت خلفية للتركيز
            </span>
            {ambient !== "off" && !state.isRunning ? (
              <span className="text-[10px] text-[#d4af5a]">يشتغل مع بدء المؤقت</span>
            ) : null}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="أصوات التركيز الهادئة">
            {AMBIENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={ambient === opt.id}
                onClick={() => setAmbient(opt.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  ambient === opt.id
                    ? "bg-[#d4af5a] text-[#241021]"
                    : "bg-white/10 text-[#ead9dd] hover:bg-white/20"
                }`}
              >
                <span className="ml-1" aria-hidden="true">{opt.icon}</span>
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {extrasEnabled ? <DistractionPad /> : null}
    </div>
  );
}
