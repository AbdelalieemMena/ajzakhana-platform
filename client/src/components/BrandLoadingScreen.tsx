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
      className={`brand-loading-screen fixed inset-0 z-[100] flex min-h-[100dvh] w-full items-center justify-center overflow-hidden transition-opacity duration-500 ease-in-out ${
        current === "exit" ? "pointer-events-none opacity-0" : "opacity-100"
      } ${isExiting ? "is-exiting" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="جاري تجهيز أجزخانة"
    >
      {/* The photo, and the scrim that makes text legible over it. Separate
          layers because the scrim has to stay opaque while the photo is
          dimmed — filtering the two together would wash out the overlay and
          the contrast would depend on which part of the image sat behind a
          given word. */}
      <div className="splash-photo" aria-hidden="true" />
      <div className="splash-scrim" aria-hidden="true" />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
        {/* The app mark, above the wordmark. Both files ship, and the pair is
            swapped by theme rather than by filter, so neither is tinted. */}
        <div className="splash-rise" data-phase={current} data-delay="0">
          <img
            src={markOnLightSurface}
            alt=""
            width={192}
            height={192}
            className="site-logo logo-light splash-mark h-28 w-28 object-contain"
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
            className="site-logo logo-dark splash-mark hidden h-28 w-28 object-contain"
            aria-hidden="true"
            decoding="sync"
          />
        </div>

        <span className="sr-only">شعار أجزخانة</span>

        {/* The wordmark is an image, so the name is also set in text — for a
            screen reader, and for the seconds before the PNG has decoded. */}
        <h1
          className="splash-rise font-display text-4xl tracking-wide text-[#fff3e5]"
          data-phase={current}
          data-delay="2"
        >
          أجزخانة
        </h1>

        <p
          className="splash-rise text-base leading-7 text-[#ead9dd]"
          data-phase={current}
          data-delay="3"
        >
          منظّم يوم طالب الجامعة
        </p>

        <span
          className="splash-rule h-0.5 rounded-full bg-ajzakhana-teal-dark"
          data-phase={current}
          aria-hidden="true"
        />

        <p
          className="splash-rise text-xs text-[#ead9dd]/80"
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
