import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  BookMarked,
  Brain,
  CalendarDays,
  Check,
  ChevronDown,
  CirclePlay,
  Clock3,
  Coffee,
  Compass,
  Heart,
  Library,
  Menu,
  MoonStar,
  Sun,
  PhoneCall,
  Play,
  Send,
  Sparkles,
  TimerReset,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { brandLogos } from "@/lib/brandAssets";
import { useTheme } from "@/contexts/ThemeContext";
import { useCmsPage } from "@/hooks/useCmsPage";
import { useSupportContact } from "@/hooks/useSupportContact";
const LandingAppPreview = lazy(() =>
  import("@/components/LandingAppPreview").then(module => ({
    default: module.LandingAppPreview,
  }))
);
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const logoLightUrl = brandLogos.wordmarkLight;
const logoDarkUrl = brandLogos.wordmarkDark;
const welcomeWordmarkUrl = brandLogos.wordmarkDark;
const studentIdentityImage = "/images/ajzakhana-university-students.png";
const images = {
  study: "/images/ajzakhana-study.jpg",
  rest: "/images/ajzakhana-rest.jpg",
  worship: "/images/ajzakhana-worship.jpg",
  ilm: "/images/ajzakhana-ilm.jpg",
};

const tickerItems = [
  "مذاكرتي",
  "راحتي",
  "عبادتي",
  "التايمر",
  "مواقيت الصلاة",
  "الأذكار",
  "Canvas",
  "غرف الرفقة",
];

const features = [
  {
    title: "مذاكرتي",
    text: "موادك، محاضراتك، ومهامك في خطّة واضحة لا تترك شيئًا للصدفة.",
    icon: BookOpen,
    tone: "bg-[#9b7b3d]",
    path: "/subjects",
  },
  {
    title: "راحتي",
    text: "استراحة مقصودة، قائمة خفيفة، وعجلة لطيفة تعرف متى تمنحك نفسًا.",
    icon: Coffee,
    tone: "bg-[#ead9dd]",
    path: "/space",
  },
  {
    title: "عبادتي",
    text: "وردك، صلاتك وأذكارك في روتين هادئ يحترم خصوصيتك وإيقاع يومك.",
    icon: MoonStar,
    tone: "bg-[#9b7b3d]",
    path: "/today#worship-section",
  },
  {
    title: "علمي الشرعي",
    text: "مسارات تعلّم، دروس وملاحظات تحفظ أثر ما تقرأه وتراجعه.",
    icon: BookMarked,
    tone: "bg-[#ead9dd]",
    path: "/today#hisn-muslim-section",
  },
  {
    title: "مكتبتي",
    text: "روابطك، بودكاستك ومفضلاتك في مكتبة شخصية سهلة الرجوع.",
    icon: Library,
    tone: "bg-[#ead9dd]",
    path: "/space#canvas-section",
  },
  {
    title: "التايمر",
    text: "جلسات تركيز مرنة، صوت بداية ونهاية، وسجل صادق لما أنجزت.",
    icon: TimerReset,
    tone: "bg-[#ead9dd]",
    path: "/today#focus-timer",
  },
  {
    title: "غرف الرفقة",
    text: "هدف واحد، مؤقت مشترك، ورفاق لا يتركونك في منتصف المسألة.",
    icon: Users,
    tone: "bg-[#9b7b3d]",
    path: "/rooms",
  },
];

const mainSections = [
  {
    title: "مذاكرتي",
    subtitle: "خطة واضحة لكل فصل",
    image: images.study,
    className: "md:col-span-2",
    path: "/subjects",
  },
  {
    title: "راحتي",
    subtitle: "مساحة صغيرة تستعيدك",
    image: images.rest,
    className: "",
    path: "/space",
  },
  {
    title: "عبادتي",
    subtitle: "ورد هادئ يرافق يومك",
    image: images.worship,
    className: "",
    path: "/today#worship-section",
  },
  {
    title: "علمي الشرعي",
    subtitle: "تعلم منظم على مهل",
    image: images.ilm,
    className: "md:col-span-2",
    path: "/today#hisn-muslim-section",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0 },
};

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [focusStarted, setFocusStarted] = useState(false);
  const [activeMiniCard, setActiveMiniCard] = useState("الصلاة");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("top");
  const [, setLocation] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const cms = useCmsPage("home");
  const supportContact = useSupportContact();
  const featureKeys = ["study", "rest", "worship", "ilm", "library", "timer", "rooms"] as const;
  const liveFeatures = features
    .map((feature, index) => {
      const key = featureKeys[index];
      return {
        ...feature,
        title: cms.t(`feature.${key}.title`, feature.title),
        text: cms.t(`feature.${key}.text`, feature.text),
        hidden: !cms.show(`feature.${key}.title`),
      };
    })
    .filter(feature => !feature.hidden);

  useEffect(() => {
    if (localStorage.getItem("ajzakhana-welcome-seen") !== "1")
      setWelcomeOpen(true);
  }, []);

  const dismissWelcome = () => {
    localStorage.setItem("ajzakhana-welcome-seen", "1");
    setWelcomeOpen(false);
  };

  const beginJourney = () => {
    if (isAuthenticated) {
      setLocation("/today");
      return;
    }
    startLogin();
  };

  return (
    <div
      className="home-page min-h-screen overflow-x-hidden bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]"
      dir="rtl"
    >
      <div className="arabic-pattern pointer-events-none fixed inset-0 -z-0 opacity-70" />

      <header className="fixed inset-x-0 top-0 z-50 border-b border-[#371931]/10 bg-[#fff3e5]/88 shadow-[0_8px_28px_rgba(55,25,49,.08)] backdrop-blur-xl dark:border-white/10 dark:bg-[#371931]/88">
        <div className="mx-auto flex h-[96px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <a
            href="#top"
            className="flex items-center gap-3"
            aria-label="أجزخانة الصفحة الرئيسية"
          >
            <picture className="site-logo-wrap shrink-0">
              <img
                src={logoLightUrl}
                alt="شعار أجزخانة"
                className="site-logo logo-light h-[54px] w-[210px] object-contain object-right sm:h-[70px] sm:w-[250px]"
              />
              <img
                src={logoDarkUrl}
                alt="شعار أجزخانة"
                className="site-logo logo-dark hidden h-[54px] w-[210px] object-contain object-right sm:h-[70px] sm:w-[250px]"
              />
            </picture>
          </a>

          <nav
            className="hidden items-center gap-2 text-sm font-semibold text-[#705466] lg:flex"
            aria-label="التنقل الرئيسي"
          >
            <a
              onClick={() => setActiveNav("features")}
              className={`rounded-full px-4 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/65 hover:text-[#371931] ${activeNav === "features" ? "bg-[#ead9dd] text-[#371931]" : ""}`}
              href="#features"
            >
              {cms.t("nav.spaces", "المساحات")}
            </a>
            <button
              className={`rounded-full px-4 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/65 hover:text-[#371931] ${activeNav === "today" ? "bg-[#ead9dd] text-[#371931]" : ""}`}
              onClick={() => {
                setActiveNav("today");
                isAuthenticated
                  ? setLocation("/today")
                  : document
                      .getElementById("today")
                      ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {cms.t("nav.today", "اليوم")}
            </button>
            <a
              onClick={() => setActiveNav("ritual")}
              className={`rounded-full px-4 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/65 hover:text-[#371931] ${activeNav === "ritual" ? "bg-[#ead9dd] text-[#371931]" : ""}`}
              href="#ritual"
            >
              {cms.t("nav.ritual", "إيقاعك")}
            </a>
            <a
              onClick={() => setActiveNav("pricing")}
              className={`rounded-full px-4 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/65 hover:text-[#371931] ${activeNav === "pricing" ? "bg-[#ead9dd] text-[#371931]" : ""}`}
              href="/pricing"
            >
              {cms.t("nav.pricing", "الباقات")}
            </a>
            <a
              onClick={() => setActiveNav("footer")}
              className={`rounded-full px-4 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/65 hover:text-[#371931] ${activeNav === "footer" ? "bg-[#ead9dd] text-[#371931]" : ""}`}
              href="#footer"
            >
              {cms.t("nav.about", "عن أجزخانة")}
            </a>
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {isAuthenticated && (
              <span className="text-sm text-[#705466]">
                أهلًا، {user?.name ?? "صديقنا"}
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="theme-toggle grid h-11 w-11 place-items-center rounded-full border border-[#371931]/15 bg-white/45 text-[#371931] transition duration-200 hover:-translate-y-0.5 hover:bg-white/75 active:scale-[.94]"
              aria-label={
                theme === "dark"
                  ? "التبديل إلى الوضع النهاري"
                  : "التبديل إلى الوضع الليلي"
              }
              title={theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <MoonStar className="h-5 w-5" />
              )}
            </button>
            <button
              onClick={beginJourney}
              className="rounded-full bg-[#371931] px-5 py-3 text-sm font-bold text-[#fff3e5] shadow-[0_14px_32px_rgba(55,25,49,.2)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#5b334f] active:scale-[.97]"
            >
              {isAuthenticated ? cms.t("nav.enter", "ادخل مساحتك") : cms.t("nav.start", "ابدأ يومك")}
              <ArrowLeft className="mr-2 inline-block h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              className="theme-toggle grid h-11 w-11 place-items-center rounded-full border border-[#371931]/15 bg-white/45 text-[#371931] transition duration-200 hover:bg-white/75 active:scale-[.94]"
              aria-label={
                theme === "dark"
                  ? "التبديل إلى الوضع النهاري"
                  : "التبديل إلى الوضع الليلي"
              }
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <MoonStar className="h-5 w-5" />
              )}
            </button>
            <button
              onClick={() => setMobileMenuOpen(open => !open)}
              className="grid h-11 w-11 place-items-center rounded-full border border-[#371931]/15 bg-white/35"
              aria-label="فتح القائمة"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="mobile-nav-panel border-t border-[#371931]/10 bg-[#fff3e5]/95 px-5 py-5 lg:hidden">
            <nav className="flex flex-col gap-4 text-sm font-bold">
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                المساحات
              </a>
              <a href="#today" onClick={() => setMobileMenuOpen(false)}>
                اليوم
              </a>
              <a href="#ritual" onClick={() => setMobileMenuOpen(false)}>
                إيقاعك
              </a>
              <a href="/pricing" onClick={() => setMobileMenuOpen(false)}>
                الباقات
              </a>
              <button
                onClick={beginJourney}
                className="mt-2 rounded-full bg-[#371931] px-5 py-3 text-[#fff3e5]"
              >
                ابدأ يومك
              </button>
            </nav>
          </div>
        )}
      </header>

      <main id="top" className="relative z-10 pt-[96px]">
        <section
          aria-labelledby="hero-title"
          className="mx-auto max-w-7xl px-5 pb-16 pt-14 sm:pb-24 sm:pt-20 lg:px-8"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_.92fr] lg:gap-12">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
              className="relative"
            >
              <motion.div
                variants={fadeUp}
                className="hero-eyebrow inline-flex items-center gap-2 rounded-full border border-[#371931]/15 bg-white/45 px-4 py-2 text-sm text-[#705466] backdrop-blur-sm dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"
              >
                <Sparkles className="h-4 w-4 text-[#9b7b3d]" />
                {cms.t("hero.eyebrow", "مساحة واحدة تلمّ يومك على مهل")}
              </motion.div>
              <motion.h1
                id="hero-title"
                variants={fadeUp}
                className="hero-title hero-title-main mt-6 max-w-[34rem] text-[#371931] dark:text-[#fff3e5]"
              >
                <span className="hero-title-line block">{cms.t("hero.title", "يومك له شكلٌ أجمل")}</span>
                <span className="hero-title-accent mt-1 block text-[#705466] dark:text-[#fff3e5]">
                  {cms.t("hero.titleAccent", "حين يكون لك.")}
                </span>
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="hero-supporting-copy mt-5 max-w-[31rem] text-base leading-8 text-[#705466] dark:text-[#fff3e5] sm:text-lg sm:leading-9"
              >
                {cms.t(
                  "hero.support",
                  "أجزخانة هي ركنك العربي الهادئ للمذاكرة والعبادة والراحة. رتّب ما يهمك، ابدأ جلسة بتركيز، واترك الباقي يأخذ مكانه. الغرف للرفقة — ويومك كله يبقى لك مجانًا."
                )}
              </motion.p>
              {cms.show("hero.audience") ? (
                <motion.p variants={fadeUp} className="mt-3 max-w-[31rem] text-sm font-bold text-[#5b334f] dark:text-[#9b7b3d]">
                  {cms.t("hero.audience")}
                </motion.p>
              ) : null}
              <motion.div
                variants={fadeUp}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <button
                  onClick={beginJourney}
                  className="rounded-full bg-[#371931] px-7 py-4 text-base font-bold text-[#fff3e5] shadow-[0_18px_40px_rgba(55,25,49,.2)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#5b334f] active:scale-[.97]"
                >
                  <span className="inline-flex items-center gap-2">
                    <img
                      src={brandLogos.faviconLight}
                      alt=""
                      className="h-6 w-6 rounded-md bg-[#fff3e5] object-contain p-0.5"
                    />{" "}
                    {cms.t("hero.cta", "ابدأ مساحتك الآن")}{" "}
                    <ArrowLeft className="mr-1 inline-block h-4 w-4" />
                  </span>
                </button>
                <button
                  onClick={() => setLocation("/pricing")}
                  className="rounded-full border border-[#371931]/18 bg-white/30 px-7 py-4 text-base font-bold text-[#5b334f] backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white/55 active:scale-[.98]"
                >
                  {cms.t("hero.roomsCta", "غرف الرفقة من 40 جنيه")}
                </button>
                <button
                  onClick={() =>
                    isAuthenticated
                      ? setLocation("/today")
                      : document
                          .getElementById("today")
                          ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="rounded-full border border-[#371931]/10 px-5 py-4 text-sm font-bold text-[#705466]"
                >
                  {isAuthenticated ? "افتح لوحة اليوم" : cms.t("hero.preview", "شاهد يومك")}{" "}
                  <ChevronDown className="mr-2 inline-block h-4 w-4" />
                </button>
              </motion.div>
              <motion.div
                variants={fadeUp}
                className="hero-benefits mt-10 flex flex-wrap gap-6 text-sm text-[#705466] dark:text-[#fff3e5]"
              >
                <span className="flex items-center gap-2">
                  <Check className="hero-benefit-icon h-4 w-4 text-[#5b334f]" /> {cms.t("hero.benefit1", "خطة على مقاسك")}
                </span>
                <span className="flex items-center gap-2">
                  <Check className="hero-benefit-icon h-4 w-4 text-[#5b334f]" /> {cms.t("hero.benefit2", "خصوصية أولًا")}
                </span>
                <span className="flex items-center gap-2">
                  <Check className="hero-benefit-icon h-4 w-4 text-[#5b334f]" /> {cms.t("hero.benefit3", "عربي من البداية")}
                </span>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                duration: 0.65,
                delay: 0.18,
                ease: [0.23, 1, 0.32, 1],
              }}
            >
              <Suspense
                fallback={
                  <div
                    className="mx-auto min-h-[420px] w-full max-w-[550px] rounded-[2.5rem] border border-white/60 bg-white/30 p-5 shadow-[0_32px_85px_rgba(55,25,49,.12)]"
                    aria-label="جاري تجهيز المعاينة"
                  />
                }
              >
                <LandingAppPreview onOpenApp={beginJourney} />
              </Suspense>
            </motion.div>
          </div>
        </section>

        <section
          className="mx-auto max-w-7xl px-5 pb-6 sm:pb-10 lg:px-8"
          aria-labelledby="student-identity-title"
        >
          <div className="student-identity-panel relative overflow-hidden rounded-[2.5rem] border border-[#371931]/12 bg-[radial-gradient(circle_at_18%_30%,rgba(155,123,61,.34),transparent_30%),linear-gradient(135deg,#ead9dd_0%,#9b7b3d_58%,#9b7b3d_100%)] shadow-[0_24px_70px_rgba(55,25,49,.14)] dark:border-[#9b7b3d]/20 dark:bg-[radial-gradient(circle_at_18%_30%,rgba(74,124,121,.28),transparent_30%),linear-gradient(135deg,#371931_0%,#371931_58%,#371931_100%)]">
            <div className="relative grid min-h-[380px] items-center gap-2 px-5 py-8 sm:px-10 sm:py-10 lg:grid-cols-[.95fr_1.05fr] lg:px-14">
              <div className="relative order-2 flex min-h-[250px] items-end justify-center lg:order-1 lg:min-h-[350px]">
                <img
                  src={studentIdentityImage}
                  alt="طلاب جامعيون يذاكرون ويتعاونون داخل مساحة أجزخانة"
                  className="relative z-10 h-[min(390px,74vw)] w-auto max-w-full object-contain drop-shadow-[0_18px_18px_rgba(55,25,49,.18)]"
                />
              </div>
              <div className="relative z-10 order-1 max-w-xl border-r-2 border-[#9b7b3d] pr-5 text-right sm:pr-7 lg:order-2">
                <p className="text-sm font-bold text-[#705466] dark:text-[#9b7b3d]">
                  {cms.t("identity.kicker", "لطلاب الجامعة، في كل مرحلة")}
                </p>
                <h2
                  id="student-identity-title"
                  className="mt-3 font-display text-3xl leading-[1.15] text-[#371931] dark:text-[#fff3e5] sm:text-4xl"
                >
                  {cms.t("identity.title", "من أول محاضرة إلى مشروع التخرج.")}
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-8 text-[#705466] dark:text-[#fff3e5] sm:text-base">
                  {cms.t("identity.text", "أجزخانة تجمع مادتك، تركيزك، فريقك، ووقتك الهادئ في مساحة واحدة تعرف إيقاعك.")}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          className="ticker-shell border-y border-[#9b7b3d]/20 py-3.5 text-[#fff3e5]"
          aria-label="ميزات أجزخانة"
        >
          <div className="overflow-hidden whitespace-nowrap" dir="ltr">
            <div
              className="ticker-track inline-flex min-w-[200%] items-center gap-6"
              dir="rtl"
            >
              {[...tickerItems, ...tickerItems, ...tickerItems].map(
                (item, index) => (
                  <span
                    key={`${item}-${index}`}
                    className="ticker-item inline-flex items-center gap-3 text-sm font-semibold tracking-wide text-[#fff3e5] sm:text-base"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full border border-[#9b7b3d]/55 bg-[#9b7b3d]/10 text-[#9b7b3d] shadow-[0_0_18px_rgba(155,123,61,.16)]">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    {item}
                  </span>
                )
              )}
            </div>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto max-w-7xl px-5 py-20 sm:py-28 lg:px-8"
        >
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
            className="max-w-2xl"
          >
            <p className="text-sm font-bold tracking-[.16em] text-[#9b7b3d]">
              {cms.t("features.kicker", "المساحات التي تحتاجها")}
            </p>
            <h2 className="mt-3 font-display text-5xl leading-tight sm:text-6xl">
              {cms.t("features.title", "أجزخانة لا تجمع أدوات، بل تجمعك أنت.")}
            </h2>
            <p className="mt-5 text-lg leading-8 text-[#705466]">
              {cms.t("features.text", "كل مساحة لها دور بسيط، لكنها تعمل مع غيرها في يومك الحقيقي.")}
            </p>
          </motion.div>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
            className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {liveFeatures.map(({ title, text, icon: Icon, tone, path }) => (
              <motion.article
                key={title}
                variants={fadeUp}
                className="group min-h-[235px] rounded-[1.8rem] border border-[#371931]/10 bg-white/35 p-6 backdrop-blur-md transition duration-200 hover:-translate-y-1 hover:bg-white/55"
              >
                <div
                  className={`grid h-12 w-12 place-items-center rounded-2xl ${tone} text-[#371931]`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-7 font-display text-3xl">{title}</h3>
                <p className="mt-3 leading-7 text-[#705466]">{text}</p>
                <a
                  href={path}
                  className="mt-5 inline-flex items-center text-sm font-bold text-[#371931] transition hover:text-[#371931] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d] focus-visible:ring-offset-2"
                >
                  اعرف أكثر{" "}
                  <ArrowLeft className="mr-1 inline-block h-3.5 w-3.5 transition group-hover:-translate-x-1" />
                </a>
              </motion.article>
            ))}
          </motion.div>
        </section>

        <section
          id="today"
          className="relative overflow-hidden bg-[#371931] py-20 text-[#fff3e5] sm:py-28"
        >
          <div className="absolute left-0 top-0 h-64 w-64 rounded-full bg-[#705466]/35 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-[.72fr_1.28fr] lg:px-8">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUp}
              className="self-center"
            >
              <p className="text-sm font-bold tracking-[.16em] text-[#9b7b3d]">
                لوحة اليوم
              </p>
              <h2 className="mt-4 font-display text-5xl leading-tight sm:text-6xl">
                لا تسأل كثيرًا:
                <br />
                ماذا أفعل الآن؟
              </h2>
              <p className="mt-6 max-w-md text-lg leading-8 text-[#fff3e5]">
                تجمع لوحة اليوم ما يهمك في لحظة واحدة: الصلاة، الجلسة، المهام،
                والورد. ثم تقترح الخطوة التالية بلطف.
              </p>
              <button
                onClick={() =>
                  isAuthenticated ? setLocation("/today") : beginJourney()
                }
                className="mt-8 inline-flex items-center rounded-full border border-[#9b7b3d]/45 bg-[#fff3e5]/10 px-5 py-3 text-sm font-bold text-[#fff3e5] transition hover:-translate-y-0.5 hover:bg-[#fff3e5]/18 active:scale-[.98]"
              >
                ادخل لوحة اليوم <ArrowLeft className="mr-2 h-4 w-4" />
              </button>
              <div className="mt-8 grid gap-3 text-sm text-[#fff3e5]">
                {[
                  "الصلاة تضبط الإيقاع",
                  "الجلسة تضع هدفك في مكانه",
                  "المهام تُصبح أخف عند تقسيمها",
                  "الورد يبقى حاضرًا لا مؤجلًا",
                ].map(line => (
                  <div key={line} className="flex items-center gap-3">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#fff3e5]/12">
                      <Check className="h-3.5 w-3.5 text-[#9b7b3d]" />
                    </span>
                    {line}
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
              className="rounded-[2.2rem] border border-white/14 bg-white/9 p-3 shadow-[0_26px_80px_rgba(0,0,0,.22)] backdrop-blur-xl sm:p-5"
            >
              <div className="rounded-[1.7rem] bg-[#ead9dd] p-5 text-[#371931] sm:p-7">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm text-[#705466]">لوحة اليوم</p>
                    <h3 className="font-display text-4xl">الخميس، على مهلك</h3>
                  </div>
                  <div className="rounded-full bg-[#ead9dd] px-4 py-2 text-sm font-bold text-[#705466]">
                    <Compass className="ml-1 inline-block h-4 w-4" /> القاهرة
                  </div>
                </div>
                <div className="mt-7 grid gap-4 md:grid-cols-[1.05fr_.95fr]">
                  <div className="rounded-3xl bg-[#371931] p-6 text-[#fff3e5]">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-[#9b7b3d]">الآن</p>
                        <p className="mt-2 font-display text-4xl">جلسة هادئة</p>
                      </div>
                      <button
                        onClick={() => setFocusStarted(started => !started)}
                        className="grid h-12 w-12 place-items-center rounded-full bg-[#fff3e5] text-[#371931] transition hover:scale-105 active:scale-95"
                        aria-label="بدء جلسة التركيز"
                      >
                        <Play className="h-5 w-5 fill-current" />
                      </button>
                    </div>
                    <div className="mt-8 flex items-end justify-between">
                      <p className="text-2xl font-bold">
                        {focusStarted ? "٥٠:٠٠" : "جاهزة للبدء"}
                      </p>
                      <span className="text-sm text-[#fff3e5]">
                        تلخيص محاضرة ٣
                      </span>
                    </div>
                  </div>
                  <div className="grid gap-3">
                    {[
                      {
                        title: "الصلاة",
                        value: "الظهر · ١٢:٠٥",
                        icon: MoonStar,
                      },
                      { title: "المهام", value: "٣ مهام خفيفة", icon: Check },
                      {
                        title: "الورد",
                        value: "صفحتان متبقيتان",
                        icon: BookOpen,
                      },
                    ].map(({ title, value, icon: Icon }) => (
                      <button
                        onClick={() => setActiveMiniCard(title)}
                        key={title}
                        className={`flex items-center justify-between rounded-2xl border p-4 text-right transition ${activeMiniCard === title ? "border-[#705466] bg-[#ead9dd]" : "border-[#371931]/9 bg-white"}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#ead9dd]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="font-bold">{title}</p>
                            <p className="text-xs text-[#705466]">{value}</p>
                          </div>
                        </div>
                        <ChevronDown className="h-4 w-4 text-[#705466]" />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#371931]/8 bg-white p-4">
                    <p className="text-xs text-[#705466]">إنجاز اليوم</p>
                    <p className="mt-1 text-2xl font-bold">٦٨٪</p>
                  </div>
                  <div className="rounded-2xl border border-[#371931]/8 bg-white p-4">
                    <p className="text-xs text-[#705466]">تركيز هذا الأسبوع</p>
                    <p className="mt-1 text-2xl font-bold">١٢س ٣٠د</p>
                  </div>
                  <div className="rounded-2xl border border-[#371931]/8 bg-white p-4">
                    <p className="text-xs text-[#705466]">رعاية نفسك</p>
                    <p className="mt-1 text-2xl font-bold">٢/٣</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section
          id="ritual"
          className="mx-auto max-w-7xl px-5 py-20 sm:py-28 lg:px-8"
        >
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
            className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end"
          >
            <div>
              <p className="text-sm font-bold tracking-[.16em] text-[#9b7b3d]">
                أربعة أركان ليومك
              </p>
              <h2 className="mt-3 font-display text-5xl leading-tight sm:text-6xl">
                كل ما تحتاجه،
                <br />
                بلمسة أهدأ.
              </h2>
            </div>
            <p className="max-w-sm text-lg leading-8 text-[#705466]">
              من مكتبك إلى وردك، ومن استراحتك إلى الدرس الذي تحبه.
            </p>
          </motion.div>
          <div className="mt-12 grid auto-rows-[255px] gap-4 md:grid-cols-3 md:auto-rows-[280px]">
            {mainSections.map((section, index) => (
              <motion.article
                role="link"
                tabIndex={0}
                onClick={() => setLocation(section.path)}
                onKeyDown={event => {
                  if (event.key === "Enter" || event.key === " ")
                    setLocation(section.path);
                }}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: index * 0.06, duration: 0.45 }}
                key={section.title}
                className={`group relative cursor-pointer overflow-hidden rounded-[2rem] outline-none ring-offset-4 transition focus-visible:ring-2 focus-visible:ring-[#9b7b3d] ${section.className}`}
              >
                <img
                  src={section.image}
                  alt={section.title}
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#371931]/90 via-[#371931]/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-[#fff3e5]">
                  <p className="text-sm text-[#9b7b3d]">{section.subtitle}</p>
                  <h3 className="mt-1 font-display text-4xl">
                    {section.title}
                  </h3>
                  <span className="mt-4 inline-block rounded-full border border-white/35 bg-white/10 px-3 py-1.5 text-xs font-bold backdrop-blur">
                    اكتشف المساحة{" "}
                    <ArrowLeft className="mr-1 inline-block h-3.5 w-3.5" />
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-12 sm:pb-16 lg:px-8">
          <a
            href="https://t.me/Ajzak7hana"
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col gap-5 rounded-[2rem] border border-[#5b334f]/20 bg-[#ead9dd]/70 p-6 text-right shadow-[0_18px_50px_rgba(74,124,121,.08)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#9b7b3d] sm:flex-row sm:items-center sm:justify-between sm:p-8"
          >
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#5b334f] text-white shadow-lg">
                <Send className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#9b7b3d]">
                  مجتمع أجزخانة
                </p>
                <h2 className="mt-1 font-display text-3xl text-[#371931]">
                  نحاول معًا، خطوة بخطوة.
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#9b7b3d]">
                  انضم إلى مجتمعنا على Telegram لمحتوى هادئ، تذكيرات لطيفة،
                  وتجارب طلابية حقيقية.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center justify-center rounded-full bg-[#9b7b3d] px-5 py-3 text-sm font-bold text-white transition group-hover:bg-[#371931]">
              انضم للمجتمع
            </span>
          </a>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-20 sm:pb-28 lg:px-8">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-[#ead9dd] px-6 py-12 sm:px-12 lg:px-16">
            <div className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#705466]/35 blur-3xl" />
            <div className="relative grid gap-8 lg:grid-cols-[1.2fr_.8fr] lg:items-center">
              <div>
                <p className="text-sm font-bold tracking-[.15em] text-[#705466]">
                  إيقاعك الخاص
                </p>
                <h2 className="mt-4 font-display text-5xl leading-tight text-[#371931] sm:text-6xl">
                  التذكير ليس ضغطًا،
                  <br />
                  بل مساحة تتذكر فيها نفسك.
                </h2>
                <p className="mt-5 max-w-2xl text-lg leading-8 text-[#705466]">
                  اختَر موعد جلسة تركيزك، ووقت التذكير المناسب قبل الصلاة.
                  أجزخانة تحفظ تفضيلاتك أنت فقط، ثم تساعدك أن تكون حاضرًا في
                  الوقت الذي اخترته.
                </p>
              </div>
              <div className="rounded-[1.8rem] border border-white/55 bg-white/48 p-6 backdrop-blur-xl">
                <BellRing className="h-7 w-7 text-[#705466]" />
                <h3 className="mt-5 font-display text-3xl">
                  إعداداتك هي القرار
                </h3>
                <div className="mt-5 space-y-3 text-sm text-[#705466]">
                  <div className="flex items-center justify-between rounded-xl bg-white/55 p-3">
                    <span>جلسة تركيز مسائية</span>
                    <span className="font-bold text-[#371931]">٦:٣٠ م</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/55 p-3">
                    <span>تذكير قبل الصلاة</span>
                    <span className="font-bold text-[#371931]">١٠ دقائق</span>
                  </div>
                </div>
                <button
                  onClick={() =>
                    isAuthenticated ? setSettingsOpen(true) : beginJourney()
                  }
                  className="mt-6 w-full rounded-full bg-[#371931] py-3 font-bold text-[#fff3e5] transition active:scale-[.97]"
                >
                  اضبط يومك بنفسك
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <section id="pricing" className="relative z-10 mx-auto max-w-7xl px-5 pb-16 lg:px-8">
        <div className="overflow-hidden rounded-[2.4rem] bg-[#371931] px-7 py-10 text-[#fff3e5] sm:px-12">
          <p className="text-sm font-bold text-[#9b7b3d]">{cms.t("pricing.kicker", "الرفقة ليست رفاهية… لكنها تستحق بابًا")}</p>
          <h2 className="mt-3 max-w-3xl font-display text-4xl leading-tight sm:text-5xl">{cms.t("pricing.title", "يومك مجاني. الغرفة لمن اختار أن لا يذاكر وحده.")}</h2>
          <p className="mt-4 max-w-2xl leading-8 text-[#ead9dd]">
            {cms.t("pricing.text", "فردي من أربعين جنيهًا في الشهر. دائرة حتى خمسة بمائة وثمانين. حتى نوفمبر الغرف مفتوحة للجميع كرمًا.")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <span className="rounded-full bg-white/10 px-4 py-2 text-sm">40 ج للفرد / شهر</span>
            <span className="rounded-full bg-white/10 px-4 py-2 text-sm">180 ج للدائرة / شهر</span>
            <span className="rounded-full bg-[#9b7b3d] px-4 py-2 text-sm font-bold text-[#371931]">منحة أجزخانة إن لزم الأمر</span>
          </div>
          <button type="button" onClick={() => setLocation("/pricing")} className="mt-8 rounded-full bg-[#fff3e5] px-6 py-3 text-sm font-bold text-[#371931]">
            {cms.t("pricing.cta", "اقرأ الباقات بهدوء")}
          </button>
        </div>
      </section>

      <footer id="footer" className="relative z-10 bg-[#371931] text-[#fff3e5]">
        <div className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
          <div className="grid gap-12 md:grid-cols-[1.1fr_.9fr_.9fr_.9fr]">
            <div>
              <picture className="site-logo-wrap block h-24 w-56">
                <img
                  src={logoLightUrl}
                  alt="شعار أجزخانة"
                  className="site-logo logo-light h-full w-full object-contain object-right brightness-0 invert"
                />
                <img
                  src={logoDarkUrl}
                  alt="شعار أجزخانة"
                  className="site-logo logo-dark hidden h-full w-full object-contain object-right"
                />
              </picture>
              <p className="mt-5 max-w-xs leading-8 text-[#9b7b3d]">
              {cms.t("footer.blurb", "منصة عربية تجعل الإنتاجية أقرب، والمذاكرة أهدأ، والعبادة جزءًا طبيعيًا من يومك. الغرف للرفقة، ويومك يبقى لك.")}
            </p>
            </div>
            <div>
              <h3 className="font-display text-2xl">المساحات</h3>
              <ul className="mt-4 space-y-3 text-sm text-[#9b7b3d]">
                <li>مذاكرتي</li>
                <li>راحتي</li>
                <li>عبادتي</li>
                <li>علمي الشرعي</li>
              </ul>
            </div>
            <div>
              <h3 className="font-display text-2xl">تجربتك</h3>
              <ul className="mt-4 space-y-3 text-sm text-[#9b7b3d]">
                <li>التايمر</li>
                <li>لوحة اليوم</li>
                <li>غرف الرفقة</li>
                <li>مكتبتي</li>
                <li>عجلة الراحة</li>
              </ul>
            </div>
            <div>
              <h3 className="font-display text-2xl">تواصل معنا</h3>
              <p className="mt-4 text-sm leading-7 text-[#9b7b3d]">
                {cms.t("footer.contact", "نسعد بتواصلك إلى أن تكتمل حسابات أجزخانة الرسمية.")}
              </p>
              <a
                href="https://t.me/Ajzak7hana"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-[#5b334f]/40 bg-[#5b334f]/20 px-4 py-3 text-sm font-bold text-[#ead9dd] transition hover:bg-[#5b334f]/35"
              >
                <Send className="h-4 w-4" /> مجتمع Telegram
              </a>
              <a
                href={supportContact.telUrl}
                dir="ltr"
                aria-label={`اتصل بأجزخانة على ${supportContact.displayPhone}`}
                className="mt-5 inline-flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-[#fff3e5] backdrop-blur-sm transition hover:bg-white/16 active:scale-[.98]"
              >
                <PhoneCall className="h-4 w-4 text-[#9b7b3d]" />
                <span>{supportContact.displayPhone}</span>
              </a>
            </div>
          </div>
          <div className="mt-14 flex flex-col gap-3 border-t border-white/12 pt-6 text-xs text-[#fff3e5] sm:flex-row sm:items-center sm:justify-between">
            <span>
              © ٢٠٢٦ أجزخانة · جميع الحقوق محفوظة · تطوير المهندس عبدالعليم
              أحمد مِنا
            </span>
          </div>
        </div>
      </footer>
      <WelcomeDialog open={welcomeOpen} onDismiss={dismissWelcome} />
      <PersonalSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        isAuthenticated={isAuthenticated}
      />
      <ReminderListener isAuthenticated={isAuthenticated} />
    </div>
  );
}

function WelcomeDialog({
  open,
  onDismiss,
}: {
  open: boolean;
  onDismiss: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (!next) onDismiss();
      }}
    >
      <DialogContent
        dir="rtl"
        className="max-w-2xl overflow-hidden border-[#371931]/15 bg-[#ead9dd] p-0 text-right shadow-[0_30px_100px_rgba(55,25,49,.34)]"
      >
        <DialogTitle className="sr-only">رسالة أجزخانة الترحيبية</DialogTitle>
        <DialogDescription className="sr-only">
          رسالة تعريفية عن أجزخانة وخطوتك الأولى لتنظيم يومك.
        </DialogDescription>
        <div className="relative overflow-hidden bg-[#371931] px-6 py-8 text-[#fff3e5] sm:px-10 sm:py-10">
          <div className="absolute -left-16 -top-20 h-56 w-56 rounded-full bg-[#705466]/40 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="flex min-h-16 w-48 items-center justify-center rounded-2xl border border-[#9b7b3d]/45 bg-[#fff3e5]/10 px-4 py-3 shadow-[0_10px_24px_rgba(0,0,0,.18)]">
              <img
                src={welcomeWordmarkUrl}
                alt="شعار أجزخانة"
                className="h-auto max-h-12 w-full object-contain"
              />
            </div>
            <p className="sr-only">أهلًا بك في أجزخانة</p>
          </div>
          <p className="relative mt-7 text-lg font-bold leading-9 text-[#fff3e5]">
            لسنا أهلَ الكمال، ولا نزعم أنّنا بلغنا من أنفسنا الغاية؛ ولكنّا قومٌ
            نحاول.
          </p>
        </div>
        <div className="px-6 py-7 sm:px-10 sm:py-8">
          <p className="text-base leading-8 text-[#371931]">
            نحاول أن نغلب في أنفسنا كسلًا، وفي أيامنا تشتّتًا، وفي أوقاتنا ما
            يسرقها منّا بغير حق. نحاول أن نعمل حين تثقل علينا البداية، وأن نُتمّ
            ما بدأناه، وأن نجعل من كل يومٍ خطوةً، وإن كانت صغيرة، في الطريق الذي
            نريد.
          </p>
          <p className="mt-5 text-base leading-8 text-[#371931]">
            وهذه المساحة ليست لمن وصل، وإنما لمن أراد أن يصل. نقرأ، ونتعلّم،
            ونجرب، ونتعثر، ثم ننهض ونحاول من جديد. الغرف تُفتح للرفقة، ويومك
            يبقى مجانيًا كما هو.
          </p>
          <blockquote className="mt-6 rounded-2xl border-r-4 border-[#9b7b3d] bg-[#ead9dd] px-5 py-4 font-display text-2xl leading-10 text-[#371931]">
            أجزخانة؛ جرعةٌ تعينك على أن تُنجز أكثر، كل يوم.
          </blockquote>
          <motion.a
            href="https://t.me/Ajzak7hana"
            target="_blank"
            rel="noreferrer"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: 0.18,
              duration: 0.42,
              ease: [0.23, 1, 0.32, 1],
            }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="group mt-5 flex items-center gap-3 rounded-2xl border border-[#9b7b3d]/35 bg-[#fff3e5] px-4 py-3 text-sm font-bold text-[#371931] shadow-[0_8px_20px_rgba(55,25,49,.08)] transition-colors hover:border-[#9b7b3d]/70 hover:bg-[#ead9dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d] focus-visible:ring-offset-2"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#371931] text-[#9b7b3d] transition-transform duration-200 group-hover:rotate-6">
              <Send className="h-4 w-4" />
            </span>
            <span>انضم إلى مجتمع أجزخانة على Telegram</span>
          </motion.a>
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              onClick={onDismiss}
              className="rounded-full border border-[#371931]/25 bg-[#fff3e5] px-5 py-3 text-sm font-bold text-[#371931] transition hover:-translate-y-0.5 hover:border-[#9b7b3d]/55 hover:bg-[#ead9dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d] active:scale-[.98]"
            >
              تخطي الرسالة
            </button>
            <button
              onClick={onDismiss}
              className="rounded-full bg-[#371931] px-6 py-3 text-sm font-bold text-[#fff3e5] shadow-[0_12px_28px_rgba(55,25,49,.18)] transition hover:-translate-y-0.5 hover:bg-[#5b334f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d] active:scale-[.98]"
            >
              لنبدأ بمحاولة صغيرة{" "}
              <ArrowLeft className="mr-2 inline-block h-4 w-4 text-[#9b7b3d]" />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PersonalSettingsDialog({
  open,
  onOpenChange,
  isAuthenticated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAuthenticated: boolean;
}) {
  const profileQuery = trpc.profile.getAcademic.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const notificationQuery = trpc.notifications.get.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const utils = trpc.useUtils();
  const saveAcademic = trpc.profile.saveAcademic.useMutation({
    onSuccess: () => utils.profile.getAcademic.invalidate(),
  });
  const saveNotifications = trpc.notifications.save.useMutation({
    onSuccess: () => utils.notifications.get.invalidate(),
  });
  const syncSchedule = trpc.notifications.syncSchedule.useMutation({
    onSuccess: () => {
      utils.notifications.get.invalidate();
      utils.notifications.pending.invalidate();
    },
  });
  const [college, setCollege] = useState("");
  const [department, setDepartment] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [semester, setSemester] = useState("");
  const [focusEnabled, setFocusEnabled] = useState(false);
  const [focusTime, setFocusTime] = useState("18:30");
  const [prayerEnabled, setPrayerEnabled] = useState(false);
  const [prayerMinutesBefore, setPrayerMinutesBefore] = useState(10);
  const [locationCity, setLocationCity] = useState("");
  const [locationCountry, setLocationCountry] = useState("");
  const [timezone, setTimezone] = useState("Africa/Cairo");

  useEffect(() => {
    if (!profileQuery.data) return;
    setCollege(profileQuery.data.college);
    setDepartment(profileQuery.data.department);
    setAcademicYear(profileQuery.data.academicYear);
    setSemester(profileQuery.data.semester);
  }, [profileQuery.data]);

  useEffect(() => {
    if (!notificationQuery.data) return;
    setFocusEnabled(notificationQuery.data.focusEnabled);
    setFocusTime(notificationQuery.data.focusTime ?? "18:30");
    setPrayerEnabled(notificationQuery.data.prayerEnabled);
    setPrayerMinutesBefore(notificationQuery.data.prayerMinutesBefore);
    setLocationCity(notificationQuery.data.locationCity ?? "");
    setLocationCountry(notificationQuery.data.locationCountry ?? "");
    setTimezone(notificationQuery.data.timezone);
  }, [notificationQuery.data]);

  const saveSettings = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !college.trim() ||
      !department.trim() ||
      !academicYear.trim() ||
      !semester.trim()
    ) {
      toast.error("اكتمل لنا تفاصيلك الأكاديمية أولًا.");
      return;
    }
    if (prayerEnabled && (!locationCity.trim() || !locationCountry.trim())) {
      toast.error("أضف المدينة والدولة لتُحسب مواقيت الصلاة بدقة.");
      return;
    }
    try {
      await Promise.all([
        saveAcademic.mutateAsync({
          college,
          department,
          academicYear,
          semester,
        }),
        saveNotifications.mutateAsync({
          focusEnabled,
          focusTime: focusEnabled ? focusTime : null,
          prayerEnabled,
          prayerMinutesBefore,
          locationCity: prayerEnabled ? locationCity : null,
          locationCountry: prayerEnabled ? locationCountry : null,
          timezone,
        }),
      ]);
      const schedule = await syncSchedule.mutateAsync();
      if (
        (focusEnabled || prayerEnabled) &&
        "Notification" in window &&
        Notification.permission === "default"
      ) {
        await Notification.requestPermission();
      }
      toast.success(
        schedule.pendingDeployment
          ? "حفظنا إعداداتك. التذكيرات الخلفية تُفعّل عند نشر المنصة."
          : "حفظنا إعداداتك الشخصية وربطنا تذكيراتك."
      );
      onOpenChange(false);
    } catch {
      toast.error("تعذر حفظ التفضيلات الآن. جرّب مرة أخرى.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] max-w-2xl overflow-y-auto border-[#371931]/15 bg-[#ead9dd] p-0 text-right shadow-[0_28px_90px_rgba(55,25,49,.3)]"
        dir="rtl"
      >
        <form onSubmit={saveSettings}>
          <DialogHeader className="border-b border-[#371931]/10 bg-[#371931] px-6 py-6 text-right sm:text-right">
            <DialogTitle className="font-display text-3xl text-[#fff3e5]">
              إعداداتك الشخصية
            </DialogTitle>
            <DialogDescription className="mt-2 text-[#9b7b3d]">
              هذه البيانات تخصك وحدك، وتُستخدم لضبط يومك وتذكيراتك.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-7 px-6 py-7">
            <section>
              <div className="mb-4 flex items-center gap-2">
                <Brain className="h-4 w-4 text-[#705466]" />
                <h3 className="font-display text-2xl">ملفك الأكاديمي</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="الكلية"
                  value={college}
                  onChange={setCollege}
                  placeholder="مثال: كلية الطب"
                />
                <Field
                  label="القسم"
                  value={department}
                  onChange={setDepartment}
                  placeholder="مثال: الطب البشري"
                />
                <Field
                  label="السنة"
                  value={academicYear}
                  onChange={setAcademicYear}
                  placeholder="مثال: السنة الثالثة"
                />
                <Field
                  label="الفصل"
                  value={semester}
                  onChange={setSemester}
                  placeholder="مثال: الفصل الثاني"
                />
              </div>
            </section>
            <section className="border-t border-[#371931]/10 pt-6">
              <div className="mb-4 flex items-center gap-2">
                <BellRing className="h-4 w-4 text-[#705466]" />
                <h3 className="font-display text-2xl">تنبيهاتك الخاصة</h3>
              </div>
              {/* FR-NTF-03. Preferences save, but /api/scheduled/reminders
                  returns 501 and no delivery mechanism exists inside
                  NFR-CST-01, so nothing fires. Saying so here is the whole
                  fix: a toggle that looks live and silently does nothing is
                  worse than no toggle at all. */}
              <div
                role="note"
                className="mb-4 rounded-2xl border border-amber-400/60 bg-amber-50 px-4 py-3 text-sm leading-7 text-amber-900 dark:border-amber-300/30 dark:bg-amber-400/10 dark:text-amber-100"
              >
                <p className="font-bold">⏳ التنبيهات قيد التطوير — لن تتلقى إشعارات حتى إشعار آخر.</p>
                <p className="mt-1 text-xs leading-6">
                  اضبط تفضيلاتك الآن؛ تُحفظ على حسابك وتعمل فور تفعيل التنبيهات.
                </p>
              </div>
              <div className="space-y-3">
                {/* Still visible and still saved, so a student can set a
                    preference today — dimmed so it does not read as live. */}
                <div className="pointer-events-none space-y-3 opacity-60" aria-disabled="true">
                <ToggleRow
                  checked={focusEnabled}
                  onChange={setFocusEnabled}
                  title="ذكّرني بجلسة تركيز"
                  description="يُحفظ الموعد الذي تختاره لتستخدمه التذكيرات عند تفعيلها."
                />
                {focusEnabled && (
                  <label className="block rounded-2xl border border-[#371931]/10 bg-white/50 p-4 text-sm font-semibold">
                    موعد جلسة التركيز
                    <input
                      type="time"
                      value={focusTime}
                      onChange={event => setFocusTime(event.target.value)}
                      className="mt-2 block w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-[#371931] outline-none focus:border-[#705466]"
                    />
                  </label>
                )}
                <ToggleRow
                  checked={prayerEnabled}
                  onChange={setPrayerEnabled}
                  title="ذكّرني قبل الصلاة"
                  description="يستخدم التطبيق مدينتك وإعداداتك لاحقًا لإرسال تذكير هادئ قبل وقت الصلاة."
                />
                {prayerEnabled && (
                  <div className="grid gap-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field
                        label="المدينة"
                        value={locationCity}
                        onChange={setLocationCity}
                        placeholder="مثال: Cairo"
                      />
                      <Field
                        label="الدولة"
                        value={locationCountry}
                        onChange={setLocationCountry}
                        placeholder="مثال: Egypt"
                      />
                    </div>
                    <label className="block rounded-2xl border border-[#371931]/10 bg-white/50 p-4 text-sm font-semibold">
                      قبل الصلاة بـ
                      <select
                        value={prayerMinutesBefore}
                        onChange={event =>
                          setPrayerMinutesBefore(Number(event.target.value))
                        }
                        className="mt-2 block w-full rounded-xl border border-[#371931]/12 bg-[#ead9dd] px-3 py-2 text-[#371931] outline-none focus:border-[#705466]"
                      >
                        <option value={5}>٥ دقائق</option>
                        <option value={10}>١٠ دقائق</option>
                        <option value={15}>١٥ دقيقة</option>
                        <option value={20}>٢٠ دقيقة</option>
                        <option value={30}>٣٠ دقيقة</option>
                      </select>
                    </label>
                  </div>
                )}
                </div>
                {/* Outside the dimmed block on purpose: the timezone sets
                    the day boundary for the streak, the weekly report and
                    prayer times, so it is live whatever reminders do. */}
                <label className="block text-sm font-semibold">
                  المنطقة الزمنية
                  <input
                    value={timezone}
                    onChange={event => setTimezone(event.target.value)}
                    className="mt-2 block w-full rounded-xl border border-[#371931]/12 bg-white/50 px-3 py-2 text-[#371931] outline-none focus:border-[#705466]"
                  />
                </label>
              </div>
              <p className="mt-3 text-xs leading-6 text-[#705466]">
                التذكيرات التي تعمل خارج فتح الصفحة تحتاج خدمة إشعارات مدفوعة،
                وهي خارج نطاقنا حاليًا. ما تضبطه هنا محفوظ وجاهز.
              </p>
            </section>
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-[#371931]/10 px-6 py-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-full px-5 py-3 text-sm font-bold text-[#705466]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={
                saveAcademic.isPending ||
                saveNotifications.isPending ||
                syncSchedule.isPending
              }
              className="rounded-full bg-[#371931] px-6 py-3 text-sm font-bold text-[#fff3e5] transition disabled:opacity-60"
            >
              {saveAcademic.isPending ||
              saveNotifications.isPending ||
              syncSchedule.isPending
                ? "جارٍ الحفظ…"
                : "حفظ إعداداتي"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-2 block w-full rounded-xl border border-[#371931]/12 bg-white/50 px-3 py-2.5 text-[#371931] placeholder:text-[#705466] outline-none focus:border-[#705466]"
      />
    </label>
  );
}

function ToggleRow({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[#371931]/10 bg-white/50 p-4">
      <span>
        <span className="block text-sm font-bold">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-[#705466]">
          {description}
        </span>
      </span>
      <span
        className={`relative mt-1 h-6 w-11 rounded-full transition ${checked ? "bg-[#371931]" : "bg-[#fff3e5]"}`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={event => onChange(event.target.checked)}
          className="peer sr-only"
        />
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-[#fff3e5] shadow-sm transition ${checked ? "right-6" : "right-1"}`}
        />
      </span>
    </label>
  );
}

function ReminderListener({ isAuthenticated }: { isAuthenticated: boolean }) {
  const seen = useRef(new Set<number>());
  const pending = trpc.notifications.pending.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });
  const markSeen = trpc.notifications.markSeen.useMutation();

  useEffect(() => {
    pending.data?.forEach(event => {
      if (seen.current.has(event.id)) return;
      seen.current.add(event.id);
      toast(event.title, { description: event.content, duration: 9000 });
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(event.title, { body: event.content });
      }
      markSeen.mutate({ id: event.id });
    });
  }, [pending.data, markSeen]);

  return null;
}
