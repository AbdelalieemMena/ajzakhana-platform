import { Skeleton } from './ui/skeleton';

const wordmarkOnLightSurface = "/manus-storage/ajzakhana-wordmark-plum-clean_95f63595.png";
const wordmarkOnDarkSurface = "/manus-storage/ajzakhana-wordmark-teal-clean_57c57168.png";

export function DashboardLayoutSkeleton() {
  return (
    <div className="dashboard-loading-shell flex min-h-screen bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]" role="status" aria-live="polite" aria-label="جاري تجهيز مساحتك">
      <div className="hidden w-[280px] border-r border-[#371931]/10 bg-[#ead9dd] p-4 dark:border-white/10 dark:bg-[#371931] md:block">
        <div className="flex items-center gap-3 px-2">
          <div className="loading-mini-mark relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-[#371931] dark:bg-[#5b334f]">
            <img src={wordmarkOnLightSurface} alt="" className="loading-mini-mark-image logo-light h-6 w-6 object-contain" />
            <img src={wordmarkOnDarkSurface} alt="" className="loading-mini-mark-image logo-dark hidden h-6 w-6 object-contain" />
          </div>
          <span className="sr-only">أجزخانة</span>
          <Skeleton className="h-4 w-24 bg-[#ead9dd] dark:bg-white/10" />
        </div>
        <div className="mt-8 space-y-2 px-2">
          <Skeleton className="h-10 w-full rounded-lg bg-[#ead9dd] dark:bg-white/10" />
          <Skeleton className="h-10 w-full rounded-lg bg-[#ead9dd] dark:bg-white/10" />
          <Skeleton className="h-10 w-full rounded-lg bg-[#ead9dd] dark:bg-white/10" />
        </div>
      </div>

      <div className="flex-1 p-4 sm:p-6">
        <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-5xl flex-col items-center justify-center gap-8 text-center">
          <div className="loading-mini-wordmark-frame rounded-[2rem] border border-[#9b7b3d]/25 bg-white/45 px-8 py-6 shadow-[0_18px_50px_rgba(55,25,49,.1)] dark:border-[#ead9dd]/25 dark:bg-white/[.06]">
            <div className="logo-assembly dashboard-loading-logo" aria-hidden="true">
              <img src={wordmarkOnLightSurface} alt="" className="site-logo logo-light logo-assembly-core block h-auto max-h-20 w-full object-contain" />
              <img src={wordmarkOnDarkSurface} alt="" className="site-logo logo-dark logo-assembly-core hidden h-auto max-h-20 w-full object-contain" />
              <span className="logo-fragment logo-fragment-top" />
              <span className="logo-fragment logo-fragment-left" />
              <span className="logo-fragment logo-fragment-right" />
              <span className="logo-fragment logo-fragment-base" />
            </div>
            <span className="sr-only">شعار أجزخانة</span>
          </div>
          <div>
            <p className="font-display text-2xl text-[#371931] dark:text-[#fff3e5]">جاري تجهيز مساحتك…</p>
            <p className="mt-2 text-sm text-[#705466] dark:text-[#fff3e5]">نرتّب لك يومك بهدوء</p>
          </div>
          <span className="loading-dots text-[#9b7b3d]" aria-hidden="true"><i /><i /><i /></span>
        </div>
      </div>
    </div>
  );
}
