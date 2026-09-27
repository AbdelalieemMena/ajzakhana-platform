import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft, PhoneCall, Send } from "lucide-react";
import { Picture } from "@/components/Picture";
import { useSupportContact } from "@/hooks/useSupportContact";
import { brandLogos } from "@/lib/brandAssets";

// The public site footer: a grid of blocks over a photo of a study desk at
// night, entering with a staggered spring. Shared by the landing page and
// أجزخانتك.

// Pexels: photo 10347512 (student on her phone) and 35462658 (study desk at
// night), both under the Pexels licence (free to use, no attribution needed).
const phoneStudentImage = "/images/ajzakhana-phone-student.jpg";
const footerDeskImage = "/images/ajzakhana-footer-desk.jpg";

const footerBlock = {
  hidden: { opacity: 0, y: 56, rotate: -1.5, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    rotate: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 120, damping: 18 },
  },
};

const footerLinks: { title: string; span: string; links: [string, string][] }[] = [
  {
    title: "المساحات",
    span: "lg:col-span-3",
    links: [
      ["مذاكرتي", "/subjects"],
      ["عبادتي", "/today#worship-section"],
      ["راحتي", "/space"],
      ["حصن المسلم", "/today#hisn-muslim-section"],
      ["الأربعون النووية", "/nawawi"],
    ],
  },
  {
    title: "أدواتك",
    span: "lg:col-span-3",
    links: [
      ["لوحة اليوم", "/today"],
      ["التايمر", "/today#focus-timer"],
      ["غرف الرفقة", "/rooms"],
      ["الجدول الجامعي", "/schedule"],
      ["حساب المعدل", "/gpa"],
      ["البطاقات", "/flashcards"],
    ],
  },
  {
    title: "أجزخانة",
    span: "sm:col-span-2 lg:col-span-2",
    links: [
      ["أجزخانتك", "/ajzakhantak"],
      ["الباقات", "/pricing"],
      ["الخصوصية", "/privacy"],
      ["تسجيل الدخول", "/login"],
      ["مجتمع Telegram", "https://t.me/Ajzak7hana"],
    ],
  },
];

export function SiteFooter({ t }: { t: (key: string, fallback: string) => string }) {
  const supportContact = useSupportContact();
  return (
    <footer id="footer" className="site-footer relative isolate z-10 overflow-hidden text-[#fff3e5]">
      <Picture
        src={footerDeskImage}
        alt=""
        loading="lazy"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_40%]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(38,13,33,.78)_0%,rgba(38,13,33,.9)_40%,#260d21_85%)]"
      />
      <svg className="footer-arc" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden>
        <path d="M0 0H1440V12C1080 86 360 86 0 12Z" />
      </svg>
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={{ visible: { transition: { staggerChildren: 0.09 } } }}
        className="mx-auto grid max-w-7xl gap-4 px-5 pb-8 pt-24 sm:grid-cols-2 sm:pt-32 lg:grid-cols-12 lg:px-8"
      >
        <motion.a
          href="/today"
          variants={footerBlock}
          whileHover={{ y: -6, rotate: -0.6 }}
          className="foot-card group relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden p-7 sm:row-span-2 lg:col-span-4"
        >
          <Picture
            src={phoneStudentImage}
            alt="طالبة تتابع يومها على موبايلها"
            loading="lazy"
            className="absolute inset-0 -z-10 h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-t from-[#260d21] from-15% via-[#260d21]/45 via-45% to-transparent"
          />
          <p className="text-sm font-bold text-[#e7c291]">في جيبك، طول اليوم</p>
          <h3 className="mt-2 font-display text-4xl leading-tight">
            ثبّتها على موبايلك كتطبيق.
          </h3>
          <p className="mt-2 max-w-xs text-sm leading-7 text-[#fff3e5]/80">
            من المتصفح مباشرة، بلا متجر ولا تحميل ثقيل. وتفتح حتى بلا إنترنت.
          </p>
          <span className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-[#e7c291]">
            افتح يومك
            <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />
          </span>
        </motion.a>

        <motion.div variants={footerBlock} className="foot-card p-7 lg:col-span-4">
          <img
            src={brandLogos.wordmarkLight}
            alt="شعار أجزخانة"
            className="h-16 w-48 object-contain object-right brightness-0 invert"
          />
          <p className="mt-5 max-w-sm leading-8 text-[#fff3e5]/80">
            {t("footer.blurb", "منصة عربية تجعل الإنتاجية أقرب، والمذاكرة أهدأ، والعبادة جزءًا طبيعيًا من يومك. الغرف للرفقة، ويومك يبقى لك.")}
          </p>
          <a
            href="/ajzakhantak"
            className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-[#e7c291] transition hover:gap-2"
          >
            اقرأ أجزخانتك: كيف نعالج التسويف
            <ArrowLeft className="h-4 w-4" />
          </a>
        </motion.div>

        <motion.a
          href="https://t.me/Ajzak7hana"
          target="_blank"
          rel="noreferrer"
          variants={footerBlock}
          whileHover={{ y: -6, rotate: 0.6 }}
          className="foot-card foot-card-gold group flex flex-col justify-between gap-6 p-7 lg:col-span-4"
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#260d21] text-[#e7c291]">
            <Send className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-display text-4xl leading-tight">نحاول معًا، خطوة بخطوة.</h3>
            <p className="mt-2 text-sm leading-7">
              مجتمع أجزخانة على Telegram: محتوى هادئ، تذكيرات لطيفة، وتجارب طلاب حقيقية.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-bold">
            انضم للمجتمع
            <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />
          </span>
        </motion.a>

        {footerLinks.map(group => (
          <motion.nav
            key={group.title}
            aria-label={group.title}
            variants={footerBlock}
            className={`foot-card p-7 ${group.span}`}
          >
            <h3 className="font-display text-3xl">{group.title}</h3>
            <ul className="mt-5 grid gap-2.5 text-sm">
              {group.links.map(([label, href]) => (
                <li key={href}>
                  <a
                    href={href}
                    {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                    className="foot-link group inline-flex items-center gap-2"
                  >
                    <span className="h-1.5 w-1.5 rotate-45 bg-[#e7c291]/70 transition group-hover:bg-[#e7c291]" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.nav>
        ))}
      </motion.div>

      <div className="mx-auto flex max-w-7xl flex-col gap-4 border-t border-[#fff3e5]/10 px-5 py-6 text-xs text-[#fff3e5]/70 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <span>© ٢٠٢٦ أجزخانة · جميع الحقوق محفوظة · تطوير المهندس عبدالعليم أحمد مِنا</span>
        <a
          href={supportContact.telUrl}
          dir="ltr"
          aria-label={`اتصل بأجزخانة على ${supportContact.displayPhone}`}
          className="inline-flex items-center gap-2 font-bold text-[#fff3e5] transition hover:text-[#e7c291]"
        >
          <PhoneCall className="h-4 w-4 text-[#e7c291]" />
          {supportContact.displayPhone}
        </a>
      </div>
    </footer>
  );
}
