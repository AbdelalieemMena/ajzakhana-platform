import React, { lazy, Suspense, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  BookMarked,
  Brain,
  Check,
  ChevronDown,
  Coffee,
  Compass,
  Library,
  MoonStar,
  Play,
  Send,
  Sparkles,
  TimerReset,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { brandLogos } from "@/lib/brandAssets";
import { useCmsPage } from "@/hooks/useCmsPage";
import { FloatingTools } from "@/components/FloatingTools";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { Picture } from "@/components/Picture";
import { Calligraphy } from "@/components/Calligraphy";
import { PaperSheet, Scribble, StickyNote } from "@/components/landing/Paper";
import { ArcBand } from "@/components/landing/ArcBand";
import { readStorage, writeStorage } from "@/lib/safeStorage";
import { showSystemNotification, useAnnounceEvents } from "@/hooks/useAnnounceEvents";
import {
  DEFAULT_SAAS_PLANS,
  ORG_SEAT_LIMIT,
  ROOMS_PAID_STARTS_AT_ISO,
  organizationPerSeatCents,
  organizationSeatSavingsPercent,
} from "@shared/saasPlans";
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

const welcomeWordmarkUrl = brandLogos.wordmarkDark;
const studentIdentityImage = "/images/ajzakhana-university-students.png";
const images = {
  study: "/images/ajzakhana-study.jpg",
  rest: "/images/ajzakhana-rest.jpg",
  worship: "/images/ajzakhana-worship.jpg",
  ilm: "/images/ajzakhana-ilm.jpg",
  library: "/images/splash-books.jpg",
  timer: "/images/ajzakhana-timer.jpg",
  // Pexels 34213081: a to-do list being planned on a tablet.
  rooms: "/images/ajzakhana-rooms-plan.jpg",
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

type Feature = {
  key: "study" | "rest" | "worship" | "ilm" | "library" | "timer" | "rooms";
  title: string;
  text: string;
  icon: typeof BookOpen;
  path: string;
  image?: string;
  // Framing for the image inside the tile, when the default centre crop
  // hides the subject.
  imageClass?: string;
  paid?: boolean;
  // Bento placement. `order` puts the tiles in reading order on every
  // breakpoint; on lg the grid is four columns and three rows.
  layout: string;
};

const features: Feature[] = [
  {
    key: "study",
    title: "مذاكرتي",
    text: "موادك، محاضراتك، ومهامك في خطّة واضحة لا تترك شيئًا للصدفة.",
    icon: BookOpen,
    path: "/subjects",
    image: images.study,
    layout: "order-1 sm:col-span-2 lg:row-span-2",
  },
  {
    key: "rest",
    title: "راحتي",
    text: "استراحة مقصودة، قائمة خفيفة، وعجلة لطيفة تعرف متى تمنحك نفسًا.",
    icon: Coffee,
    path: "/space",
    image: images.rest,
    layout: "order-6",
  },
  {
    key: "worship",
    title: "عبادتي",
    text: "وردك، صلاتك وأذكارك في روتين هادئ يحترم خصوصيتك وإيقاع يومك.",
    icon: MoonStar,
    path: "/today#worship-section",
    image: images.worship,
    layout: "order-3",
  },
  {
    key: "ilm",
    title: "علمي الشرعي",
    text: "مسارات تعلّم، دروس وملاحظات تحفظ أثر ما تقرأه وتراجعه.",
    icon: BookMarked,
    path: "/today#hisn-muslim-section",
    image: images.ilm,
    layout: "order-4",
  },
  {
    key: "library",
    title: "مكتبتي",
    text: "روابطك، بودكاستك ومفضلاتك في مكتبة شخصية سهلة الرجوع.",
    icon: Library,
    path: "/space#canvas-section",
    image: images.library,
    layout: "order-7 sm:col-span-2",
  },
  {
    key: "timer",
    title: "التايمر",
    text: "جلسات تركيز مرنة، صوت بداية ونهاية، وسجل صادق لما أنجزت.",
    icon: TimerReset,
    path: "/today#focus-timer",
    image: images.timer,
    imageClass: "object-[center_20%]",
    layout: "order-5",
  },
  {
    key: "rooms",
    title: "غرف الرفقة",
    text: "هدف واحد، مؤقت مشترك، ورفاق لا يتركونك في منتصف المسألة.",
    icon: Users,
    path: "/rooms",
    image: images.rooms,
    imageClass: "object-[center_40%]",
    paid: true,
    layout: "order-2 sm:col-span-2",
  },
];

type LiveFeature = Feature & { hidden: boolean };

const planPrice = (slug: (typeof DEFAULT_SAAS_PLANS)[number]["slug"]) =>
  DEFAULT_SAAS_PLANS.find(plan => plan.slug === slug)!;
const soloMonthly = planPrice("individual-monthly").priceCents / 100;
const soloYearly = planPrice("individual-yearly").priceCents / 100;
const circleMonthly = planPrice("org-monthly").priceCents / 100;
const circleSeat = organizationPerSeatCents(planPrice("org-monthly")) / 100;
const seatSavings = organizationSeatSavingsPercent();

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0 },
};

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [focusStarted, setFocusStarted] = useState(false);
  const [activeMiniCard, setActiveMiniCard] = useState("الصلاة");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [, setLocation] = useLocation();
  const cms = useCmsPage("home");
  const roomsStillFree = Date.now() < Date.parse(ROOMS_PAID_STARTS_AT_ISO);
  const liveFeatures: LiveFeature[] = features
    .map(feature => ({
      ...feature,
      title: cms.t(`feature.${feature.key}.title`, feature.title),
      text: cms.t(`feature.${feature.key}.text`, feature.text),
      hidden: !cms.show(`feature.${feature.key}.title`),
    }))
    .filter(feature => !feature.hidden);

  useEffect(() => {
    if (readStorage("ajzakhana-welcome-seen") !== "1")
      setWelcomeOpen(true);
  }, []);

  const dismissWelcome = () => {
    writeStorage("ajzakhana-welcome-seen", "1");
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
      className="home-page min-h-screen overflow-x-clip bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]"
      dir="rtl"
    >
      <div aria-hidden className="home-glow pointer-events-none fixed inset-0 -z-0" />

      <SiteHeader t={cms.t} onHome onBegin={beginJourney} />

      <main id="top" className="relative z-10 pt-[96px]">
        <section
          aria-labelledby="hero-title"
          className="relative isolate overflow-hidden"
        >
          <Calligraphy variant="hero" drift={50} />
          <FloatingTools />
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-14 sm:pb-24 sm:pt-20 lg:grid-cols-[1.08fr_.92fr] lg:gap-12 lg:px-8">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
              className="relative"
            >
              <motion.div
                variants={fadeUp}
                className="hero-eyebrow inline-flex items-center gap-2 rounded-full border border-[#9b7b3d]/35 bg-[#fff3e5]/70 px-4 py-2 text-sm font-bold text-[#5b334f] backdrop-blur-sm dark:border-[#e7c291]/30 dark:bg-white/10 dark:text-[#fff3e5]"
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
                <span className="hero-title-accent mt-1 block text-[#9b7b3d] dark:text-[#e7c291]">
                  {cms.t("hero.titleAccent", "حين يكون لك.")}
                </span>
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="hero-supporting-copy mt-5 max-w-[31rem] text-base leading-8 text-[#705466] dark:text-[#fff3e5] sm:text-lg sm:leading-9"
              >
                {cms.t(
                  "hero.support",
                  "مذاكرتك وصلاتك وراحتك في مساحة واحدة تعرف إيقاعك. ابدأ جلسة تركيز في ثانية، واعرف موعد الصلاة قبل أن يفوتك، وذاكر مع دفعتك في غرفة لها مؤقت وهدف."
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
                <button onClick={beginJourney} className="btn btn-primary">
                  {cms.t("hero.cta", "ابدأ يومك مجانًا")}
                  <span className="btn-icon bg-[#fff3e5]!">
                    <img
                      src={brandLogos.faviconLight}
                      alt=""
                      className="h-6 w-6 object-contain"
                    />
                  </span>
                </button>
                <button
                  onClick={() =>
                    document
                      .getElementById("pricing")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="btn btn-secondary"
                >
                  {cms.t("hero.roomsCta", "ذاكر مع دفعتك")}
                  <span className="btn-icon">
                    <Users className="h-4 w-4" />
                  </span>
                </button>
                <button
                  onClick={() =>
                    isAuthenticated
                      ? setLocation("/today")
                      : document
                          .getElementById("today")
                          ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="btn-link"
                >
                  {isAuthenticated ? "افتح لوحة اليوم" : cms.t("hero.preview", "شاهد يومك")}
                  <ChevronDown className="h-4 w-4" />
                </button>
              </motion.div>
              <motion.div
                variants={fadeUp}
                className="hero-benefits mt-10 flex flex-wrap gap-6 text-sm text-[#705466] dark:text-[#fff3e5]"
              >
                <span className="flex items-center gap-2">
                  <Check className="hero-benefit-icon h-4 w-4 text-[#9b7b3d]" /> {cms.t("hero.benefit1", "مجاني للأبد")}
                </span>
                <span className="flex items-center gap-2">
                  <Check className="hero-benefit-icon h-4 w-4 text-[#9b7b3d]" /> {cms.t("hero.benefit2", "خصوصيتك أولًا")}
                </span>
                <span className="flex items-center gap-2">
                  <Check className="hero-benefit-icon h-4 w-4 text-[#9b7b3d]" /> {cms.t("hero.benefit3", "يعمل بلا إنترنت")}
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
          className="ticker-shell relative z-10 -mx-[2%] w-[104%] -rotate-[1.2deg] border-y border-[#9b7b3d]/20 py-3.5 text-[#fff3e5] shadow-[0_18px_40px_rgba(55,25,49,.18)]"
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

        <ArcBand tone="rose" top="dip" bottom="dip" className="mt-4">
        <section
          id="features"
          className="relative isolate mx-auto max-w-7xl px-5 py-6 sm:py-10 lg:px-8"
        >
          <Calligraphy variant="header" drift={30} />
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
            <p className="mt-5 text-lg leading-8 text-[#705466] dark:text-[#fff3e5]/80">
              {cms.t("features.text", "كل مساحة لها دور بسيط، لكنها تعمل مع غيرها في يومك الحقيقي.")}
            </p>
          </motion.div>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
            className="mt-12 grid auto-rows-[minmax(250px,auto)] gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {liveFeatures.map(feature => (
              <BentoTile key={feature.key} feature={feature} />
            ))}
          </motion.div>
        </section>
        </ArcBand>

        <section
          className="relative mx-auto max-w-7xl px-5 pb-6 pt-10 sm:pb-10 sm:pt-16 lg:px-8"
          aria-labelledby="student-identity-title"
        >
          <div className="student-identity-panel relative isolate overflow-hidden rounded-[2.5rem] border border-[#371931]/12 bg-[#fff3e5] shadow-[0_24px_70px_rgba(55,25,49,.14)] dark:border-[#9b7b3d]/20 dark:bg-[#371931]">
            <Picture
              src={studentIdentityImage}
              loading="lazy"
              alt="طلاب جامعيون يذاكرون ويتعاونون داخل مساحة أجزخانة"
              className="absolute inset-x-0 top-0 -z-10 h-[62%] w-full object-cover object-center lg:h-full lg:object-[center_28%]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[#fff3e5] from-40% via-[#fff3e5]/75 via-55% to-transparent to-65% dark:from-[#371931] dark:via-[#371931]/75 lg:from-12% lg:via-[#fff3e5]/70 lg:via-30% lg:to-55% dark:lg:via-[#371931]/70"
            />
            <div className="relative flex min-h-[520px] items-end px-5 py-8 sm:px-10 sm:py-10 lg:min-h-[620px] lg:px-14 lg:pb-12">
              <div className="relative max-w-xl border-r-2 border-[#9b7b3d] pr-5 text-right sm:pr-7">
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

        <ArcBand tone="sand" top="wave" bottom="tilt">
        <section
          id="ajzakhantak"
          aria-labelledby="ajzakhantak-teaser-title"
          className="relative isolate mx-auto max-w-7xl px-5 py-6 sm:py-10 lg:px-8"
        >
          <Calligraphy variant="rise" drift={22} />
          <div className="grid items-center gap-14 lg:grid-cols-[1fr_1fr]">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
            >
              <motion.p variants={fadeUp} className="text-sm font-bold tracking-[.16em] text-[#9b7b3d]">
                أجزخانتك
              </motion.p>
              <motion.h2
                id="ajzakhantak-teaser-title"
                variants={fadeUp}
                className="mt-3 font-display text-4xl leading-tight sm:text-5xl"
              >
                مؤسس أجزخانة كان بيحب{" "}
                <span className="relative inline-block">
                  التسويف
                  <Scribble kind="circle" tone="red" width={2.5} delay={0.5} className="-inset-x-5 -inset-y-3 h-[calc(100%+1.5rem)] w-[calc(100%+2.5rem)]" />
                </span>
                .
                <span className="mt-2 block text-[#9b7b3d] dark:text-[#e7c291]">
                  لكن انت فرصتك ترتّب أول دفعتك.
                </span>
              </motion.h2>
              <motion.p variants={fadeUp} className="mt-6 max-w-lg text-lg leading-8 text-[#705466] dark:text-[#fff3e5]/80">
                أربع مشاكل عشناها مع التأجيل، وكل واحدة قدامها قرار هندسي في أجزخانة: خطوة ليها اسم، مهمة ليها ميعاد، غرفة ليها مؤقت، وأسبوع متسجّل قدامك.
              </motion.p>
              <motion.div variants={fadeUp} className="mt-8">
                <a href="/ajzakhantak" className="btn btn-primary">
                  افتح دفتر أجزخانتك
                  <span className="btn-icon">
                    <ArrowLeft className="h-4 w-4" />
                  </span>
                </a>
              </motion.div>
            </motion.div>

            <motion.a
              href="/ajzakhantak"
              aria-label="افتح دفتر أجزخانتك"
              initial={{ opacity: 0, y: 40, rotate: 2 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
              className="relative mx-auto block w-full max-w-lg pb-10"
            >
              <PaperSheet tilt={-2} tape="top" torn className="px-8 pb-10 pt-12">
                <p className="text-sm font-bold paper-accent">من دفتر المؤسس</p>
                <ul className="mt-5 grid gap-4 text-lg">
                  {["هذاكر بكرة الصبح", "بعد الحلقة دي", "لما الترم يبدأ بجد"].map((excuse, index) => (
                    <li key={excuse} className="relative w-fit">
                      {excuse}
                      <Scribble kind="strike" tone="red" width={2.5} delay={0.4 + index * 0.3} className="inset-x-[-4%] top-1/2 h-3 w-[108%] -translate-y-1/2" />
                    </li>
                  ))}
                  <li className="relative w-fit font-bold paper-accent">
                    النهارده، ٢٥ دقيقة بس.
                    <Scribble kind="underline" delay={1.5} className="-bottom-3 inset-x-0 h-4 w-full" />
                  </li>
                </ul>
              </PaperSheet>
              <StickyNote color="#f2d48b" tilt={6} className="absolute -bottom-2 -left-3 w-40 sm:-left-10">
                <p className="text-sm font-bold">٤ مشاكل</p>
                <p className="mt-1 text-sm">و٤ حلول مبنية جوه أجزخانة</p>
              </StickyNote>
              <StickyNote color="#cfe0d6" tilt={-8} className="absolute -top-6 -left-2 hidden w-32 sm:block">
                <p className="text-sm font-bold">محدش مستنيني؟</p>
              </StickyNote>
            </motion.a>
          </div>
        </section>
        </ArcBand>

        <section
          id="ritual"
          className="mx-auto max-w-7xl px-5 pb-6 lg:px-8"
        >
          <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-[#ead9dd] px-6 py-12 sm:px-12 lg:px-16">
            <Calligraphy variant="corner" drift={18} />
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
                <h3 className="mt-5 text-3xl">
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
                  className="btn btn-primary mt-6 w-full justify-between"
                >
                  اضبط يومك بنفسك
                  <span className="btn-icon">
                    <ArrowLeft className="h-4 w-4" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="calligraphy-seam" aria-hidden>
          <Calligraphy variant="seam-alt" drift={24} />
        </div>

        <div className="relative mx-auto max-w-7xl space-y-6 px-5 pt-6 pb-20 sm:pb-28 lg:px-8">
          <motion.section
            id="today"
            initial={{ opacity: 0, y: 36, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            style={{ "--stack-offset": "16px" } as React.CSSProperties}
            className="stack-card relative isolate overflow-hidden rounded-[2.5rem] bg-[#371931] py-12 text-[#fff3e5] shadow-[0_-20px_60px_rgba(55,25,49,.22)] sm:py-16"
          >
            <div className="absolute left-0 top-0 -z-10 h-64 w-64 rounded-full bg-[#705466]/35 blur-3xl" />
            <Calligraphy variant="corner" onDark drift={18} />
            <div className="relative grid gap-12 px-6 sm:px-10 lg:grid-cols-[.72fr_1.28fr] lg:px-14">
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
                className="btn btn-cream mt-8"
              >
                ادخل لوحة اليوم
                <span className="btn-icon">
                  <ArrowLeft className="h-4 w-4" />
                </span>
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
                    <h3 className="text-4xl">الخميس، على مهلك</h3>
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
          </motion.section>

          <motion.section
            id="model"
            aria-labelledby="model-title"
            initial={{ opacity: 0, y: 36, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            style={{ "--stack-offset": "32px" } as React.CSSProperties}
            className="stack-card relative isolate overflow-hidden rounded-[2.5rem] border border-[#371931]/10 bg-[#ead9dd] px-6 py-12 text-[#371931] shadow-[0_-20px_60px_rgba(55,25,49,.16)] sm:px-10 sm:py-14 lg:px-14"
          >
            <Calligraphy variant="header" drift={18} />
            <div className="max-w-2xl">
              <p className="text-sm font-bold tracking-[.16em] text-[#9b7b3d]">
                {cms.t("model.kicker", "كيف تعمل أجزخانة")}
              </p>
              <h2
                id="model-title"
                className="mt-3 font-display text-4xl leading-tight sm:text-5xl"
              >
                {cms.t("model.title", "يومك مجاني للأبد. الرفقة هي ما نبيعه.")}
              </h2>
            </div>
            <div className="mt-10 grid gap-4 lg:grid-cols-2">
              <div className="rounded-[2rem] border border-[#371931]/10 bg-[#fff3e5]/80 p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-3xl">مجاني، دائمًا</h3>
                  <span className="rounded-full bg-[#371931] px-4 py-1.5 text-sm font-bold text-[#fff3e5]">
                    بلا اشتراك
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-[#705466]">
                  كل ما يبني عادتك اليومية، من غير اشتراك ولا تجربة تنتهي.
                </p>
                <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
                  {[
                    "لوحة اليوم ومواقيت الصلاة",
                    "المواد والمحاضرات والتايمر",
                    "الورد وحصن المسلم والأربعون النووية",
                    "تحليلات أسبوعك",
                    "مكتبتك ومساحة راحتك",
                    "يعمل حتى بلا إنترنت",
                  ].map(line => (
                    <li key={line} className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-[#9b7b3d]" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative overflow-hidden rounded-[2rem] bg-[#371931] p-6 text-[#fff3e5] sm:p-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-3xl">غرف المذاكرة</h3>
                  <span className="rounded-full bg-[#9b7b3d] px-4 py-1.5 text-sm font-bold text-[#371931]">
                    من {soloMonthly} ج
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-[#fff3e5]/80">
                  ما لا تفعله وحدك: مذاكرة جماعية لها مؤقت وهدف وأثر، بدل مجموعة دردشة تضيع فيها الروابط.
                </p>
                <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
                  {[
                    "مؤقت واحد للغرفة كلها",
                    "هدف مشترك لكل جلسة",
                    "قائد جلسة يضبط الإيقاع",
                    "بورد للدفعة يحفظ ما أُنجز",
                  ].map(line => (
                    <li key={line} className="flex items-start gap-2">
                      <Users className="mt-1 h-4 w-4 shrink-0 text-[#9b7b3d]" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.section>

          <motion.section
            id="pricing"
            aria-labelledby="pricing-title"
            initial={{ opacity: 0, y: 36, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            style={{ "--stack-offset": "48px" } as React.CSSProperties}
            className="stack-card relative isolate overflow-hidden rounded-[2.5rem] bg-[#371931] px-6 py-12 text-[#fff3e5] shadow-[0_-20px_60px_rgba(55,25,49,.22)] sm:px-10 sm:py-14 lg:px-14"
          >
            <Calligraphy variant="corner" onDark drift={20} />
            <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
              <div>
                <p className="text-sm font-bold text-[#9b7b3d]">
                  {cms.t("pricing.kicker", "الرفقة ليست رفاهية… لكنها تستحق بابًا")}
                </p>
                <h2
                  id="pricing-title"
                  className="mt-3 font-display text-4xl leading-tight sm:text-5xl"
                >
                  {cms.t("pricing.title", "يومك مجاني. الغرفة لمن اختار أن لا يذاكر وحده.")}
                </h2>
                <ol className="mt-8 grid gap-3 sm:grid-cols-3">
                  {[
                    "أنشئ غرفة لمقررك",
                    "ادعُ أربعة من دفعتك",
                    "ذاكروا على مؤقت واحد",
                  ].map((step, index) => (
                    <li
                      key={step}
                      className="rounded-2xl border border-white/12 bg-white/6 p-4 text-sm font-bold"
                    >
                      <span className="mb-2 grid h-8 w-8 place-items-center rounded-full bg-[#9b7b3d] text-[#371931]">
                        {(index + 1).toLocaleString("ar-EG")}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setLocation("/pricing")}
                    className="btn btn-cream"
                  >
                    {cms.t("pricing.cta", "قارن الباقات")}
                    <span className="btn-icon">
                      <ArrowLeft className="h-4 w-4" />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={beginJourney}
                    className="btn btn-outline-light"
                  >
                    ابدأ يومك مجانًا
                  </button>
                </div>
              </div>

              <div className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[1.6rem] border border-white/12 bg-white/6 p-5">
                    <p className="text-sm text-[#fff3e5]/75">فردي</p>
                    <p className="mt-2 font-display text-4xl">
                      {soloMonthly} <span className="text-base">ج / شهر</span>
                    </p>
                    <p className="mt-1 text-sm text-[#fff3e5]/75">
                      أو {soloYearly} ج في السنة
                    </p>
                  </div>
                  <div className="relative rounded-[1.6rem] bg-[#fff3e5] p-5 text-[#371931]">
                    <span className="absolute left-4 top-4 rounded-full bg-[#9b7b3d] px-2.5 py-1 text-xs font-bold text-[#371931]">
                      الأوفر
                    </span>
                    <p className="text-sm text-[#705466]">دائرة حتى {ORG_SEAT_LIMIT}</p>
                    <p className="mt-2 font-display text-4xl">
                      {circleMonthly} <span className="text-base">ج / شهر</span>
                    </p>
                    <p className="mt-1 text-sm text-[#705466]">
                      {circleSeat} ج للمقعد · أوفر {seatSavings}٪
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-[1.6rem] border border-white/12 bg-white/6 p-5 text-sm leading-7">
                  <Wallet className="mt-1 h-5 w-5 shrink-0 text-[#9b7b3d]" />
                  <p>
                    الدفع بتحويل InstaPay أو فودافون كاش، ويتفعّل اشتراكك بعد
                    تأكيد المشرف. من لا يستطيع الدفع تُفتح له الغرف بـ
                    <strong className="text-[#9b7b3d]"> منحة أجزخانة</strong>.
                  </p>
                </div>
                {roomsStillFree ? (
                  <p className="rounded-full bg-[#9b7b3d] px-5 py-3 text-center text-sm font-bold text-[#260d21]">
                    الغرف مفتوحة للجميع مجانًا حتى 1 نوفمبر
                  </p>
                ) : null}
              </div>
            </div>
          </motion.section>
        </div>

        <div aria-hidden className="relative isolate -mb-10 -mt-10 h-32 sm:h-40">
          <Calligraphy variant="rise" drift={20} />
        </div>
      </main>

      <SiteFooter t={cms.t} />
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

function BentoTile({ feature }: { feature: LiveFeature }) {
  const { title, text, icon: Icon, path, image, imageClass, paid, layout } = feature;
  return (
    <motion.a
      href={path}
      variants={fadeUp}
      className={`bento-tile group relative isolate flex flex-col justify-end overflow-hidden rounded-[2rem] bg-[#32162c] p-6 pt-24 text-[#fff3e5] outline-none transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_54px_rgba(55,25,49,.24)] focus-visible:ring-2 focus-visible:ring-[#9b7b3d] focus-visible:ring-offset-2 ${
        paid ? "ring-2 ring-[#9b7b3d]/70 ring-offset-4 ring-offset-[#fff3e5] dark:ring-offset-[#371931]" : ""
      } ${layout}`}
    >
      {image ? (
        <Picture
          src={image}
          alt=""
          loading="lazy"
          className={`absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105 ${imageClass ?? ""}`}
        />
      ) : null}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-t from-[#371931] from-10% via-[#371931]/55 via-45% to-[#371931]/0"
      />
      <span className="absolute right-6 top-6 grid h-11 w-11 place-items-center rounded-2xl bg-[#fff3e5]/16 text-[#fff3e5] backdrop-blur-md">
        <Icon className="h-5 w-5" />
      </span>
      <span
        className={`absolute left-6 top-6 rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md ${
          paid ? "bg-[#9b7b3d] text-[#371931]" : "bg-[#fff3e5]/16 text-[#fff3e5]"
        }`}
      >
        {paid ? `من ${soloMonthly} ج / شهر` : "مجاني"}
      </span>
      <h3 className="font-display text-4xl leading-tight">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-7 text-[#fff3e5]/85">
        {text}
      </p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#e7c291]">
        {paid ? "اعرف الغرف" : "اعرف أكثر"}
        <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" />
      </span>
    </motion.a>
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
                <h3 className="text-2xl">ملفك الأكاديمي</h3>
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
                <h3 className="text-2xl">تنبيهاتك الخاصة</h3>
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
  const pending = trpc.notifications.pending.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });
  const markSeen = trpc.notifications.markSeen.useMutation();

  useAnnounceEvents(
    "reminders",
    pending.data,
    event => {
      toast(event.title, { description: event.content, duration: 9000 });
      showSystemNotification(event.title, event.content);
    },
    id => markSeen.mutate({ id })
  );

  return null;
}
