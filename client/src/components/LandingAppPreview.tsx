import { CalendarDays, Check, MoonStar, Sparkles } from "lucide-react";
import React, { useState } from "react";
import { FocusTimer } from "./FocusTimer";
import { findNextPrayer, prayerRemainingMinutes } from "./PrayerSchedule";
import { landingPreviewContent } from "@/lib/landingPreviewContent";

export function LandingAppPreview({ onOpenApp }: { onOpenApp: () => void }) {
  const [taskDone, setTaskDone] = useState(false);
  const [wirdDone, setWirdDone] = useState(false);
  const [previewMinutes, setPreviewMinutes] = useState(25);
  const [now, setNow] = useState(() => new Date());
  const previewTimings = [{ key: "Fajr", label: "الفجر", time: "04:52" }, { key: "Dhuhr", label: "الظهر", time: "12:58" }, { key: "Asr", label: "العصر", time: "16:35" }, { key: "Maghrib", label: "المغرب", time: "19:31" }, { key: "Isha", label: "العشاء", time: "20:53" }];
  const nextPrayer = findNextPrayer(previewTimings, "Africa/Cairo", now) ?? previewTimings[0];
  const nextPrayerRemaining = prayerRemainingMinutes(nextPrayer.time, "Africa/Cairo", now);

  React.useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[550px]">
      <div className="soft-float absolute -right-8 top-12 h-44 w-44 rounded-full bg-[#705466]/30 blur-3xl" />
      <div className="preview-shell group relative rounded-[2.5rem] border border-white/60 bg-white/38 p-4 shadow-[0_32px_85px_rgba(55,25,49,.17)] backdrop-blur-2xl transition duration-500 hover:-translate-y-2 hover:shadow-[0_40px_100px_rgba(55,25,49,.25)] focus-within:-translate-y-2 sm:p-5">
        <div className="preview-sheen pointer-events-none absolute inset-0 rounded-[2.5rem] opacity-0 transition duration-500 group-hover:opacity-100" />
        <div className="relative rounded-[2rem] border border-[#371931]/10 bg-[#ead9dd]/88 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#705466]">{landingPreviewContent.eyebrow}</p>
              <h2 className="select-none font-display text-3xl text-[#371931]">{landingPreviewContent.title}</h2>
            </div>
            <div className="preview-icon grid h-11 w-11 place-items-center rounded-2xl bg-[#371931] text-[#9b7b3d] shadow-[0_10px_22px_rgba(55,25,49,.16)] transition duration-300 group-hover:rotate-6 group-hover:scale-110">
              <CalendarDays className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1.05fr_.95fr]">
            <div className="preview-timer transition duration-300 group-hover:-translate-y-1">
              <FocusTimer key={previewMinutes} initialMinutes={previewMinutes} compact onComplete={() => setTaskDone(true)} />
            </div>
            <div className="space-y-3">
              <div className="preview-mini-card rounded-2xl bg-[#fff3e5] p-4 transition duration-300 hover:-translate-y-1 hover:rotate-[.5deg] hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <div><p className="text-xs text-[#705466]">{landingPreviewContent.prayerLabel}</p><p className="mt-1 font-display text-2xl text-[#371931]">{nextPrayer.label}</p></div>
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#ead9dd] text-[#705466] shadow-sm"><MoonStar className="h-5 w-5 transition duration-300 hover:rotate-12" /></span>
                </div>
                <p className="mt-2 text-xs text-[#705466]">متبقٍ {nextPrayerRemaining} دقيقة · القاهرة</p>
              </div>
              <button onClick={() => setTaskDone((done) => !done)} className={`preview-mini-card flex w-full items-center justify-between rounded-2xl border p-4 text-right transition duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d] ${taskDone ? "border-[#9b7b3d] bg-[#9b7b3d]" : "border-[#371931]/10 bg-white"}`}>
                <span><span className="block text-sm font-bold text-[#371931]">{landingPreviewContent.taskTitle}</span><span className="mt-1 block text-xs text-[#705466]">جلسة مرتبطة بالمادة</span></span>
                <span className={`grid h-7 w-7 place-items-center rounded-full transition-transform duration-300 ${taskDone ? "scale-110 bg-[#9b7b3d] text-white" : "border border-[#371931]/20"}`}>{taskDone && <Check className="h-4 w-4" />}</span>
              </button>
              <button onClick={() => setWirdDone((done) => !done)} className={`preview-mini-card flex w-full items-center justify-between rounded-2xl border p-4 text-right transition duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d] ${wirdDone ? "border-[#9b7b3d] bg-[#fff3e5]" : "border-[#371931]/10 bg-white"}`}>
                <span><span className="block text-sm font-bold text-[#371931]">{landingPreviewContent.wirdTitle}</span><span className="mt-1 block text-xs text-[#705466]">صفحتان لطيفتان اليوم</span></span>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#9b7b3d] text-[#9b7b3d] shadow-sm"><Sparkles className="h-4 w-4 transition duration-300 hover:rotate-12" /></span>
              </button>
            </div>
          </div>
          <button onClick={onOpenApp} className="relative mt-4 w-full overflow-hidden rounded-2xl border border-dashed border-[#371931]/18 bg-[#ead9dd]/65 px-4 py-3 text-sm font-bold text-[#5b334f] transition duration-300 hover:-translate-y-0.5 hover:bg-[#ead9dd] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d]">
            {landingPreviewContent.openAppLabel} <span aria-hidden="true" className="mr-2 inline-block transition-transform duration-300 group-hover:-translate-x-1">←</span>
          </button>
        </div>
      </div>
    </div>
  );
}
