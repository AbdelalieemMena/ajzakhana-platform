import React, { useState } from "react";
import { Briefcase, Clock3, Play, Sparkles } from "lucide-react";
import {
  GRADUATE_GROWTH_ANCHORS,
  GRADUATE_GROWTH_DURATIONS,
  GRADUATE_GROWTH_PRESETS,
} from "@shared/userExperience";

export function GraduateGrowthCard({
  jobTitle,
  workplace,
  onStartGrowthHour,
  onScheduleTask,
}: {
  jobTitle?: string | null;
  workplace?: string | null;
  onStartGrowthHour: (input: { goal: string; durationMinutes: number; anchor: string }) => void;
  onScheduleTask: (input: { title: string; anchor: string }) => void;
}) {
  const [goal, setGoal] = useState("");
  const [duration, setDuration] = useState<number>(45);
  const [anchor, setAnchor] = useState<string>("maghrib");

  const activeGoal = goal.trim();
  const contextLine = [jobTitle?.trim(), workplace?.trim()].filter(Boolean).join(" · ");

  return (
    <section
      className="relative overflow-hidden rounded-[2rem] border border-[#9b7b3d]/30 bg-[linear-gradient(135deg,#fffaf4_0%,#f4e6de_100%)] p-6 shadow-[0_18px_50px_rgba(55,25,49,.08)] dark:border-[#9b7b3d]/25 dark:bg-[linear-gradient(135deg,#2a1525_0%,#3c1f35_100%)]"
      dir="rtl"
      aria-label="ساعة تطويرك النهارده"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#371931] text-[#d4af5a] dark:bg-[#9b7b3d] dark:text-[#2a1525]">
            <Briefcase className="h-5 w-5" />
          </span>
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9b7b3d]">
              <Sparkles className="h-3.5 w-3.5" />
              روتين ما بعد الشغل
            </p>
            <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">
              ساعة تطويرك النهارده
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">
              {contextLine
                ? `وسط يومك في «${contextLine}»، احجز خطوة واحدة ثابتة لنفسك ومستقبلك.`
                : "بعد يوم شغل طويل، خطوة واحدة مركّزة كل يوم تصنع فرقًا كبيرًا في سنتك."}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <input
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            placeholder="عايز تنجز إيه لنفسك النهارده؟"
            className="w-full rounded-2xl border border-[#371931]/12 bg-white/85 px-4 py-3 text-sm text-[#371931] outline-none transition focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/15 dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {GRADUATE_GROWTH_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setGoal(preset)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  activeGoal === preset
                    ? "bg-[#371931] text-[#fff3e5] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
                    : "bg-[#ead9dd]/85 text-[#5b334f] hover:bg-[#ead9dd] dark:bg-white/10 dark:text-[#ead9dd]"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs font-bold text-[#705466] dark:text-[#ead9dd]">المدة</p>
            <div className="flex gap-2">
              {GRADUATE_GROWTH_DURATIONS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => setDuration(minutes)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition ${
                    duration === minutes
                      ? "border-[#371931] bg-[#371931] text-[#fff3e5] dark:border-[#9b7b3d] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
                      : "border-[#371931]/12 bg-white/70 text-[#5b334f] dark:border-white/10 dark:bg-white/5 dark:text-[#ead9dd]"
                  }`}
                >
                  <Clock3 className="h-3.5 w-3.5" />
                  {minutes} د
                </button>
              ))}
            </div>
          </div>

          <label className="block text-xs font-bold text-[#705466] dark:text-[#ead9dd]">
            أفضل وقت مرتبط بصلاتك
            <select
              value={anchor}
              onChange={(event) => setAnchor(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#371931]/12 bg-white/85 px-3 py-2 text-xs font-bold text-[#371931] outline-none dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
            >
              {GRADUATE_GROWTH_ANCHORS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!activeGoal}
            onClick={() =>
              onStartGrowthHour({ goal: activeGoal, durationMinutes: duration, anchor })
            }
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#371931] px-5 py-2.5 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#5b334f] disabled:opacity-50 dark:bg-[#9b7b3d] dark:text-[#2a1525]"
          >
            <Play className="h-4 w-4" />
            جهّز جلستي ({duration} دقيقة)
          </button>
          <button
            type="button"
            disabled={!activeGoal}
            onClick={() => {
              onScheduleTask({ title: activeGoal, anchor });
              setGoal("");
            }}
            className="rounded-full border border-[#371931]/20 bg-white/75 px-4 py-2.5 text-xs font-bold text-[#371931] transition hover:bg-white disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"
          >
            أضفها لمهام اليوم
          </button>
        </div>
      </div>
    </section>
  );
}
