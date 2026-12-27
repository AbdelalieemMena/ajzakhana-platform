// Dedicated daily review card for high-school students (ثانوية عامة / ثانوي).
// Track-aware quick subjects + one-click review session + next exam countdown.
import React, { useState } from "react";
import { BookOpen, Flame, Plus, Sparkles } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { AZHAR_HIGH_SCHOOL_SHARIA_SUBJECTS, isAzharProfile } from "@shared/azharSupport";
import { describeCountdown } from "@shared/studyPlan";

const SUBJECTS_BY_TRACK: Record<string, string[]> = {
  "علمي علوم": ["أحياء", "كيمياء", "فيزياء", "لغة عربية", "لغة إنجليزية"],
  "علمي رياضة": ["رياضيات بحتة", "ميكانيكا", "فيزياء", "كيمياء", "لغة إنجليزية"],
  "أدبي": ["تاريخ", "جغرافيا", "فلسفة ومنطق", "علم نفس", "لغة عربية"],
  default: ["لغة عربية", "لغة إنجليزية", "رياضيات", "علوم", "مراجعة شاملة"],
};

function trackSubjects(track?: string | null): string[] {
  if (!track) return SUBJECTS_BY_TRACK.default;
  if (track.includes("علوم")) return SUBJECTS_BY_TRACK["علمي علوم"];
  if (track.includes("رياض")) return SUBJECTS_BY_TRACK["علمي رياضة"];
  if (track.includes("أدبي") || track.includes("ادبي")) return SUBJECTS_BY_TRACK["أدبي"];
  return SUBJECTS_BY_TRACK.default;
}

export function HighSchoolReviewCard({
  track,
  grade,
  schoolName,
  onStartReview,
  onScheduleTask,
}: {
  track?: string | null;
  grade?: string | null;
  schoolName?: string | null;
  onStartReview: (input: { goal: string; durationMinutes: number }) => void;
  onScheduleTask: (input: { title: string; anchor: string }) => void;
}) {
  const isAzhar = isAzharProfile({ studentLevel: "high_school", highSchoolTrack: track, university: schoolName });
  const baseSubjects = trackSubjects(track);
  const subjects = isAzhar
    ? Array.from(new Set([...baseSubjects, ...AZHAR_HIGH_SCHOOL_SHARIA_SUBJECTS.slice(0, 5)]))
    : baseSubjects;
  const [selectedSubject, setSelectedSubject] = useState(subjects[0]);
  const [minutes, setMinutes] = useState(30);
  const exams = trpc.product.exams.listExams.useQuery();
  const nextExam = (exams.data ?? [])
    .filter((exam) => exam.daysRemaining >= 0)
    .sort((a, b) => a.daysRemaining - b.daysRemaining)[0];

  return (
    <section
      dir="rtl"
      className="relative overflow-hidden rounded-[2rem] border border-[#4e7a74]/25 bg-[linear-gradient(135deg,#2d514d_0%,#371931_100%)] p-6 text-[#fff3e5] shadow-[0_20px_55px_rgba(45,81,77,.2)] sm:p-7"
    >
      <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-[#d4af5a]/15 blur-2xl" />
      <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#d4af5a]">
            <Sparkles className="h-3.5 w-3.5" />
            مراجعة النهارده{isAzhar ? " · أزهر" : ""}{grade ? ` · ${grade}` : ""}{track ? ` · ${track}` : ""}
          </p>
          <h2 className="mt-2 font-display text-3xl leading-snug">
            خطوة ثابتة كل يوم تصنع المجموع.
          </h2>
          <p className="mt-1.5 text-sm text-[#ead9dd]">
            اختَر مادة وابدأ مراجعة مركّزة دلوقتي بدون تشتيت.
          </p>
        </div>
        {nextExam ? (
          <div className="shrink-0 rounded-2xl border border-[#d4af5a]/35 bg-white/10 px-4 py-3 text-center">
            <p className="text-[11px] font-bold text-[#d4af5a]">امتحان {nextExam.subject}</p>
            <p className="mt-1 text-sm font-bold">{describeCountdown(nextExam.daysRemaining)}</p>
          </div>
        ) : null}
      </div>

      <div className="relative mt-5 flex flex-wrap gap-2">
        {subjects.map((subject) => (
          <button
            key={subject}
            type="button"
            onClick={() => setSelectedSubject(subject)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedSubject === subject
                ? "bg-[#d4af5a] text-[#241021]"
                : "bg-white/10 text-[#fff3e5] hover:bg-white/20"
            }`}
          >
            {subject}
          </button>
        ))}
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        {[25, 30, 45].map((dur) => (
          <button
            key={dur}
            type="button"
            onClick={() => setMinutes(dur)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              minutes === dur
                ? "border-[#d4af5a] bg-[#d4af5a]/20 text-[#d4af5a]"
                : "border-white/15 text-[#ead9dd] hover:bg-white/10"
            }`}
          >
            {dur} د
          </button>
        ))}
        <button
          type="button"
          onClick={() =>
            onStartReview({ goal: `مراجعة ${selectedSubject}`, durationMinutes: minutes })
          }
          className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af5a] px-5 py-2 text-xs font-bold text-[#241021] transition hover:-translate-y-0.5 hover:bg-[#e5c77c]"
        >
          <Flame className="h-3.5 w-3.5" />
          ابدأ مراجعة {selectedSubject}
        </button>
        <button
          type="button"
          onClick={() =>
            onScheduleTask({ title: `مراجعة ${selectedSubject} (${minutes} د)`, anchor: "anytime" })
          }
          className="inline-flex items-center gap-1 rounded-full border border-white/20 px-4 py-2 text-xs font-bold text-[#fff3e5] transition hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
          أضفها لمهام اليوم
        </button>
      </div>
      <p className="relative mt-3 flex items-center gap-1.5 text-[11px] text-[#ead9dd]/80">
        <BookOpen className="h-3.5 w-3.5 text-[#d4af5a]" />
        بتذاكر بهدوء على جدولك — وكل دقيقة بتتحسب في سلسلتك.
      </p>
    </section>
  );
}
