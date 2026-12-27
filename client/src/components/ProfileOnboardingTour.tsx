// Cinematic, blurred, line-by-line onboarding tour for the Profile page.
//
// Shows once automatically on a user's first visit to /profile, and can be
// replayed anytime from the Profile header. Text reveals line by line with a
// calm typewriter rhythm instead of dumping a block of copy at once.
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Award, Flame, Sparkles, UserRound, X } from "lucide-react";
import { brandMascot } from "@/lib/brandAssets";
import type { UserExperience } from "@shared/userExperience";

export const PROFILE_TOUR_KEY = "ajzakhana-profile-tour-seen-v2";

function storageKeyForUser(userId?: number | null): string {
  return userId ? `${PROFILE_TOUR_KEY}:${userId}` : PROFILE_TOUR_KEY;
}

type TourStep = {
  id: string;
  kicker: string;
  title: string;
  icon: typeof Sparkles;
  lines: string[];
  ctaHint?: string;
};

function buildSteps(firstName: string | null, experience: UserExperience): TourStep[] {
  const greet = firstName ? `أهلًا بيك يا ${firstName}` : "أهلًا بيك في مساحتك";
  const identityLines =
    experience === "graduate"
      ? [
          "النسخة دي اتظبطت ليك كخريج…",
          "مساراتك، أهدافك، وساعة تطويرك اليومية.",
          "وكل كلمة في السايدبار بتتكلم بلغتك إنت.",
        ]
      : experience === "high_school"
        ? [
            "مساحتك اتظبطت لرحلتك في الثانوي…",
            "جدول حصصك، جلسات تركيزك، وصلواتك في مكان واحد.",
            "بلا دوشة ولا تشتيت — خطوة واحدة كل يوم.",
          ]
        : [
            "هنا تلاقي صورتك الكاملة كطالب…",
            "ساعات تركيزك، جلسات غرفك، ومهامك المنجزة.",
            "تقدر تعدّل كليتك وجامعتك في أي وقت من الإعدادات.",
          ];

  return [
    {
      id: "intention",
      kicker: "٠٠ · تذكرة قبل البداية",
      title: "جدّد نيتك أولًا",
      icon: Sparkles,
      lines: [
        "قال ﷺ: «إنَّما الأعمالُ بالنِّيَّاتِ، وإنَّما لكلِّ امرئٍ ما نوى».",
        experience === "graduate"
          ? "قبل ما تبدأ شغلك أو تعلّمك… انوِ إن وقتك وجهدك يكونوا نافعين وخالصين لله."
          : "قبل ما تبدأ مذاكرتك… انوِ طلب العلم والبركة في وقتك ومجهودك لله.",
        "النية الصادقة بتحوّل كل خطوة صغيرة لعبادة وأثر باقٍ.",
      ],
    },
    {
      id: "welcome",
      kicker: "٠١ · بدايتك",
      title: greet,
      icon: Sparkles,
      lines: [
        "أجزخانة مش قائمة مهام وخلاص…",
        "دي مساحتك الهادئة اللي بتلمّ تعبك وعبادتك.",
        "كل رقم هنا شاهد على محاولة حقيقية عملتها.",
      ],
    },
    {
      id: "identity",
      kicker: "٠٢ · على مقاسك",
      title: "المكان ده بتاعك إنت",
      icon: UserRound,
      lines: identityLines,
    },
    {
      id: "achievements",
      kicker: "٠٣ · خصوصيتك أولًا",
      title: "إنجازاتك… بإرادتك",
      icon: Award,
      lines: [
        "كل شارة بتتفتح لك بتفضل «خاصة» لوحدك — ومنها شارة «دالّ على الخير» لدعوة صحابك.",
        "وممكن كمان تشارك بطاقة Story أسبوعية بالكاركتر بدون أي بيانات عبادة.",
        "لا ورد ولا صلاة بيطلعوا برّه أبدًا.",
      ],
    },
    {
      id: "rhythm",
      kicker: "٠٤ · استمراريتك",
      title: "خليك متصل بإيقاعك",
      icon: Flame,
      lines: [
        "تابع سلسلتك من السايدبار في أي صفحة.",
        "ومع ربط Telegram، رسالتك الصباحية بتوصلك باسمك.",
        "خطوة صغيرة النهارده… وأجزخانة معاك كل يوم.",
      ],
      ctaHint: "جاهز نبدأ؟",
    },
  ];
}

export function hasSeenProfileTour(userId?: number | null): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(storageKeyForUser(userId)) === "true";
  } catch {
    return false;
  }
}

export function markProfileTourSeen(userId?: number | null) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKeyForUser(userId), "true");
  } catch {
    /* storage may be unavailable */
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ProfileOnboardingTour({
  open,
  onClose,
  userId,
  userName,
  experience,
  onEditIdentity,
}: {
  open: boolean;
  onClose: () => void;
  userId?: number | null;
  userName?: string | null;
  experience: UserExperience;
  onEditIdentity?: () => void;
}) {
  const firstName = userName?.trim().split(/\s+/)[0] || null;
  const steps = useMemo(() => buildSteps(firstName, experience), [firstName, experience]);

  const [stepIndex, setStepIndex] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const step = steps[stepIndex] ?? steps[0];
  const allRevealed =
    lineIndex >= step.lines.length ||
    (lineIndex === step.lines.length - 1 && charCount >= step.lines[lineIndex].length);

  // Reset typing whenever the tour opens or changes step.
  useEffect(() => {
    if (!open) return;
    if (prefersReducedMotion()) {
      setLineIndex(step.lines.length);
      setCharCount(0);
      return;
    }
    setLineIndex(0);
    setCharCount(0);
  }, [open, stepIndex, step.lines.length]);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
  }, [open]);

  // Smooth character-by-character typewriter progression with a natural pause between lines.
  useEffect(() => {
    if (!open || allRevealed) return;
    const currentLine = step.lines[lineIndex];
    if (!currentLine) return;

    if (charCount < currentLine.length) {
      const timer = window.setTimeout(() => {
        setCharCount((prev) => prev + 1);
      }, 28);
      return () => window.clearTimeout(timer);
    }

    const pause = window.setTimeout(() => {
      setLineIndex((prev) => prev + 1);
      setCharCount(0);
    }, 340);
    return () => window.clearTimeout(pause);
  }, [open, allRevealed, lineIndex, charCount, step.lines]);

  // Keyboard navigation (RTL: ArrowLeft advances, ArrowRight goes back).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        markProfileTourSeen(userId);
        onClose();
      } else if (event.key === "ArrowLeft" || event.key === "Enter") {
        if (!allRevealed) {
          setLineIndex(step.lines.length);
          return;
        }
        if (stepIndex < steps.length - 1) setStepIndex((prev) => prev + 1);
        else {
          markProfileTourSeen(userId);
          onClose();
        }
      } else if (event.key === "ArrowRight" && stepIndex > 0) {
        setStepIndex((prev) => prev - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, allRevealed, stepIndex, steps.length, step.lines.length, onClose, userId]);

  if (!open || typeof document === "undefined") return null;

  const Icon = step.icon;
  const isLast = stepIndex === steps.length - 1;
  const progress = ((stepIndex + 1) / steps.length) * 100;

  const finish = () => {
    markProfileTourSeen(userId);
    onClose();
  };

  const revealOrNext = () => {
    if (!allRevealed) {
      setLineIndex(step.lines.length);
      return;
    }
    if (isLast) finish();
    else setStepIndex((prev) => prev + 1);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] grid place-items-center bg-[#1c0c19]/70 p-4 backdrop-blur-md transition-opacity sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-tour-title"
      dir="rtl"
    >
      <div className="tour-card-enter tour-no-scrollbar relative max-h-[92vh] w-full max-w-2xl overflow-y-auto overflow-x-hidden rounded-[2.25rem] border border-[#d4af5a]/30 bg-[linear-gradient(160deg,#371931_0%,#241021_62%,#1b0c18_100%)] p-6 text-[#fff3e5] shadow-[0_32px_100px_rgba(0,0,0,.55)] sm:p-9">
        {/* Soft decorative glow behind the spotlighted text */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.25rem]"
        >
          <div className="absolute -top-24 -left-24 h-64 w-64 rounded-full bg-[#9b7b3d]/20 blur-3xl" />
          <div className="absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-[#705466]/25 blur-3xl" />
        </div>

        {/* Progress bar */}
        <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#d4af5a] transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Header row */}
        <div className="relative mt-5 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#d4af5a]/30 bg-white/5 px-3 py-1 text-[11px] font-bold tracking-wide text-[#d4af5a]">
            <Icon className="h-3.5 w-3.5" />
            {step.kicker}
          </span>
          <button
            type="button"
            onClick={finish}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-[#ead9dd]/80 transition hover:bg-white/10 hover:text-white"
            aria-label="تخطي الجولة"
          >
            <span>تخطي</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Mascot + step headline */}
        <div className="relative mt-5 flex flex-col-reverse items-center gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-right">
          <div className="min-w-0 flex-1">
            <h2
              id="profile-tour-title"
              className="font-display text-3xl leading-snug text-[#fff3e5] sm:text-4xl"
            >
              {step.title}
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#ead9dd]/80 sm:text-sm">
              رفيقك في أجزخانة بيحكي لك خطوة بخطوة…
            </p>
          </div>
          <div className="relative shrink-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full bg-[radial-gradient(circle,rgba(139,194,186,.32)_0%,rgba(212,175,90,.16)_52%,transparent_75%)] blur-xl"
            />
            <picture key={step.id} className="tour-mascot-enter relative block">
              <source srcSet={brandMascot.webp} type="image/webp" />
              <img
                src={brandMascot.png}
                alt="رفيق أجزخانة"
                className="tour-mascot-float h-28 w-28 object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,.45)] sm:h-36 sm:w-36"
                width={144}
                height={144}
              />
            </picture>
          </div>
        </div>

        {/* Line-by-line typewriter canvas (click to finish revealing the lines) */}
        <div
          onClick={() => { if (!allRevealed) setLineIndex(step.lines.length); }}
          className="relative mt-6 min-h-[156px] cursor-pointer select-none space-y-4 rounded-2xl border border-white/10 bg-white/[.04] p-5 sm:p-6"
          title={allRevealed ? undefined : "اضغط لعرض باقي السطور"}
        >
          {step.lines.map((line, index) => {
            if (index > lineIndex) return null;
            const isActive = index === lineIndex && !allRevealed;
            const text = index < lineIndex ? line : line.slice(0, charCount);
            return (
              <p
                key={`${step.id}-${index}`}
                className="tour-line-enter flex items-baseline gap-2.5 text-base leading-8 text-[#f7ece0] sm:text-lg"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4af5a]" aria-hidden="true" />
                <span>
                  {text}
                  {isActive ? (
                    <span className="tour-caret mr-1 inline-block h-[1.05em] w-[2px] translate-y-[2px] bg-[#d4af5a]" aria-hidden="true" />
                  ) : null}
                </span>
              </p>
            );
          })}
          {allRevealed && step.ctaHint ? (
            <p className="tour-line-enter pt-1 text-sm font-bold text-[#d4af5a]">
              {step.ctaHint}
            </p>
          ) : null}
        </div>

        {/* Stepper & actions */}
        <div className="relative mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1.5" aria-label={`الخطوة ${stepIndex + 1} من ${steps.length}`}>
            {steps.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStepIndex(index)}
                aria-label={`اذهب إلى ${item.title}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === stepIndex ? "w-7 bg-[#d4af5a]" : "w-2 bg-white/25 hover:bg-white/45"
                }`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLast && onEditIdentity ? (
              <button
                type="button"
                onClick={() => {
                  finish();
                  onEditIdentity();
                }}
                className="rounded-full border border-[#d4af5a]/40 px-4 py-2.5 text-xs font-bold text-[#d4af5a] transition hover:bg-white/10"
              >
                عدّل هويتي
              </button>
            ) : null}
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => prev - 1)}
                className="rounded-full border border-white/15 px-4 py-2.5 text-xs font-bold text-[#ead9dd] transition hover:bg-white/10"
              >
                السابق
              </button>
            ) : null}
            <button
              type="button"
              onClick={revealOrNext}
              className="rounded-full bg-[#d4af5a] px-6 py-2.5 text-sm font-bold text-[#241021] shadow-[0_10px_28px_rgba(212,175,90,.28)] transition hover:-translate-y-0.5 hover:bg-[#e5c77c]"
            >
              {!allRevealed ? "أكمل القراءة" : isLast ? "ابدأ رحلتي" : "التالي"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
