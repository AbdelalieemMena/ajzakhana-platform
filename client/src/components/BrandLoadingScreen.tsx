// The boot splash.
//
// Built on the fragment-assembly animation that was already here — four
// clip-path slices of the wordmark that converge into the logo — rather than
// replacing it with a plain fade. That animation is the distinctive part of
// this screen; what it was missing was everything around it: a name, a line
// saying what the app is for, and a sense of arriving rather than waiting.
//
// Timing lives in shared/brandMotion.ts and is driven by App.tsx, so the phase
// here and the unmount there cannot drift apart.
import React from "react";

import { brandLogos } from "@/lib/brandAssets";

const wordmarkOnDarkSurface = brandLogos.wordmarkDark;
const wordmarkOnLightSurface = brandLogos.wordmarkLight;
// The square app mark, 192x192. Paired light/dark like the wordmark: the
// "light" file is the one drawn FOR a light ground, so it would disappear
// against the plum splash at night.
const markOnLightSurface = brandLogos.faviconLight;
const markOnDarkSurface = brandLogos.faviconDark;

export type SplashPhase = "enter" | "hold" | "exit";

interface BrandLoadingScreenProps {
  /** Drives the staggered reveal and the fade out. */
  phase?: SplashPhase;
  /** @deprecated kept so an older caller still fades out correctly. */
  isExiting?: boolean;
}

export default function BrandLoadingScreen({ phase, isExiting = false }: BrandLoadingScreenProps) {
  const current: SplashPhase = phase ?? (isExiting ? "exit" : "enter");

  return (
    <div
      className={`brand-loading-screen fixed inset-0 z-[100] flex min-h-[100dvh] w-full items-center justify-center text-[#371931] transition-opacity duration-700 ease-in-out dark:text-[#fff3e5] ${
        current === "exit" ? "pointer-events-none opacity-0" : "opacity-100"
      } ${isExiting ? "is-exiting" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="جاري تجهيز أجزخانة"
    >
      <div className="flex w-full max-w-sm flex-col items-center justify-center gap-5 px-6 text-center">
        {/* The app mark, above the wordmark. Both files ship, and the pair is
            swapped by theme rather than by filter, so neither is tinted. */}
        <div className="splash-rise" data-phase={current} data-delay="0">
          <img
            src={markOnLightSurface}
            alt=""
            width={192}
            height={192}
            className="site-logo logo-light splash-mark h-16 w-16 object-contain drop-shadow-sm"
            aria-hidden="true"
            // Decoded eagerly: this is the first thing on screen, and a mark
            // that decoded late would pop in after the reveal had finished.
            decoding="sync"
            fetchPriority="high"
          />
          <img
            src={markOnDarkSurface}
            alt=""
            width={192}
            height={192}
            className="site-logo logo-dark splash-mark hidden h-16 w-16 object-contain drop-shadow-sm"
            aria-hidden="true"
            decoding="sync"
          />
        </div>

        <div className="splash-rise" data-phase={current} data-delay="1">
          <div className="logo-assembly" aria-hidden="true">
            <img
              src={wordmarkOnLightSurface}
              alt="أجزخانة"
              className="site-logo logo-light logo-assembly-core block h-auto max-h-24 w-full object-contain"
            />
            <img
              src={wordmarkOnDarkSurface}
              alt=""
              className="site-logo logo-dark logo-assembly-core hidden h-auto max-h-24 w-full object-contain"
            />
            <span className="logo-fragment logo-fragment-top" />
            <span className="logo-fragment logo-fragment-left" />
            <span className="logo-fragment logo-fragment-right" />
            <span className="logo-fragment logo-fragment-base" />
          </div>
        </div>
        <span className="sr-only">شعار أجزخانة</span>

        {/* The wordmark is an image, so the name is also set in text — for a
            screen reader, and for the seconds before the PNG has decoded. */}
        <h1
          className="splash-rise font-display text-3xl tracking-wide text-[#371931] dark:text-[#fff3e5]"
          data-phase={current}
          data-delay="2"
        >
          أجزخانة
        </h1>

        <p
          className="splash-rise text-sm leading-6 text-[#5b334f] dark:text-[#ead9dd]"
          data-phase={current}
          data-delay="3"
        >
          منظّم يوم طالب الجامعة
        </p>

        <span
          className="splash-rule h-0.5 rounded-full bg-ajzakhana-teal dark:bg-ajzakhana-teal-dark"
          data-phase={current}
          aria-hidden="true"
        />

        <p
          className="splash-rise text-xs text-[#705466] dark:text-[#ead9dd]"
          data-phase={current}
          data-delay="3"
        >
          نرتّب لك مساحتك بهدوء…
        </p>
        <span className="loading-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}
