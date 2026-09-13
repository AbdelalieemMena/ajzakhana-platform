import React from "react";
import { brandLogos } from "@/lib/brandAssets";

const wordmarkOnLightSurface = brandLogos.wordmarkLight;
const wordmarkOnDarkSurface = brandLogos.wordmarkDark;

export function DashboardLayoutSkeleton() {
  return (
    <div
      className="dashboard-loading-shell flex min-h-[100dvh] w-full items-center justify-center bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]"
      role="status"
      aria-live="polite"
      aria-label="جاري تجهيز مساحتك"
    >
      <div className="flex w-full max-w-sm flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="logo-assembly dashboard-loading-logo" aria-hidden="true">
          <img src={wordmarkOnLightSurface} alt="" className="site-logo logo-light logo-assembly-core block h-auto max-h-20 w-full object-contain" />
          <img src={wordmarkOnDarkSurface} alt="" className="site-logo logo-dark logo-assembly-core hidden h-auto max-h-20 w-full object-contain" />
          <span className="logo-fragment logo-fragment-top" />
          <span className="logo-fragment logo-fragment-left" />
          <span className="logo-fragment logo-fragment-right" />
          <span className="logo-fragment logo-fragment-base" />
        </div>
        <span className="sr-only">أجزخانة</span>
        <div>
          <p className="font-display text-2xl text-[#371931] dark:text-[#fff3e5]">جاري تجهيز مساحتك…</p>
          <p className="mt-2 text-sm text-[#705466] dark:text-[#ead9dd]">نرتّب لك يومك بهدوء</p>
        </div>
        <span className="loading-dots text-[#9b7b3d]" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  );
}
