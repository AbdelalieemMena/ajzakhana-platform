// Joyful one-time welcome modal with the Ajzakhana mascot and an authentic
// prophetic prayer greeting every new user (and replayable anytime).
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, RefreshCw, Sparkles, X } from "lucide-react";
import { brandMascot } from "@/lib/brandAssets";
import { playTourFinishSound } from "@/lib/tourSound";
import { pickWelcomeDua, WELCOME_DUA_SEEN_KEY, WELCOME_DUAS } from "@shared/welcomeDua";

function keyForUser(userId?: number | null): string {
  return userId ? `${WELCOME_DUA_SEEN_KEY}:${userId}` : WELCOME_DUA_SEEN_KEY;
}

export function hasSeenWelcomeDua(userId?: number | null): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(keyForUser(userId)) === "true";
  } catch {
    return false;
  }
}

export function markWelcomeDuaSeen(userId?: number | null) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(keyForUser(userId), "true");
  } catch {
    /* storage may be unavailable */
  }
}

export function WelcomeDuaModal({
  open,
  onClose,
  onStartTour,
  userId,
  userName,
  soundEnabled = true,
  soundVolume = 70,
}: {
  open: boolean;
  onClose: () => void;
  onStartTour?: () => void;
  userId?: number | null;
  userName?: string | null;
  soundEnabled?: boolean;
  soundVolume?: number;
}) {
  const [offset, setOffset] = useState(0);
  const firstName = userName?.trim().split(/\s+/)[0] || null;
  const dua = pickWelcomeDua(userId, offset);

  useEffect(() => {
    if (!open) return;
    if (soundEnabled && soundVolume > 0) {
      playTourFinishSound(soundVolume);
    }
  }, [open, soundEnabled, soundVolume]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        markWelcomeDuaSeen(userId);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, userId, onClose]);

  if (!open || typeof document === "undefined") return null;

  const dismiss = (launchTour = false) => {
    markWelcomeDuaSeen(userId);
    onClose();
    if (launchTour && onStartTour) {
      window.setTimeout(onStartTour, 260);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[138] grid place-items-center bg-[#1c0c19]/72 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-dua-title"
      dir="rtl"
    >
      <div className="tour-card-enter tour-no-scrollbar relative max-h-[92vh] w-full max-w-lg overflow-x-hidden overflow-y-auto rounded-[2.25rem] border border-[#d4af5a]/35 bg-[linear-gradient(160deg,#371931_0%,#241021_62%,#1b0c18_100%)] p-6 text-center text-[#fff3e5] shadow-[0_32px_100px_rgba(0,0,0,.6)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.25rem]"
        >
          <div className="absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-[#8bc2ba]/22 blur-3xl" />
          <div className="absolute -bottom-24 -right-16 h-52 w-52 rounded-full bg-[#d4af5a]/18 blur-3xl" />
        </div>

        <button
          type="button"
          onClick={() => dismiss(false)}
          aria-label="إغلاق الترحيب"
          className="relative mr-auto grid h-8 w-8 place-items-center rounded-full text-[#ead9dd]/80 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Mascot spotlight */}
        <div className="relative mx-auto -mt-2 mb-3 inline-block">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-full bg-[radial-gradient(circle,rgba(139,194,186,.35)_0%,rgba(212,175,90,.2)_55%,transparent_75%)] blur-xl"
          />
          <picture className="tour-mascot-enter relative block">
            <source srcSet={brandMascot.webp} type="image/webp" />
            <img
              src={brandMascot.png}
              alt="رفيق أجزخانة"
              className="tour-mascot-float mx-auto h-32 w-32 object-contain drop-shadow-[0_18px_34px_rgba(0,0,0,.5)] sm:h-40 sm:w-40"
              width={160}
              height={160}
            />
          </picture>
        </div>

        <p className="relative inline-flex items-center gap-1.5 rounded-full border border-[#d4af5a]/35 bg-white/5 px-3.5 py-1 text-[11px] font-bold text-[#d4af5a]">
          <Sparkles className="h-3.5 w-3.5" />
          أهلًا وسهلًا بيك في عائلة أجزخانة
        </p>

        <h2
          id="welcome-dua-title"
          className="relative mt-4 font-display text-3xl leading-snug text-[#fff3e5] sm:text-4xl"
        >
          {firstName ? `نوّرت أجزخانة يا ${firstName}` : "نوّرت أجزخانة"}
        </h2>

        <p className="relative mt-2 text-sm leading-7 text-[#ead9dd]">
          فرحانين جدًا بانضمامك لينا… ودي أول هدية ليك من القلب: دعاء من أدعية النبي ﷺ يفرح قلبك ويبارك في رحلتك.
        </p>

        {/* Prophetic Dua box */}
        <div
          key={dua.id}
          className="tour-line-enter relative mt-5 rounded-3xl border border-[#d4af5a]/35 bg-white/[.06] px-5 py-5"
        >
          <p className="font-display text-xl leading-[2] text-[#f5dc99] sm:text-2xl">
            {dua.text}
          </p>
          <p className="mt-3 text-xs leading-6 text-[#ead9dd]">{dua.note}</p>
          <p className="mt-2 text-[11px] font-bold text-[#8bc2ba]">{dua.source}</p>
        </div>

        {/* Actions */}
        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => dismiss(Boolean(onStartTour))}
            className="inline-flex items-center gap-2 rounded-full bg-[#d4af5a] px-6 py-3 text-sm font-bold text-[#241021] shadow-[0_12px_30px_rgba(212,175,90,.32)] transition hover:-translate-y-0.5 hover:bg-[#e5c77c]"
          >
            <Heart className="h-4 w-4 fill-current" />
            آمين · ابدأ رحلتي
          </button>
          <button
            type="button"
            onClick={() => setOffset((n) => (n + 1) % WELCOME_DUAS.length)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-3 text-xs font-bold text-[#ead9dd] transition hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            دعاء آخر
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
