import React from "react";

const wordmarkOnDarkSurface = "/manus-storage/ajzakhana-wordmark-teal-clean_57c57168.png";
const wordmarkOnLightSurface = "/manus-storage/ajzakhana-wordmark-plum-clean_95f63595.png";

interface BrandLoadingScreenProps {
  isExiting?: boolean;
}

export default function BrandLoadingScreen({ isExiting = false }: BrandLoadingScreenProps) {
  return (
    <div className={`brand-loading-screen fixed inset-0 z-[100] grid place-items-center bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5] ${isExiting ? "is-exiting" : ""}` } role="status" aria-live="polite" aria-label="جاري تجهيز أجزخانة">
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="loading-wordmark-frame flex min-h-28 w-[min(76vw,18rem)] items-center justify-center rounded-[2rem] border border-[#9b7b3d]/25 bg-white/35 px-8 py-6 shadow-[0_20px_60px_rgba(55,25,49,.14)] dark:border-[#ead9dd]/30 dark:bg-white/[.06]">
          <div className="logo-assembly" aria-hidden="true">
            <img src={wordmarkOnLightSurface} alt="أجزخانة" className="site-logo logo-light logo-assembly-core block h-auto max-h-24 w-full object-contain" />
            <img src={wordmarkOnDarkSurface} alt="" className="site-logo logo-dark logo-assembly-core hidden h-auto max-h-24 w-full object-contain" />
            <span className="logo-fragment logo-fragment-top" />
            <span className="logo-fragment logo-fragment-left" />
            <span className="logo-fragment logo-fragment-right" />
            <span className="logo-fragment logo-fragment-base" />
          </div>
          <span className="sr-only">شعار أجزخانة</span>
        </div>
        <div>
          <p className="sr-only">أجزخانة</p>
          <p className="mt-2 text-sm text-[#705466] dark:text-[#fff3e5]">نرتّب لك مساحتك بهدوء…</p>
        </div>
        <span className="loading-dots" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  );
}
