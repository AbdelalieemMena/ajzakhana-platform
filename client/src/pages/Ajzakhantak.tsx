import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Users } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { useCmsPage } from "@/hooks/useCmsPage";
import { Calligraphy } from "@/components/Calligraphy";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { PaperSheet, PinnedPhoto, Scribble, StickyNote } from "@/components/landing/Paper";
import { ArcBand } from "@/components/landing/ArcBand";
import { FloatingTools } from "@/components/FloatingTools";

// أجزخانتك: the procrastination notebook. Each chapter pairs a problem we
// lived with the design decision in Ajzakhana that answers it, and every
// "solution" names a mechanism that actually exists in the product (the goal
// gate on the focus timer, prayer-anchored tasks, shared room timers, the
// weekly report), with a link to where it lives.

// Pexels photos: HOW-TO note (walls-io 15505432), TO DO / DONE notebook
// (jakubzerdzicki 37116245), This-week board (cottonbro 5990265), week plan
// wall (startup-stock-photos 7376), open book (27084540). Pexels licence.
const heroImage = "/images/ajzakhantak/open-book.jpg";
// The founder at work on the first answers to procrastination. Photo by
// Eng. Menna Abdelmohsen, whose credit is kept in the frame.
const founderImage = "/images/ajzakhantak/founder.jpg";

type Chapter = {
  n: string;
  image: string;
  alt: string;
  caption: string;
  problem: string;
  thought: string;
  why: string;
  solution: string;
  steps: [string, string][];
  cta: [string, string];
  note: string;
};

const chapters: Chapter[] = [
  {
    n: "١",
    image: "/images/ajzakhantak/start.jpg",
    alt: "ورقة لاصقة مكتوب عليها HOW-TO على سبورة",
    caption: "هبدأ لما أعرف أبدأ منين",
    problem: "مش عارف أبدأ منين",
    thought: "هبدأ لما الدنيا تهدى… لما أفهم الدرس كله… لما يبقى عندي ساعتين فاضيين.",
    why: "البداية تقيلة لأنها غامضة. جملة زي ذاكر كيمياء مش خطوة، دي جبل.",
    solution: "خطوة واحدة، ليها اسم ووقت",
    steps: [
      ["المدخل", "هدف مكتوب للجلسة: تلخيص محاضرة ٣"],
      ["الآلية", "التايمر مبيبدأش من غير هدف، وجلسة الـ٢٥ دقيقة بتبدأ من بطاقة المحاضرة نفسها"],
      ["الناتج", "الجلسة بتتسجل في يومك وفي مادتك تلقائيًا، وتنبيه هادي في آخرها"],
    ],
    cta: ["جرّب جلسة ٢٥ دقيقة", "/today#focus-timer"],
    note: "#f2d48b",
  },
  {
    n: "٢",
    image: "/images/ajzakhantak/list.jpg",
    alt: "دفتر مفتوح فيه قائمة TO DO وقائمة DONE",
    caption: "القائمة بتطول… ومبتخلصش",
    problem: "القائمة بتكبر ومبتخلصش",
    thought: "عشرين مهمة في ورقة، ومفيش ولا واحدة ليها ميعاد.",
    why: "مهمة من غير وقت هي قرار متأجّل. وكل قرار متأجّل بيسحب من طاقتك.",
    solution: "كل مهمة مربوطة بمرساة في يومك",
    steps: [
      ["المدخل", "مهمة خفيفة: حل ٥ مسائل"],
      ["الآلية", "تختار مرساتها: بعد الفجر، قبل الظهر، بعد العصر… فالقرار متاخد من الصبح"],
      ["الناتج", "تقدّم يومك قدامك في شريط واحد، والمهمة بتتشطب بلمسة"],
    ],
    cta: ["رتّب مهام النهارده", "/today"],
    note: "#f3c6d0",
  },
  {
    n: "٣",
    image: "/images/ajzakhantak/together.jpg",
    alt: "أسماء فريق على ورق لاصق فوق لوحة هذا الأسبوع",
    caption: "محدش مستنيني",
    problem: "لوحدي بأجّل، محدش مستنيني",
    thought: "هذاكر بعد ما أرد على الجروب… والجروب نفسه بقى هو المذاكرة.",
    why: "المذاكرة الجماعية بتحصل في شات: مفيش مؤقت، مفيش هدف، ومفيش أثر.",
    solution: "غرفة ليها مؤقت واحد وهدف واحد",
    steps: [
      ["المدخل", "غرفة لمقررك، وتدعو أربعة من دفعتك"],
      ["الآلية", "مؤقت مشترك للغرفة كلها، هدف لكل جلسة، وقائد يضبط الإيقاع"],
      ["الناتج", "بورد للدفعة بيحفظ اللي اتعمل، فالجلسة الجاية بتبدأ من مكان واضح"],
    ],
    cta: ["افتح غرف الرفقة", "/rooms"],
    note: "#cfe0d6",
  },
  {
    n: "٤",
    image: "/images/ajzakhantak/week.jpg",
    alt: "حائط عليه خطة أسابيع وورق لاصق أزرق",
    caption: "أنا بتقدّم أصلًا؟",
    problem: "مش شايف إني بتقدّم",
    thought: "ذاكرت الأسبوع ده؟ مش فاكر… يمكن.",
    why: "اللي مبيتقاسش مبيتحسش. ومن غير دليل، أول يوم وحش بيوقفك.",
    solution: "أسبوعك متسجّل قدامك",
    steps: [
      ["المدخل", "كل جلسة، كل صلاة، كل صفحة ورد"],
      ["الآلية", "تقرير أسبوعي وسلسلة أيام، ويوم الإيقاع المكتمل لما تجمع جلسة تركيز وعبادة في نفس اليوم"],
      ["الناتج", "تشوف أسبوعك في لمحة، ويوصلك ملخصه على Telegram لو ربطت حسابك"],
    ],
    cta: ["شوف تحليلات أسبوعك", "/analytics"],
    note: "#f7e7c6",
  },
];

const excuses = ["بعد الغدا", "بعد الحلقة دي", "بكرة الصبح بدري", "لما الترم يبدأ بجد"];

const rise = {
  hidden: { opacity: 0, y: 36 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.23, 1, 0.32, 1] as const } },
};

export default function Ajzakhantak() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const home = useCmsPage("home");
  const cms = useCmsPage("ajzakhantak");

  const beginJourney = () => {
    if (isAuthenticated) setLocation("/today");
    else startLogin();
  };

  return (
    <div
      className="home-page min-h-screen overflow-x-clip bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]"
      dir="rtl"
    >
      <div aria-hidden className="home-glow pointer-events-none fixed inset-0 -z-0" />
      <SiteHeader t={home.t} onHome={false} current="ajzakhantak" onBegin={beginJourney} />

      <main id="top" className="relative z-10 pt-[96px]">
        {/* Hero */}
        <section aria-labelledby="ajzakhantak-title" className="relative isolate overflow-hidden">
          <Calligraphy variant="hero" drift={50} />
          <FloatingTools layout="notebook" />
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.1fr_.9fr] lg:px-8">
            <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
              <motion.p
                variants={rise}
                className="inline-flex items-center gap-2 rounded-full border border-[#9b7b3d]/35 bg-[#fff3e5]/70 px-4 py-2 text-sm font-bold text-[#5b334f] dark:border-[#e7c291]/30 dark:bg-white/10 dark:text-[#fff3e5]"
              >
                {cms.t("hero.kicker", "دفتر أجزخانة")}
              </motion.p>
              <motion.h1
                id="ajzakhantak-title"
                variants={rise}
                className="hero-title mt-6 text-[#371931] dark:text-[#fff3e5]"
              >
                <span className="block">{cms.t("hero.title", "مؤسس أجزخانة كان بيحب التسويف.")}</span>
                <span className="relative mt-2 inline-block text-[#9b7b3d] dark:text-[#e7c291]">
                  {cms.t("hero.accent", "لكن انت فرصتك ترتّب أول دفعتك.")}
                  <Scribble kind="underline" delay={0.6} className="-bottom-4 inset-x-0 h-5 w-full" />
                </span>
              </motion.h1>
              <motion.p
                variants={rise}
                className="mt-8 max-w-xl text-base leading-8 text-[#705466] dark:text-[#fff3e5]/85 sm:text-lg sm:leading-9"
              >
                {cms.t(
                  "hero.text",
                  "الصفحة دي مش نصايح. دي الورق اللي اتكتب واتشطب واحنا بنبني أجزخانة: كل مشكلة عشناها مع التأجيل، وجنبها القرار اللي خدناه في التصميم عشان متتكررش."
                )}
              </motion.p>
              <motion.div variants={rise} className="mt-9 flex flex-wrap items-center gap-3">
                <a href="#chapters" className="btn btn-primary">
                  افتح الدفتر
                  <span className="btn-icon">
                    <ArrowLeft className="h-4 w-4" />
                  </span>
                </a>
                <button type="button" onClick={beginJourney} className="btn btn-secondary">
                  ابدأ أول جلسة
                  <span className="btn-icon">
                    <ArrowLeft className="h-4 w-4" />
                  </span>
                </button>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 40, rotate: -2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="relative mx-auto w-full max-w-md"
            >
              <PinnedPhoto src={heroImage} alt="كتاب مفتوح على صفحة فيها اقتباس" caption="كل حاجة بتبدأ بصفحة" tilt={3} />
              <StickyNote color="#f2d48b" tilt={-7} className="absolute -bottom-10 -right-4 w-48 sm:-right-10">
                <p className="text-sm font-bold">ملحوظة لنفسي</p>
                <p className="mt-1 text-sm leading-6">ابدأ بـ٢٥ دقيقة بس. الباقي بييجي لوحده.</p>
              </StickyNote>
            </motion.div>
          </div>
        </section>

        {/* The founder's note */}
        <section aria-labelledby="letter-title" className="relative isolate mx-auto max-w-6xl px-5 pb-28 pt-10 lg:px-8">
          <Calligraphy variant="seam-alt" drift={24} />
          <div className="grid items-center gap-16 lg:grid-cols-[1.2fr_.8fr] lg:gap-12">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }} variants={rise}>
              <PaperSheet tilt={-1.2} tape="top" torn className="px-8 pb-10 pt-12 sm:px-14">
                <p className="text-sm font-bold paper-accent">من دفتر المؤسس</p>
                <h2 id="letter-title" className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
                  كنت بحب{" "}
                  <span className="relative inline-block">
                    بكرة
                    <Scribble kind="strike" tone="red" delay={0.4} className="inset-x-[-6%] top-1/2 h-4 w-[112%] -translate-y-1/2" />
                  </span>{"  "}
                  <span className="relative mr-3 inline-block paper-accent">
                    النهارده
                    <Scribble kind="circle" delay={1} className="-inset-x-2 -inset-y-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)]" />
                  </span>
                  .
                </h2>
                <p className="mt-6 text-lg leading-[2rem]">
                  {cms.t(
                    "letter.body",
                    "كنت بأجّل المذاكرة لبكرة، وبكرة لبعده، لحد ما الامتحان يبقى قدامي. مكانش ناقصني وقت، كان ناقصني أول خطوة واضحة، وحد يذاكر معايا، ودليل إني بتقدّم. أجزخانة اتبنت على الورق ده. وانت مش محتاج تستنى زيّي."
                  )}
                </p>
                <p className="relative mt-8 inline-block text-base font-bold">
                  {cms.t("letter.signature", "عبدالعليم، مؤسس أجزخانة")}
                  <Scribble kind="underline" tone="plum" width={2} delay={1.3} className="-bottom-3 inset-x-0 h-4 w-full" />
                </p>
              </PaperSheet>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={{ visible: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } } }}
              className="relative mx-auto w-full max-w-sm"
            >
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 40, rotate: 6 },
                  visible: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.8, ease: [0.23, 1, 0.32, 1] } },
                }}
              >
                <PinnedPhoto
                  src={founderImage}
                  alt="المهندس عبدالعليم مؤسس أجزخانة وهو بيكتب بالقلم على ورقة"
                  caption="المهندس وهو بيجدل حلول التسويف على الورق"
                  ratio="3 / 4"
                  tilt={2.5}
                />
              </motion.div>

              {/* A note in the margin, pointing from the photo to the letter. */}
              <div aria-hidden className="pointer-events-none absolute -right-36 top-2 hidden w-32 text-center lg:block">
                <p className="text-sm font-bold text-[#9b7b3d] dark:text-[#e7c291]">هنا بتتكتب الحلول</p>
                <Scribble kind="arrow" tone="gold" width={2.5} delay={0.8} className="relative mx-auto mt-1 h-16 w-20 -scale-x-100" />
              </div>

              <StickyNote color="#f3c6d0" tilt={-5} className="relative mx-auto mt-5 w-56 px-5 py-5 lg:absolute lg:-left-32 lg:top-10 lg:mt-0 lg:w-48">
                <p className="font-display text-2xl">أعذار شطبناها</p>
                <ul className="mt-3 grid gap-2 text-[0.95rem]">
                  {excuses.map((excuse, index) => (
                    <motion.li key={excuse} variants={rise} className="relative w-fit">
                      {excuse}
                      <Scribble kind="strike" tone="red" width={2.5} delay={0.3 + index * 0.25} className="inset-x-[-4%] top-1/2 h-3 w-[108%] -translate-y-1/2" />
                    </motion.li>
                  ))}
                </ul>
              </StickyNote>
            </motion.div>
          </div>
        </section>

        {/* Chapters, on a band whose curved edges carry the page into them. */}
        <ArcBand tone="rose" top="tilt" bottom="wave">
        <section id="chapters" aria-label="مشاكل التسويف وحلولها" className="relative isolate mx-auto max-w-7xl space-y-28 px-5 py-16 lg:px-8">
          <Calligraphy variant="header" drift={30} />
          {chapters.map((chapter, index) => (
            <ChapterBlock key={chapter.n} chapter={chapter} flip={index % 2 === 1} />
          ))}
        </section>
        </ArcBand>

        {/* Closing */}
        <section aria-labelledby="closing-title" className="mx-auto max-w-7xl px-5 pb-28 pt-16 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            className="relative isolate overflow-hidden rounded-[2.5rem] bg-[#371931] px-6 py-14 text-[#fff3e5] shadow-[0_-20px_60px_rgba(55,25,49,.22)] sm:px-12 lg:px-16"
          >
            <Calligraphy variant="corner" onDark drift={20} />
            <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
              <div>
                <p className="text-sm font-bold text-[#e7c291]">أجزخانتك</p>
                <h2 id="closing-title" className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
                  {cms.t("closing.title", "دورك دلوقتي، مش بكرة.")}
                </h2>
                <p className="mt-4 max-w-lg leading-8 text-[#fff3e5]/85">
                  يومك في أجزخانة مجاني للأبد. ابدأ بخطوة واحدة النهارده، وخلي الدفتر ده دفترك انت.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <button type="button" onClick={beginJourney} className="btn btn-cream">
                    ابدأ أول جلسة
                    <span className="btn-icon">
                      <ArrowLeft className="h-4 w-4" />
                    </span>
                  </button>
                  <a href="/rooms" className="btn btn-outline-light">
                    <Users className="h-4 w-4" />
                    افتح غرف الرفقة
                  </a>
                </div>
              </div>
              <PaperSheet tilt={2} tape="corner" className="px-8 pb-8 pt-10">
                <p className="font-display text-2xl">أول دفعة ليك</p>
                <ul className="mt-5 grid gap-4 text-base">
                  {["اكتب هدف جلسة واحدة", "ابدأ ٢٥ دقيقة", "ادعُ واحد من دفعتك"].map((item, index) => (
                    <li key={item} className="flex items-center gap-3">
                      <span className="relative grid h-6 w-6 shrink-0 place-items-center rounded-[5px] border-2 border-[#5b334f]/60">
                        <Scribble kind="check" tone="gold" width={4} delay={0.3 + index * 0.3} className="-inset-1.5 h-[150%] w-[150%]" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </PaperSheet>
            </div>
          </motion.div>
        </section>
      </main>

      <SiteFooter t={home.t} />
    </div>
  );
}

function ChapterBlock({ chapter, flip }: { chapter: Chapter; flip: boolean }) {
  return (
    <motion.article
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      variants={{ visible: { transition: { staggerChildren: 0.14 } } }}
      aria-labelledby={`chapter-${chapter.n}`}
      className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
    >
      {/* The problem: a pinned photo and the thought behind it. */}
      <motion.div variants={rise} className={`relative ${flip ? "lg:order-2" : ""}`}>
        <PinnedPhoto src={chapter.image} alt={chapter.alt} caption={chapter.caption} tilt={flip ? 2.5 : -2.5} className="max-w-xl" />
        <StickyNote color={chapter.note} tilt={flip ? -5 : 5} className={`absolute -bottom-10 w-60 ${flip ? "-left-2 sm:-left-8" : "-right-2 sm:-right-8"}`}>
          <p className="text-xs font-bold opacity-70">اللي كنت بقوله لنفسي</p>
          <p className="mt-1 text-sm leading-6">{chapter.thought}</p>
        </StickyNote>
      </motion.div>

      {/* The engineering answer, on grid paper. */}
      <motion.div variants={rise} className={flip ? "lg:order-1" : ""}>
        <div className="flex items-baseline gap-4">
          <span className="font-display text-7xl leading-none text-[#9b7b3d]/70 dark:text-[#e7c291]/60">{chapter.n}</span>
          <div>
            <p className="text-sm font-bold text-[#b24a4a] dark:text-[#f3a6a6]">المشكلة</p>
            <h2 id={`chapter-${chapter.n}`} className="relative mt-1 inline-block font-display text-4xl leading-tight">
              {chapter.problem}
              <Scribble kind="underline" tone="red" width={2.5} delay={0.4} className="-bottom-3 inset-x-0 h-4 w-full" />
            </h2>
          </div>
        </div>
        <p className="mt-5 max-w-lg leading-8 text-[#705466] dark:text-[#fff3e5]/80">{chapter.why}</p>

        <PaperSheet grid tilt={flip ? 0.8 : -0.8} className="mt-8 p-6 sm:p-8">
          <p className="text-sm font-bold paper-accent">الحل في أجزخانة</p>
          <h3 className="mt-2 font-display text-3xl">{chapter.solution}</h3>
          <ol className="mt-6 grid gap-4">
            {chapter.steps.map(([label, text], index) => (
              <li key={label} className="grid grid-cols-[4.5rem_1fr] items-start gap-3">
                <span className="relative rounded-full border-2 border-[#5b334f]/40 px-2 py-1 text-center text-xs font-bold">
                  {label}
                </span>
                <span className="text-[0.95rem] leading-7">{text}</span>
                {index < chapter.steps.length - 1 ? (
                  <span aria-hidden className="col-start-1 -my-2 mx-auto h-4 w-px border-r-2 border-dashed border-[#9b7b3d]/60" />
                ) : null}
              </li>
            ))}
          </ol>
          <a
            href={chapter.cta[1]}
            className="mt-7 inline-flex items-center gap-1 text-sm font-bold paper-accent transition hover:gap-2"
          >
            {chapter.cta[0]}
            <ArrowLeft className="h-4 w-4" />
          </a>
        </PaperSheet>
      </motion.div>
    </motion.article>
  );
}
