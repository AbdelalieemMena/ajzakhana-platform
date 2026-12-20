import React, { useCallback, useEffect, useRef, useState } from "react";
import { Download, Monitor, Share2, Smartphone, X } from "lucide-react";
import { INSTALL_DISMISS_KEY, shouldOfferInstall } from "@/lib/installPrompt";
import { brandLogos } from "@/lib/brandAssets";
const appIconUrl = brandLogos.faviconLight;

export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

export function isAppStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

function isMobile() {
  return window.matchMedia("(max-width: 767px)").matches;
}

function rememberDismissal() {
  try {
    window.localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now()));
  } catch {
    // Continue without persistence when storage is blocked by the browser.
  }
}

function isIOS() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

// Keep the latest browser install prompt accessible to Settings too so a user
// who dismissed the banner can still install on mobile or desktop later.
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(event: BeforeInstallPromptEvent | null) => void>();

function setSharedPrompt(event: BeforeInstallPromptEvent | null) {
  sharedDeferredPrompt = event;
  promptListeners.forEach((listener) => listener(event));
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setSharedPrompt(event as BeforeInstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => {
    setSharedPrompt(null);
  });
}

export function usePwaInstall() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(() => sharedDeferredPrompt);
  const [standalone, setStandalone] = useState<boolean>(() => isAppStandalone());

  useEffect(() => {
    const listener = (next: BeforeInstallPromptEvent | null) => setPromptEvent(next);
    promptListeners.add(listener);
    const onInstalled = () => {
      setStandalone(true);
      setPromptEvent(null);
    };
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      promptListeners.delete(listener);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (!promptEvent) return "unavailable" as const;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setSharedPrompt(null);
    if (choice.outcome === "accepted") {
      rememberDismissal();
      setStandalone(true);
    }
    return choice.outcome;
  }, [promptEvent]);

  return {
    canPrompt: Boolean(promptEvent),
    standalone,
    ios: typeof navigator !== "undefined" && isIOS(),
    triggerInstall,
  };
}

export function PwaInstallCard() {
  const { canPrompt, standalone, ios, triggerInstall } = usePwaInstall();
  const [showHelp, setShowHelp] = useState(false);

  return (
    <section
      className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"
      dir="rtl"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#9b7b3d]/15 text-[#9b7b3d]">
            <Download className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#9b7b3d]">تطبيق أجزخانة (PWA)</p>
            <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">ثبّته على موبايلك وكمبيوترك</h2>
            <p className="mt-1 text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">
              افتح أجزخانة كتطبيق مستقل بدون شريط المتصفح وبوصول أسرع من الشاشة الرئيسية أو سطح المكتب.
            </p>
          </div>
        </div>
        {standalone ? (
          <span className="rounded-full bg-[#2F6B4F]/12 px-4 py-2 text-xs font-bold text-[#245640] dark:bg-[#2F6B4F]/25 dark:text-[#8fd3b4]">
            مثبّت الآن على جهازك
          </span>
        ) : (
          <button
            type="button"
            onClick={async () => {
              if (canPrompt) {
                await triggerInstall();
              } else {
                setShowHelp((prev) => !prev);
              }
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#371931] px-5 py-2.5 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#5b334f] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
          >
            <Download className="h-4 w-4" />
            {canPrompt ? "تثبيت التطبيق" : "طريقة التثبيت"}
          </button>
        )}
      </div>

      {showHelp && !standalone ? (
        <div className="mt-4 grid gap-3 rounded-2xl border border-[#9b7b3d]/25 bg-[#ead9dd]/70 p-4 text-xs leading-6 text-[#371931] sm:grid-cols-2 dark:bg-white/5 dark:text-[#ead9dd]">
          <p className="flex items-start gap-2">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#9b7b3d]" />
            <span>
              <strong>على الموبايل:</strong>{" "}
              {ios
                ? "في Safari اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»."
                : "من قائمة Chrome اضغط «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»."}
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-[#9b7b3d]" />
            <span>
              <strong>على الكمبيوتر:</strong> في Chrome أو Edge اضغط أيقونة التثبيت داخل شريط العنوان أو من قائمة المتصفح «Install Ajzakhana».
            </span>
          </p>
        </div>
      ) : null}
    </section>
  );
}

export default function InstallPrompt() {
  const { canPrompt, standalone, ios, triggerInstall } = usePwaInstall();
  const suppressedRef = useRef(false);
  const observerRef = useRef<MutationObserver | null>(null);
  const [visible, setVisible] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [mobileView, setMobileView] = useState(false);

  const dismiss = useCallback(() => {
    rememberDismissal();
    suppressedRef.current = true;
    observerRef.current?.disconnect();
    setVisible(false);
    setShowInstructions(false);
  }, []);

  useEffect(() => {
    const mobile = isMobile();
    setMobileView(mobile);

    let dismissedAt: string | null = null;
    try {
      dismissedAt = window.localStorage.getItem(INSTALL_DISMISS_KEY);
    } catch {
      // Continue without persistence when storage is blocked by the browser.
    }

    if (
      !shouldOfferInstall({
        mobile,
        standalone,
        dismissedAt,
        desktopPromptReady: canPrompt,
      })
    ) {
      setVisible(false);
      return;
    }

    const revealIfClear = () => {
      if (suppressedRef.current) {
        observer.disconnect();
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      setVisible(true);
      observer.disconnect();
    };

    const timer = window.setTimeout(() => {
      if ((mobile && ios) || canPrompt) revealIfClear();
    }, mobile && ios ? 1200 : 300);

    const observer = new MutationObserver(() => {
      if (canPrompt || (mobile && ios)) revealIfClear();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    observerRef.current = observer;

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [canPrompt, ios, standalone]);

  const install = async () => {
    if (!canPrompt) {
      setShowInstructions((current) => !current);
      return;
    }
    const outcome = await triggerInstall();
    if (outcome === "accepted") {
      suppressedRef.current = true;
      setVisible(false);
    }
  };

  if (!visible || standalone) return null;

  return (
    <aside
      className="install-prompt fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[70] mx-auto max-w-md overflow-hidden rounded-[1.75rem] border border-[#9b7b3d]/35 bg-[linear-gradient(135deg,#fff8ef_0%,#ead9dd_85%)] p-5 text-[#371931] shadow-[0_24px_70px_rgba(55,25,49,.28)] backdrop-blur-xl dark:border-[#9b7b3d]/40 dark:bg-[linear-gradient(135deg,#371931_0%,#2a1525_100%)] dark:text-[#fff3e5] sm:inset-x-auto sm:right-5 sm:left-auto sm:bottom-5"
      role="status"
      aria-live="polite"
      dir="rtl"
    >
      <button
        type="button"
        onClick={dismiss}
        className="absolute left-3 top-3 rounded-full p-1.5 text-[#705466] transition hover:bg-[#ead9dd] hover:text-[#371931] dark:text-[#ead9dd] dark:hover:bg-white/10"
        aria-label="إخفاء رسالة التثبيت"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#9b7b3d]/30 bg-[#9b7b3d]/18 px-3 py-1 text-[11px] font-bold tracking-wide text-[#5b334f] dark:border-[#9b7b3d]/35 dark:bg-[#9b7b3d]/15 dark:text-[#ead9dd]">
          {mobileView ? <Smartphone className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
          {mobileView ? "ثبّت أجزخانة على موبايلك" : "ثبّت أجزخانة على جهازك"}
        </span>
      </div>
      <div className="flex items-start gap-3 pl-7">
        <div className="install-icon grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#9b7b3d]/55 bg-[#fff3e5]/80 p-1.5 shadow-[0_8px_24px_rgba(55,25,49,.14)] dark:bg-[#fff3e5]/12">
          <img src={appIconUrl} alt="" className="h-full w-full rounded-xl object-contain" />
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-xl">خلّي ركنك أقرب إليك.</h2>
          <p className="mt-1 text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">
            {mobileView
              ? "افتحه من الشاشة الرئيسية بسرعة، ويعمل حتى مع ضعف الإنترنت."
              : "افتح أجزخانة كتطبيق مستقل على سطح المكتب بوصول فوري."}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={install}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#371931] px-4 py-2.5 text-sm font-bold text-[#fff3e5] shadow-[0_8px_20px_rgba(55,25,49,.2)] transition hover:-translate-y-0.5 hover:bg-[#5b334f] active:scale-[.97] dark:bg-[#9b7b3d] dark:text-[#2a1525] dark:hover:bg-[#ead9dd]"
        >
          <Download className="h-4 w-4" />
          {canPrompt ? "ثبّت التطبيق" : "كيف أثبّته؟"}
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="rounded-full px-3 py-2.5 text-sm font-bold text-[#705466] transition hover:bg-[#ead9dd] dark:text-[#ead9dd] dark:hover:bg-white/10"
        >
          لاحقًا
        </button>
      </div>
      {showInstructions && (
        <div className="mt-3 rounded-2xl border border-[#9b7b3d]/25 bg-[#ead9dd]/90 p-3 text-sm leading-6 text-[#705466] dark:border-[#9b7b3d]/25 dark:bg-[#371931]/80 dark:text-[#fff3e5]">
          {ios ? (
            <p>
              <Share2 className="ml-1 inline h-4 w-4 text-[#9b7b3d]" /> في Safari اضغط زر المشاركة، ثم اختر{" "}
              <strong>إضافة إلى الشاشة الرئيسية</strong>.
            </p>
          ) : (
            <p>
              <Download className="ml-1 inline h-4 w-4 text-[#9b7b3d]" /> افتح قائمة المتصفح واختر{" "}
              <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
