import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { INSTALL_DISMISS_KEY, shouldOfferInstall } from "@/lib/installPrompt";
import { brandLogos } from "@/lib/brandAssets";
const appIconUrl = brandLogos.faviconLight;

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
}

function isMobile() {
  return window.matchMedia("(max-width: 767px)").matches;
}

// Storage can throw (SecurityError) when the browser blocks it; the prompt then
// simply does not remember the dismissal.
function rememberDismissal() {
  try {
    window.localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now()));
  } catch {
    // Continue without persistence when storage is blocked by the browser.
  }
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const suppressedRef = useRef(false);
  const observerRef = useRef<MutationObserver | null>(null);
  const [visible, setVisible] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [iosDevice, setIosDevice] = useState(false);

  const dismiss = useCallback(() => {
    rememberDismissal();
    deferredPromptRef.current = null;
    suppressedRef.current = true;
    observerRef.current?.disconnect();
    setVisible(false);
    setShowInstructions(false);
  }, []);

  useEffect(() => {
    let dismissedAt: string | null = null;
    try {
      dismissedAt = window.localStorage.getItem(INSTALL_DISMISS_KEY);
    } catch {
      // Continue without persistence when storage is blocked by the browser.
    }
    if (!shouldOfferInstall({ mobile: isMobile(), standalone: isStandalone(), dismissedAt })) return;

    const ios = isIOS();
    setIosDevice(ios);
    const revealIfClear = () => {
      if (suppressedRef.current) {
        observer.disconnect();
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      setVisible(true);
      // The observer only waits for dialogs to close; once shown it has done its job.
      observer.disconnect();
    };
    const timer = window.setTimeout(() => {
      if (ios) revealIfClear();
    }, 1200);

    const handleBeforeInstallPrompt = (event: BeforeInstallPromptEvent) => {
      event.preventDefault();
      deferredPromptRef.current = event;
      setDeferredPrompt(event);
      revealIfClear();
    };
    const handleInstalled = () => {
      setVisible(false);
      suppressedRef.current = true;
      deferredPromptRef.current = null;
      setDeferredPrompt(null);
      observer.disconnect();
      rememberDismissal();
    };

    const observer = new MutationObserver(() => {
      if (deferredPromptRef.current || ios) revealIfClear();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    observerRef.current = observer;
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) {
      setShowInstructions((current) => !current);
      return;
    }
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    deferredPromptRef.current = null;
    setDeferredPrompt(null);
    if (choice.outcome === "accepted") {
      rememberDismissal();
      suppressedRef.current = true;
      setVisible(false);
    }
  };

  if (!visible) return null;

  return (
    <aside className="install-prompt fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-md overflow-hidden rounded-[1.75rem] border border-[#9b7b3d]/35 bg-[linear-gradient(135deg,#ead9dd_0%,#ead9dd_58%,#9b7b3d_180%)] p-5 text-[#371931] shadow-[0_24px_70px_rgba(55,25,49,.28)] backdrop-blur-xl dark:border-[#9b7b3d]/40 dark:bg-[linear-gradient(135deg,#371931_0%,#5b334f_58%,#5b334f_160%)] dark:text-[#fff3e5] sm:inset-x-auto sm:right-5 sm:left-auto" role="status" aria-live="polite" dir="rtl">
      <button type="button" onClick={dismiss} className="absolute left-3 top-3 rounded-full p-1.5 text-[#705466] transition hover:bg-[#ead9dd] hover:text-[#371931]" aria-label="إخفاء رسالة التثبيت">
        <X className="h-4 w-4" />
      </button>
      <div className="mb-4 flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 rounded-full border border-[#9b7b3d]/30 bg-[#9b7b3d]/18 px-3 py-1 text-[11px] font-bold tracking-wide text-[#5b334f] dark:border-[#9b7b3d]/35 dark:bg-[#9b7b3d]/12 dark:text-[#ead9dd]"><Download className="h-3.5 w-3.5" /> تجربة أجزخانة على شاشتك</span><span className="h-2 w-2 rounded-full bg-[#9b7b3d] shadow-[0_0_0_5px_rgba(128,144,111,.14)]" aria-hidden="true" /></div>
      <div className="flex items-start gap-3 pl-7">
        <div className="install-icon grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#9b7b3d]/55 bg-[#fff3e5]/70 p-1.5 shadow-[0_8px_24px_rgba(55,25,49,.14)] dark:bg-[#fff3e5]/12"><img src={appIconUrl} alt="" className="h-full w-full rounded-xl object-contain" /></div>
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[.12em] text-[#9b7b3d] dark:text-[#9b7b3d]">ركنك اليومي أقرب</p>
          <h2 className="mt-1 font-display text-xl">خلّي ركنك أقرب إليك.</h2>
          <p className="mt-1 text-sm leading-6 text-[#705466] dark:text-[#fff3e5]">ثبّت التطبيق للوصول السريع إلى يومك، حتى عندما تريد بداية هادئة.</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={install} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#371931] px-4 py-2.5 text-sm font-bold text-[#fff3e5] shadow-[0_8px_20px_rgba(55,25,49,.2)] transition hover:-translate-y-0.5 hover:bg-[#5b334f] active:scale-[.97] dark:bg-[#9b7b3d] dark:text-[#371931] dark:hover:bg-[#ead9dd]">
          <Download className="h-4 w-4" />
          {deferredPrompt ? "ثبّت التطبيق" : "كيف أثبّته؟"}
        </button>
        <button type="button" onClick={dismiss} className="rounded-full px-3 py-2.5 text-sm font-bold text-[#705466] transition hover:bg-[#ead9dd] dark:text-[#fff3e5] dark:hover:bg-white/10">لاحقًا</button>
      </div>
      {showInstructions && (
        <div className="mt-3 rounded-2xl border border-[#9b7b3d]/25 bg-[#ead9dd]/90 p-3 text-sm leading-6 text-[#705466] dark:border-[#9b7b3d]/25 dark:bg-[#371931]/80 dark:text-[#fff3e5]">
          {iosDevice ? (
            <p><Share2 className="ml-1 inline h-4 w-4 text-[#9b7b3d]" /> في Safari اضغط زر المشاركة، ثم اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</p>
          ) : (
            <p><Download className="ml-1 inline h-4 w-4 text-[#9b7b3d]" /> افتح قائمة المتصفح واختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</p>
          )}
        </div>
      )}
    </aside>
  );
}
