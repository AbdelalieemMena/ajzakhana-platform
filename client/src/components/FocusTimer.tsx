import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import React, { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { createFocusTimerState, reduceFocusTimer } from "@/lib/focusTimerModel";
import { AMBIENT_OPTIONS, createAmbientController, type AmbientPreset } from "@/lib/ambientSound";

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

export function FocusTimer({ initialMinutes = 25, onComplete, compact = false, canStart = true, onStartBlocked, soundEnabled = true, soundVolume = 70, autoStart = false }: { initialMinutes?: number; onComplete?: (durationMinutes: number) => void; compact?: boolean; canStart?: boolean; onStartBlocked?: () => void; soundEnabled?: boolean; soundVolume?: number; autoStart?: boolean; }) {
  const [state, dispatch] = useReducer(reduceFocusTimer, initialMinutes, createFocusTimerState);
  const [customMinutes, setCustomMinutes] = useState(String(initialMinutes));
  const [customMinutesError, setCustomMinutesError] = useState("");
  const [ambient, setAmbient] = useState<AmbientPreset>("off");
  const ambientRef = useRef<ReturnType<typeof createAmbientController> | null>(null);
  const completionHandled = useRef(false);
  const progress = useMemo(() => Math.max(0, Math.min(1, 1 - state.remainingSeconds / (state.selectedMinutes * 60))), [state.remainingSeconds, state.selectedMinutes]);

  // Ambient focus audio: starts when selected and timer is running (or toggled preview),
  // automatically stops when paused/finished/unmounted.
  useEffect(() => {
    if (!ambientRef.current && typeof window !== "undefined") {
      ambientRef.current = createAmbientController();
    }
    const ctrl = ambientRef.current;
    if (!ctrl) return;
    if (ambient !== "off" && state.isRunning && soundEnabled && soundVolume > 0) {
      ctrl.start(ambient, soundVolume);
    } else {
      ctrl.stop();
    }
  }, [ambient, state.isRunning, soundEnabled, soundVolume]);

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

  useEffect(() => {
    if (!state.finished) { completionHandled.current = false; return; }
    if (completionHandled.current) return;
    completionHandled.current = true;
    if (shouldPlayCompletionTone(soundEnabled, soundVolume)) playCompletionTone(Math.max(0, Math.min(100, soundVolume)) / 100);
    onComplete?.(state.selectedMinutes);
  }, [state.finished, state.selectedMinutes, onComplete, soundEnabled, soundVolume]);

  const circleSize = compact ? 120 : 156;
  const radius = compact ? 48 : 64;
  const circumference = 2 * Math.PI * radius;
  const toggle = () => {
    if (!state.isRunning && !canStart) { onStartBlocked?.(); return; }
    if (!state.isRunning) {
      const requestedMinutes = normalizeCustomMinutes(customMinutes);
      if (!requestedMinutes) { setCustomMinutesError("اكتب مدة صحيحة من 1 إلى 240 دقيقة."); return; }
      setCustomMinutesError("");
      if (requestedMinutes !== state.selectedMinutes) dispatch({ type: "reset", minutes: requestedMinutes });
    }
    dispatch({ type: "toggle", canStart, now: Date.now() });
  };
  const applyCustomMinutes = () => {
    const minutes = normalizeCustomMinutes(customMinutes);
    if (!minutes) { setCustomMinutesError("اكتب مدة صحيحة من 1 إلى 240 دقيقة."); return; }
    setCustomMinutesError("");
    setCustomMinutes(String(minutes));
    dispatch({ type: "reset", minutes });
  };

  return <div className={compact ? "rounded-3xl bg-[#371931] p-4 text-[#fff3e5]" : "rounded-[2rem] bg-[#371931] p-6 text-[#fff3e5]"}>
    <div className="flex items-start justify-between"><div><p className="text-xs text-[#fff3e5]">جلسة تركيز</p><p className={compact ? "mt-1 font-display text-2xl" : "mt-2 font-display text-4xl"}>{state.finished ? "أحسنت، اكتملت" : state.isRunning ? "في قلب الجلسة" : "جاهزة للبدء"}</p></div><Volume2 className="h-5 w-5 text-[#9b7b3d]" /></div>
    <div className="mx-auto mt-4 grid place-items-center" style={{ height: circleSize, width: circleSize }}><svg width={circleSize} height={circleSize} className="-rotate-90"><circle cx={circleSize / 2} cy={circleSize / 2} r={radius} fill="none" stroke="rgba(255,243,229,.16)" strokeWidth="8" /><circle cx={circleSize / 2} cy={circleSize / 2} r={radius} fill="none" stroke="#9b7b3d" strokeLinecap="round" strokeWidth="8" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} className="transition-[stroke-dashoffset] duration-500" /></svg><span className="absolute text-center text-2xl font-bold tabular-nums">{formatSeconds(state.remainingSeconds)}</span></div>
    <div className="mt-4"><label className="sr-only" htmlFor="focus-custom-minutes">مدة جلسة التركيز بالدقائق</label><div className="flex items-center gap-2"><input id="focus-custom-minutes" type="number" min="1" max="240" step="1" inputMode="numeric" value={customMinutes} disabled={state.isRunning} onChange={(event) => { setCustomMinutes(event.target.value); setCustomMinutesError(""); }} onKeyDown={(event) => { if (event.key === "Enter") applyCustomMinutes(); }} aria-invalid={Boolean(customMinutesError)} aria-describedby={customMinutesError ? "focus-custom-minutes-error" : undefined} className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-center text-sm font-bold text-[#fff3e5] outline-none placeholder:text-[#fff3e5]/70 focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/25 disabled:opacity-50" placeholder="بالدقائق" /><button type="button" disabled={state.isRunning} onClick={applyCustomMinutes} className="rounded-full bg-[#9b7b3d] px-4 py-2 text-xs font-bold text-[#371931] transition hover:bg-[#9b7b3d] disabled:opacity-50">تطبيق</button></div>{customMinutesError ? <p id="focus-custom-minutes-error" role="alert" className="mt-2 text-center text-xs font-bold text-[#9b7b3d]">{customMinutesError}</p> : <p className="mt-2 text-center text-[11px] text-[#fff3e5]">اختر أي مدة من دقيقة إلى 240 دقيقة</p>}</div>
    <div className="mt-4 flex gap-2"><button onClick={toggle} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#fff3e5] px-4 py-2.5 text-sm font-bold text-[#371931]">{state.isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}{state.isRunning ? "إيقاف مؤقت" : state.finished ? "جلسة جديدة" : "ابدأ"}</button><button onClick={() => dispatch({ type: "reset" })} aria-label="إعادة ضبط المؤقت" className="grid h-10 w-10 place-items-center rounded-full border border-white/25"><RotateCcw className="h-4 w-4" /></button></div>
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
  </div>;
}
