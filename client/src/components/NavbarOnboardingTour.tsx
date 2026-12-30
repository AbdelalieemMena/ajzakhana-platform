// Interactive spotlight onboarding tour walking through every item in the
// Ajzakhana sidebar right on /today (and replayable anywhere in the app).
//
// Features:
// - Real DOM spotlight cutout locked to each sidebar item (desktop)
// - Blurred dark backdrop + mascot character floating beside the card
// - Line-by-line typewriter Arabic copy tailored to student / high_school / graduate
// - Gentle Web Audio chimes on every step transition (with mute toggle)
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  CalendarClock,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Flame,
  GraduationCap,
  Home,
  Layers,
  LayoutDashboard,
  ScrollText,
  Search,
  Send,
  Settings2,
  Sparkles,
  UserRound,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { brandMascot } from "@/lib/brandAssets";
import { playTourFinishSound, playTourLineTick, playTourStepSound } from "@/lib/tourSound";
import { adaptSidebarLabel, shouldShowSidebarPath, type UserExperience } from "@shared/userExperience";

export const NAVBAR_TOUR_KEY = "ajzakhana-navbar-tour-v1";

function keyForUser(userId?: number | null): string {
  return userId ? `${NAVBAR_TOUR_KEY}:${userId}` : NAVBAR_TOUR_KEY;
}

export function hasSeenNavbarTour(userId?: number | null): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(keyForUser(userId)) === "true";
  } catch {
    return false;
  }
}

export function markNavbarTourSeen(userId?: number | null) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(keyForUser(userId), "true");
  } catch {
    /* storage may be unavailable */
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type TourStep = {
  id: string;
  target?: string; // matches [data-tour-id="..."] inside DashboardLayout
  kicker: string;
  title: string;
  icon: typeof Sparkles;
  lines: string[];
  badge?: string;
};

function buildNavbarSteps(firstName: string | null, experience: UserExperience): TourStep[] {
  const isGrad = experience === "graduate";
  const isHs = experience === "high_school";
  const greet = firstName ? `أهلًا بيك يا ${firstName}` : "أهلًا بيك في أجزخانة";

  const raw: Array<TourStep & { gatePath?: string }> = [
    {
      id: "intention",
      kicker: "تذكرة قبل البداية",
      title: "جدّد نيتك أولًا",
      icon: Sparkles,
      lines: [
        "قال ﷺ: «إنَّما الأعمالُ بالنِّيَّاتِ، وإنَّما لكلِّ امرئٍ ما نوى».",
        isGrad
          ? "قبل ما تبدأ شغلك أو تعلّمك… انوِ إن وقتك وجهدك يكونوا نافعين وخالصين لله."
          : "قبل ما تبدأ مذاكرتك… انوِ طلب العلم والبركة في وقتك ومجهودك لله.",
        "النية الصادقة بتحوّل كل خطوة صغيرة لعبادة وأثر باقٍ.",
      ],
      badge: "بسم الله نبدأ",
    },
    {
      id: "welcome",
      kicker: "بداية الجولة",
      title: greet,
      icon: Sparkles,
      lines: [
        "أنا رفيقك في أجزخانة… خلّيني أفرّجك على المكان بسرعة.",
        "همشي معاك على كل زرار في القائمة الجانبية خطوة بخطوة.",
        "اضغط «التالي» وهتسمع نغمة هادية مع كل انتقالة.",
      ],
      badge: "دقيقة واحدة",
    },
    {
      id: "quick-search",
      target: "quick-search",
      kicker: "وصول فوري",
      title: "بحث سريع (Ctrl+K)",
      icon: Search,
      lines: [
        "ابحث في ثانية عن أي صفحة، مادة، محاضرة، امتحان، حزمة بطاقات أو غرفة.",
        "واضغط Ctrl+K من أي مكان جوه أجزخانة عشان يفتح لك فورًا.",
      ],
    },
    {
      id: "updates-bell",
      target: "updates-bell",
      kicker: "أول بأول",
      title: "التحديثات والمزايا الجديدة",
      icon: Bell,
      lines: [
        "أي ميزة أو تحديث جديد بنضيفه في أجزخانة بيوصلك هنا فورًا بإشعار واضح.",
        "اضغط عليه عشان تجرب كل جديد بضغطة واحدة.",
      ],
    },
    {
      id: "home",
      target: "/",
      gatePath: "/",
      kicker: "القائمة الجانبية",
      title: "الرئيسية",
      icon: Home,
      lines: [
        "هنا الواجهة الرئيسية للمنصة.",
        "لو حبيت ترجع للصفحة التعريفية أو تشارك لينك أجزخانة مع صحابك.",
      ],
    },
    {
      id: "today",
      target: "/today",
      gatePath: "/today",
      kicker: "أهم صفحة في يومك",
      title: "لوحة اليوم",
      icon: LayoutDashboard,
      lines: isGrad
        ? [
            "ده مكانك اليومي الأساسي: ساعة تطويرك، صلواتك، وردك، ومهام النهارده.",
            "مؤقت التركيز دلوقتي فيه أصوات خلفية هادية (مطر، ضوضاء دافئة، نسيم) بدون نت!",
          ]
        : [
            "ده مكانك اليومي الأساسي: مؤقت التركيز العائم (بيكمّل معاك وأنت بتتنقل) مع ركن التشتّت واستراحة تلقائية وتقييم سريع تقدر تحوّله لبطاقة.",
            "وكمان بيطلع لك كارت مخصوص لو طالب أزهر (شرعي + تخصص) أو ثانوي عام.",
          ],
    },
    {
      id: "subjects",
      target: "/subjects",
      gatePath: "/subjects",
      kicker: "خطة التعلّم",
      title: adaptSidebarLabel(experience, "/subjects", "خريطة مادتي"),
      icon: BookOpen,
      lines: isGrad
        ? [
            "بتقسم فيها كل كورس أو مهارة أو مشروع بتتعلمه لدروس واضحة.",
            "وكل درس بيبقى ليه عدد دقايق تركيز مستهدفة وتقدر تفتح جلسة عليه بضغطة واحدة.",
          ]
        : [
            "بتضيف فيها موادك الترم ده وكل محاضرة أو امتحان تحتها.",
            "وتتابع نسبة إنجازك ودقايق التركيز لكل محاضرة بدل ما تضيع بين الملازم.",
          ],
    },
    {
      id: "flashcards",
      target: "/flashcards",
      gatePath: "/flashcards",
      kicker: "مراجعة ذكية",
      title: "البطاقات",
      icon: Layers,
      lines: [
        "بطاقات سؤال وجواب بنظام التكرار المتباعد (SM-2) عشان تثبّت المعلومة بأقل مجهود.",
        "والأجمل: تقدر تعمل لينك مشاركة لأي حزمة وتبعتها لجروب دفعتك يستوردوها بضغطة!",
      ],
    },
    {
      id: "exams",
      target: "/exams",
      gatePath: "/exams",
      kicker: "تنظيم المواعيد",
      title: adaptSidebarLabel(experience, "/exams", "امتحاناتي"),
      icon: CalendarClock,
      lines: isGrad
        ? [
            "سجّل فيها أهدافك ومواعيد الشهادات أو تسليماتك المهمة.",
            "وتقدر تفتح وضع «ليلة الامتحان» الهادئ بعدّاد تنازلي ومؤقت 45 دقيقة بدون تشتيت.",
          ]
        : [
            "حط فيها مواعيد امتحاناتك وأجزخانة بتقسّم لك خطة المذاكرة لحد يوم الامتحان.",
            "ولما يقرب الميعاد اضغط «ليلة الامتحان» لشاشة تركيز كاملة بالدعاء والعدّاد التنازلي.",
          ],
    },
    {
      id: "calendar",
      target: "/calendar",
      gatePath: "/calendar",
      kicker: "صورة أسبوعك",
      title: "التقويم",
      icon: CalendarDays,
      lines: [
        "نظرة كاملة على مهامك، مواعيدك، وجلساتك على مدار الشهر.",
        "عشان تشوف الأسبوع اللي جاي مزدحم ولا هادي قبل ما يبدأ.",
      ],
    },
    {
      id: "schedule",
      target: "/schedule",
      gatePath: "/schedule",
      kicker: "ثوابت أسبوعك",
      title: adaptSidebarLabel(experience, "/schedule", "الجدول الجامعي"),
      icon: Clock3,
      lines: isGrad
        ? [
            "رتّب فيه مواعيدك الأسبوعية الثابتة — شغل، كورسات، أو وقت راحة.",
            "واللي ييجي ميعاده النهارده بيطلع لك فوق في «لوحة اليوم».",
          ]
        : isHs
          ? [
              "حط فيه جدول حصصك ودروسك الأسبوعية مرة واحدة.",
              "عشان كل يوم تفتح أجزخانة تلاقي حصص النهارده قدّامك علطول.",
            ]
          : [
              "أضف فيه جدول محاضراتك وسكاشنك مرة واحدة في الترم.",
              "ومحاضرات النهارده هتظهر لك تلقائيًا في أعلى «لوحة اليوم».",
            ],
    },
    {
      id: "gpa",
      target: "/gpa",
      gatePath: "/gpa",
      kicker: "خاص بالجامعة",
      title: "المعدل التراكمي",
      icon: GraduationCap,
      lines: [
        "بتحسب فيه تقديرك الفصلي والتراكمي (GPA) بسهولة.",
        "وتجرّب سيناريوهات «لو جبت كذا في المادة دي هيحصل إيه؟».",
      ],
    },
    {
      id: "space",
      target: "/space",
      gatePath: "/space",
      kicker: "ركنك الحر",
      title: "مساحتي",
      icon: Sparkles,
      lines: [
        "سبورة كروت مرنة تحط فيها أفكارك، أهدافك، وملخصاتك السريعة.",
        "رتّب الكروت زي ما يريحك — المساحة دي بتاعتك إنت بالكامل.",
      ],
    },
    {
      id: "sources",
      target: "/space#favorite-sources",
      gatePath: "/space",
      kicker: "مكتبتك السريعة",
      title: "مصادري المفضلة",
      icon: Bookmark,
      lines: [
        "احفظ فيها لينكات المحاضرات، الكورسات، القنوات، أو المشايخ اللي بتحب ترجعلهم.",
        "بدل ما تدور في الشاتات — كل مصادرك في مكان واحد.",
      ],
    },
    {
      id: "rooms",
      target: "/rooms",
      gatePath: "/rooms",
      kicker: "صحبة الالتزام",
      title: adaptSidebarLabel(experience, "/rooms", "غرف المذاكرة"),
      icon: Users,
      lines: isGrad
        ? [
            "ادخل أو أنشئ غرفة مع رفاق مجالك بمؤقت مشترك وسبورة وأهداف.",
            "وممكن تربط الغرفة بجروب Telegram خاص بيكم.",
          ]
        : [
            "ذاكر مع دفعتك أو صحابك بمؤقت جماعي وأهداف وسبورة مشتركة.",
            "الميزة إننا بنحافظ على الخصوصية: محدش بيشوف رقم التاني، بس إيقاع الغرفة سوا.",
          ],
    },
    {
      id: "pricing",
      target: "/pricing",
      gatePath: "/pricing",
      kicker: "الباقات",
      title: "الباقات",
      icon: CircleDollarSign,
      lines: [
        "تشوف منها حالة اشتراكك والباقات المتاحة لغرف المذاكرة والجماعات.",
        "وكل حاجتك اليومية والعبادية والتنظيمية شغالة معاك فورًا.",
      ],
    },
    {
      id: "profile",
      target: "/profile",
      gatePath: "/profile",
      kicker: "أثرك وشاراتك",
      title: adaptSidebarLabel(experience, "/profile", "ملفي الشخصي"),
      icon: UserRound,
      lines: [
        "هنا سجل جلساتك وإنجازاتك وعدّاد أصدقائك اللي انضموا عن طريقك (شارة «دالّ على الخير»).",
        "وكل شارة بتفضل «خاصة» تمامًا لحد ما إنت بنفسك تختار تشاركها.",
      ],
    },
    {
      id: "analytics",
      target: "/analytics",
      gatePath: "/analytics",
      kicker: "بصيرتك الأسبوعية",
      title: "تحليلاتي",
      icon: BarChart3,
      lines: [
        "رسم بياني واضح بيقارن وقت تركيزك، حضور عبادتك، وراحتك خلال الأسبوع.",
        "ومن تحت تقدر تحمّل بطاقة Story جاهزة بالكاركتر — بدون أي بيانات عبادة!",
      ],
    },
    {
      id: "settings",
      target: "/settings",
      gatePath: "/settings",
      kicker: "على مزاجك",
      title: "الإعدادات",
      icon: Settings2,
      lines: [
        "من هنا تعدّل هويتك (طالب/خريج)، الوضع الليلي، والألوان والصوت.",
        "وكمان تفعّل تنبيهات وصوت الأذان وقت الصلاة وتربط بوت Telegram عشان تذكيراتك توصلك حتى لو قافل المتصفح.",
      ],
    },
    {
      id: "worship",
      target: "worship-section",
      kicker: "قسم عبادتي",
      title: "الورد · حصن المسلم · الأربعون",
      icon: ScrollText,
      lines: [
        "ثلاث أركان هادية للروح: وردك القرآني، أذكار حصن المسلم، والأربعون النووية.",
        "العبادة والمذاكرة في نفس الإيقاع — بدون تشتيت.",
      ],
    },
    {
      id: "streak",
      target: "streak-pulse",
      kicker: "استمراريتك",
      title: "إيقاعك اليومي والسلسلة",
      icon: Flame,
      lines: [
        "النقط دي بتوريك أيام الأسبوع اللي أنجزت فيها بلمحة واحدة.",
        "خطوة صغيرة كل يوم بتحافظ على سلسلتك شغالة وما تنقطعش.",
      ],
    },
    {
      id: "telegram",
      target: "telegram-community",
      kicker: "آخر محطة",
      title: "مجتمع أجزخانة على Telegram",
      icon: Send,
      lines: [
        "اربط البوت من الإعدادات واستخدم أوامر /today و /next و /me لتذكيراتك ومهامك والبطاقات.",
        "كده عرفت كل حتة في أجزخانة — جاهز نبدأ؟",
      ],
      badge: "يلا بينا!",
    },
  ];

  return raw.filter((step) => !step.gatePath || shouldShowSidebarPath(experience, step.gatePath));
}

type Rect = { top: number; left: number; width: number; height: number };

export function NavbarOnboardingTour({
  open,
  onClose,
  userId,
  userName,
  experience,
  isMobile,
  soundEnabled = true,
  soundVolume = 70,
}: {
  open: boolean;
  onClose: () => void;
  userId?: number | null;
  userName?: string | null;
  experience: UserExperience;
  isMobile: boolean;
  soundEnabled?: boolean;
  soundVolume?: number;
}) {
  const firstName = userName?.trim().split(/\s+/)[0] || null;
  const steps = useMemo(() => buildNavbarSteps(firstName, experience), [firstName, experience]);

  const [stepIndex, setStepIndex] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [muted, setMuted] = useState(!soundEnabled);
  const [spotRect, setSpotRect] = useState<Rect | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 1280, h: 800 });
  const prevOpenRef = useRef(false);
  const prevStepRef = useRef(-1);

  const step = steps[stepIndex] ?? steps[0];
  const allRevealed =
    lineIndex >= step.lines.length ||
    (lineIndex === step.lines.length - 1 && charCount >= step.lines[lineIndex].length);

  // Sync mute state when user settings first arrive while closed.
  useEffect(() => {
    if (!open) setMuted(!soundEnabled);
  }, [soundEnabled, open]);

  // Reset step on open and play soft transition chime when moving between steps.
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setStepIndex(0);
      prevStepRef.current = -1;
    }
    prevOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) {
      prevStepRef.current = -1;
      return;
    }
    if (prevStepRef.current !== stepIndex) {
      if (!muted) playTourStepSound(stepIndex, soundVolume);
      prevStepRef.current = stepIndex;
    }
  }, [open, stepIndex, muted, soundVolume]);

  // Reset typewriter whenever step changes.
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

  // Character-by-character typewriter with gentle tick at the start of each line.
  useEffect(() => {
    if (!open || allRevealed) return;
    const currentLine = step.lines[lineIndex];
    if (!currentLine) return;

    if (charCount === 0 && lineIndex > 0 && !muted) {
      playTourLineTick(soundVolume);
    }

    if (charCount < currentLine.length) {
      const timer = window.setTimeout(() => {
        setCharCount((prev) => prev + 1);
      }, 22);
      return () => window.clearTimeout(timer);
    }

    const pause = window.setTimeout(() => {
      setLineIndex((prev) => prev + 1);
      setCharCount(0);
    }, 260);
    return () => window.clearTimeout(pause);
  }, [open, allRevealed, lineIndex, charCount, step.lines, muted, soundVolume]);

  // Measure and lock spotlight onto the active sidebar element (desktop only).
  useEffect(() => {
    if (!open || typeof window === "undefined") return;

    const update = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      if (isMobile || !step.target) {
        setSpotRect(null);
        return;
      }
      const el = document.querySelector<HTMLElement>(
        `[data-tour-id="${step.target.replace(/"/g, '\\"')}"]`
      );
      if (!el) {
        setSpotRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setSpotRect(null);
        return;
      }
      const pad = 6;
      setSpotRect({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: r.width + pad * 2,
        height: r.height + pad * 2,
      });
    };

    if (!isMobile && step.target) {
      const el = document.querySelector<HTMLElement>(
        `[data-tour-id="${step.target.replace(/"/g, '\\"')}"]`
      );
      if (el) {
        el.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
    }

    update();
    const raf = window.requestAnimationFrame(update);
    const settle = window.setTimeout(update, 180);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, isMobile, step.target]);

  const finish = (celebrate = false) => {
    if (celebrate && !muted) playTourFinishSound(soundVolume);
    markNavbarTourSeen(userId);
    onClose();
  };

  // Keyboard navigation (RTL: ArrowLeft advances, ArrowRight goes back).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        finish(false);
      } else if (event.key === "ArrowLeft" || event.key === "Enter") {
        if (!allRevealed) {
          setLineIndex(step.lines.length);
          return;
        }
        if (stepIndex < steps.length - 1) setStepIndex((prev) => prev + 1);
        else finish(true);
      } else if (event.key === "ArrowRight" && stepIndex > 0) {
        setStepIndex((prev) => prev - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, allRevealed, stepIndex, steps.length, step.lines.length, muted, soundVolume, userId]);

  if (!open || typeof document === "undefined") return null;

  const Icon = step.icon;
  const isLast = stepIndex === steps.length - 1;
  const progress = ((stepIndex + 1) / steps.length) * 100;

  const revealOrNext = () => {
    if (!allRevealed) {
      setLineIndex(step.lines.length);
      return;
    }
    if (isLast) finish(true);
    else setStepIndex((prev) => prev + 1);
  };

  // Desktop positioned card: sits neatly to the LEFT of the right-side RTL sidebar
  // and tracks the highlighted item's vertical position without leaving the viewport.
  const maxDesktopCardW = spotRect ? Math.max(280, spotRect.left - 40) : 460;
  const cardWidth = Math.min(460, maxDesktopCardW, Math.max(280, viewport.w - 36));
  let cardStyle: React.CSSProperties | undefined;
  if (!isMobile && spotRect) {
    const gap = 22;
    const estimatedH = 380;
    const rightSpace = spotRect.left - gap;
    const leftPos = Math.max(16, rightSpace - cardWidth);
    const topPos = Math.max(
      18,
      Math.min(spotRect.top + spotRect.height / 2 - estimatedH / 2, viewport.h - estimatedH - 18)
    );
    cardStyle = {
      position: "fixed",
      left: `${leftPos}px`,
      top: `${topPos}px`,
      width: `${cardWidth}px`,
      maxHeight: "calc(100vh - 36px)",
    };
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[130]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="navbar-tour-title"
      dir="rtl"
    >
      {/* Dimmed + blurred backdrop. When spotlighting a real sidebar item on desktop,
          the spotlight cutout leaves that exact item razor-sharp and glowing. */}
      {spotRect && !isMobile ? (
        <>
          {/* Click-outside backdrop panels that blur everything except the spotlighted item */}
          <div
            aria-hidden="true"
            className="fixed inset-0 backdrop-blur-[3px] transition-opacity duration-300"
            style={{
              backgroundColor: "rgba(28, 12, 25, 0.56)",
              clipPath: `polygon(
                0% 0%, 0% 100%,
                ${spotRect.left}px 100%,
                ${spotRect.left}px ${spotRect.top}px,
                ${spotRect.left + spotRect.width}px ${spotRect.top}px,
                ${spotRect.left + spotRect.width}px ${spotRect.top + spotRect.height}px,
                ${spotRect.left}px ${spotRect.top + spotRect.height}px,
                ${spotRect.left}px 100%,
                100% 100%, 100% 0%
              )`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed rounded-2xl border-2 border-[#d4af5a] shadow-[0_0_0_6px_rgba(212,175,90,0.22),0_0_32px_rgba(212,175,90,0.45)] transition-all duration-300 ease-out"
            style={{
              top: `${spotRect.top}px`,
              left: `${spotRect.left}px`,
              width: `${spotRect.width}px`,
              height: `${spotRect.height}px`,
            }}
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-[#1c0c19]/72 backdrop-blur-md transition-opacity"
        />
      )}

      {/* Dialogue + mascot card */}
      <div
        className={`tour-card-enter tour-no-scrollbar overflow-x-hidden overflow-y-auto rounded-[2rem] border border-[#d4af5a]/35 bg-[linear-gradient(160deg,#371931_0%,#241021_64%,#1b0c18_100%)] p-5 text-[#fff3e5] shadow-[0_28px_90px_rgba(0,0,0,.6)] sm:p-7 ${
          cardStyle
            ? ""
            : "fixed top-1/2 left-1/2 w-[min(92vw,34rem)] max-h-[90vh] -translate-x-1/2 -translate-y-1/2"
        }`}
        style={cardStyle}
      >
        {/* Decorative warm glows clipped cleanly so they never trigger scrollbars */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]"
        >
          <div className="absolute -top-20 -left-20 h-48 w-48 rounded-full bg-[#9b7b3d]/20 blur-3xl" />
          <div className="absolute -bottom-20 -right-20 h-48 w-48 rounded-full bg-[#4e7a74]/22 blur-3xl" />
        </div>

        {/* Progress bar */}
        <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#d4af5a] transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Top controls */}
        <div className="relative mt-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af5a]/30 bg-white/5 px-3 py-1 text-[11px] font-bold text-[#d4af5a]">
            <Icon className="h-3.5 w-3.5" />
            <span>{step.kicker}</span>
            <span className="opacity-70">
              · {stepIndex + 1}/{steps.length}
            </span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const nextMuted = !muted;
                setMuted(nextMuted);
                if (!nextMuted) playTourStepSound(stepIndex, soundVolume);
              }}
              aria-label={muted ? "تشغيل صوت الجولة" : "كتم صوت الجولة"}
              title={muted ? "تشغيل الصوت" : "كتم الصوت"}
              className="grid h-8 w-8 place-items-center rounded-full text-[#ead9dd]/85 transition hover:bg-white/10 hover:text-white"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#d4af5a]" />}
            </button>
            <button
              type="button"
              onClick={() => finish(false)}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-[#ead9dd]/80 transition hover:bg-white/10 hover:text-white"
              aria-label="تخطي الجولة"
            >
              <span>تخطي</span>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mascot + title */}
        <div className="relative mt-4 flex items-center gap-3.5">
          <div className="relative shrink-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-1 rounded-full bg-[radial-gradient(circle,rgba(139,194,186,.35)_0%,rgba(212,175,90,.16)_55%,transparent_75%)] blur-md"
            />
            <picture key={step.id} className="tour-mascot-enter relative block">
              <source srcSet={brandMascot.webp} type="image/webp" />
              <img
                src={brandMascot.png}
                alt="رفيق أجزخانة"
                className="tour-mascot-float h-20 w-20 object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,.45)] sm:h-24 sm:w-24"
                width={96}
                height={96}
              />
            </picture>
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="navbar-tour-title"
              className="font-display text-2xl leading-snug text-[#fff3e5] sm:text-3xl"
            >
              {step.title}
            </h2>
            {step.badge ? (
              <span className="mt-1.5 inline-block rounded-full bg-[#4e7a74]/35 px-2.5 py-0.5 text-[11px] font-bold text-[#b8e2dc]">
                {step.badge}
              </span>
            ) : null}
          </div>
        </div>

        {/* Line-by-line typewriter canvas */}
        <div
          onClick={() => {
            if (!allRevealed) setLineIndex(step.lines.length);
          }}
          className="relative mt-4 min-h-[118px] cursor-pointer select-none space-y-3 rounded-2xl border border-white/10 bg-white/[.045] p-4 sm:p-5"
          title={allRevealed ? undefined : "اضغط لعرض باقي السطور"}
        >
          {step.lines.map((line, index) => {
            if (index > lineIndex) return null;
            const isActive = index === lineIndex && !allRevealed;
            const text = index < lineIndex ? line : line.slice(0, charCount);
            return (
              <p
                key={`${step.id}-${index}`}
                className="tour-line-enter flex items-baseline gap-2 text-sm leading-7 text-[#f7ece0] sm:text-[15px]"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4af5a]" aria-hidden="true" />
                <span>
                  {text}
                  {isActive ? (
                    <span
                      className="tour-caret mr-1 inline-block h-[1em] w-[2px] translate-y-[2px] bg-[#d4af5a]"
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
              </p>
            );
          })}
        </div>

        {/* Navigation buttons */}
        <div className="relative mt-5 flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1" aria-label={`الخطوة ${stepIndex + 1} من ${steps.length}`}>
            {steps.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStepIndex(idx)}
                aria-label={`اذهب إلى ${item.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === stepIndex ? "w-5 bg-[#d4af5a]" : "w-1.5 bg-white/25 hover:bg-white/45"
                }`}
              />
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => prev - 1)}
                className="rounded-full border border-white/15 px-3.5 py-2 text-xs font-bold text-[#ead9dd] transition hover:bg-white/10"
              >
                السابق
              </button>
            ) : null}
            <button
              type="button"
              onClick={revealOrNext}
              className="rounded-full bg-[#d4af5a] px-5 py-2 text-xs font-bold text-[#241021] shadow-[0_8px_22px_rgba(212,175,90,.28)] transition hover:-translate-y-0.5 hover:bg-[#e5c77c] sm:text-sm"
            >
              {!allRevealed ? "أكمل" : isLast ? "يلا نبدأ!" : "التالي"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
