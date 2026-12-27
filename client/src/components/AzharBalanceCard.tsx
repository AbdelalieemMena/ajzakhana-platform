// Dedicated dual-load balance card for Azhar students (university & high-school).
// Recognizes that Azhar students carry Sharia/Arabic subjects alongside full
// college/science curricula — with zero bias against anyone and gentle Egyptian humor.
import React, { useState } from "react";
import { BookOpen, Flame, Plus, RefreshCw, Scale, Sparkles } from "lucide-react";
import {
  AZHAR_BALANCE_TIPS,
  AZHAR_HIGH_SCHOOL_SHARIA_SUBJECTS,
  AZHAR_LIGHT_HUMOR,
  AZHAR_UNIVERSITY_SHARIA_SUBJECTS,
  dailySeed,
  pickHumorLine,
} from "@shared/azharSupport";

export function AzharBalanceCard({
  isHighSchool,
  dateKey,
  onStartSession,
  onScheduleTask,
}: {
  isHighSchool: boolean;
  dateKey: string;
  onStartSession: (input: { goal: string; durationMinutes: number }) => void;
  onScheduleTask: (input: { title: string; anchor: string }) => void;
}) {
  const shariaSubjects = isHighSchool
    ? AZHAR_HIGH_SCHOOL_SHARIA_SUBJECTS
    : AZHAR_UNIVERSITY_SHARIA_SUBJECTS;
  const majorLabel = isHighSchool ? "مواد التخصص" : "مواد الكلية";
  const [tab, setTab] = useState<"sharia" | "major">("sharia");
  const [selected, setSelected] = useState<string>(shariaSubjects[0]);
  const [humorOffset, setHumorOffset] = useState(0);

  const humorLine = pickHumorLine(true, dailySeed(dateKey) + humorOffset);
  const tip = AZHAR_BALANCE_TIPS[dailySeed(dateKey) % AZHAR_BALANCE_TIPS.length];

  const majorQuickGoals = isHighSchool
    ? ["أحياء / فيزياء", "كيمياء", "رياضيات", "لغة إنجليزية", "مراجعة عامة"]
    : ["محاضرة اليوم", "حل شيت / مسائل", "تلخيص عملي", "مراجعة ميدترم", "قراءة مرجع"];

  const activeChips = tab === "sharia" ? shariaSubjects : majorQuickGoals;

  return (
    <section
      dir="rtl"
      className="relative overflow-hidden rounded-[2rem] border border-[#d4af5a]/35 bg-[linear-gradient(135deg,#371931_0%,#2d4a46_100%)] p-6 text-[#fff3e5] shadow-[0_20px_55px_rgba(55,25,49,.2)] sm:p-7"
    >
      <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-[#d4af5a]/15 blur-3xl" />

      <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#d4af5a]">
            <Scale className="h-3.5 w-3.5" />
            توازن طالب الأزهر — شرعي + {isHighSchool ? "ثانوي" : "كلية"}
          </p>
          <h2 className="mt-2 font-display text-3xl leading-snug">
            شيلتك مزدوجة… وإنت قدّها!
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-7 text-[#ead9dd]">
            عارفين إن المواد الشرعية والعربية مع {majorLabel} مش بسيطة، فجهّزنا لك مساحة توزن الاتنين بهدوء — بدون ضغط ولا مقارنة بحد.
          </p>
        </div>
        <span className="shrink-0 rounded-2xl border border-[#d4af5a]/35 bg-white/10 px-4 py-2.5 text-center text-xs font-bold text-[#d4af5a]">
          {tip.label}
          <span className="mt-0.5 block text-[11px] font-normal text-[#ead9dd]">
            {tip.text}
          </span>
        </span>
      </div>

      {/* Tabs: Sharia vs Major */}
      <div className="relative mt-5 inline-flex rounded-full border border-white/15 bg-white/5 p-1">
        <button
          type="button"
          onClick={() => {
            setTab("sharia");
            setSelected(shariaSubjects[0]);
          }}
          className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
            tab === "sharia" ? "bg-[#d4af5a] text-[#241021]" : "text-[#ead9dd] hover:text-white"
          }`}
        >
          المواد الشرعية والعربية
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("major");
            setSelected(majorQuickGoals[0]);
          }}
          className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
            tab === "major" ? "bg-[#d4af5a] text-[#241021]" : "text-[#ead9dd] hover:text-white"
          }`}
        >
          {majorLabel}
        </button>
      </div>

      {/* Chips */}
      <div className="relative mt-4 flex flex-wrap gap-2">
        {activeChips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setSelected(chip)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selected === chip
                ? "bg-[#fff3e5] text-[#371931]"
                : "bg-white/10 text-[#fff3e5] hover:bg-white/20"
            }`}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            onStartSession({
              goal: tab === "sharia" ? `مراجعة ${selected} (أزهر)` : `مذاكرة ${selected}`,
              durationMinutes: tab === "sharia" ? 25 : 45,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af5a] px-5 py-2 text-xs font-bold text-[#241021] transition hover:-translate-y-0.5 hover:bg-[#e5c77c]"
        >
          <Flame className="h-3.5 w-3.5" />
          ابدأ {tab === "sharia" ? "٢٥ د شرعي" : "٤٥ د تخصص"}: {selected}
        </button>
        <button
          type="button"
          onClick={() =>
            onScheduleTask({
              title: tab === "sharia" ? `مراجعة ${selected}` : `مذاكرة ${selected}`,
              anchor: selected.includes("القرآن") ? "fajr" : tab === "sharia" ? "asr" : "dhuhr",
            })
          }
          className="inline-flex items-center gap-1 rounded-full border border-white/20 px-4 py-2 text-xs font-bold text-[#fff3e5] transition hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
          أضفها لجدول اليوم{selected.includes("القرآن") ? " (بعد الفجر)" : ""}
        </button>
      </div>

      {/* Lighthearted respectful humor bar */}
      <div className="relative mt-5 flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[.06] px-4 py-3">
        <p className="flex items-start gap-2 text-xs leading-6 text-[#f7ece0]">
          <Sparkles className="mt-1 h-3.5 w-3.5 shrink-0 text-[#d4af5a]" />
          <span>{humorLine}</span>
        </p>
        <button
          type="button"
          onClick={() => setHumorOffset((n) => (n + 1) % AZHAR_LIGHT_HUMOR.length)}
          aria-label="ابتسامة أخرى"
          title="ابتسامة أخرى"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-bold text-[#d4af5a] transition hover:bg-white/10"
        >
          <RefreshCw className="h-3 w-3" />
          غيرها
        </button>
      </div>
      <p className="relative mt-2 flex items-center gap-1.5 text-[11px] text-[#ead9dd]/75">
        <BookOpen className="h-3.5 w-3.5 text-[#d4af5a]" />
        لكل طالب طريقه وتقديره — إحنا بس بنراعِي الحمل الزيادة بهدوء وابتسامة.
      </p>
    </section>
  );
}
