import React from "react";

import { brandLogos } from "@/lib/brandAssets";

const wordmarkOnDarkSurface = brandLogos.wordmarkDark;
const wordmarkOnLightSurface = brandLogos.wordmarkLight;

interface BrandLoadingScreenProps {
  isExiting?: boolean;
}

export default function BrandLoadingScreen({ isExiting = false }: BrandLoadingScreenProps) {
  return (
    <div
      className={`brand-loading-screen fixed inset-0 z-[100] flex min-h-[100dvh] w-full items-center justify-center bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5] ${isExiting ? "is-exiting" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="جاري تجهيز أجزخانة"
    >
      <div className="flex w-full max-w-sm flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="logo-assembly" aria-hidden="true">
          <img src={wordmarkOnLightSurface} alt="أجزخانة" className="site-logo logo-light logo-assembly-core block h-auto max-h-24 w-full object-contain" />
          <img src={wordmarkOnDarkSurface} alt="" className="site-logo logo-dark logo-assembly-core hidden h-auto max-h-24 w-full object-contain" />
          <span className="logo-fragment logo-fragment-top" />
          <span className="logo-fragment logo-fragment-left" />
          <span className="logo-fragment logo-fragment-right" />
          <span className="logo-fragment logo-fragment-base" />
        </div>
        <span className="sr-only">شعار أجزخانة</span>
        <p className="text-sm text-[#705466] dark:text-[#ead9dd]">نرتّب لك مساحتك بهدوء…</p>
        <span className="loading-dots" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  );
}
