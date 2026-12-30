// Single source of truth for Ajzakhana "What's New" in-app notifications.
//
// Add a new entry at the TOP of APP_UPDATES whenever a feature or fix ships:
// every user automatically receives an unread badge on the updates bell and a
// gentle one-time toast linking straight to the feature. Zero DB migration and
// zero paid push infrastructure (NFR-CST-01).

export type AppUpdateBadge = "جديد" | "تحديث" | "إصلاح";

export type AppUpdateEntry = {
  id: string;
  date: string;
  badge: AppUpdateBadge;
  title: string;
  summary: string;
  href: string;
  ctaLabel?: string;
};

export const APP_UPDATES: readonly AppUpdateEntry[] = [
  {
    id: "2026-12-30-full-study-flow",
    date: "2026-12-30",
    badge: "جديد",
    title: "إتقان المحاضرات + خطة الامتحان الذكية + طاقة النهاردة وقفلة اليوم",
    summary: "علّم مستوى إتقان كل محاضرة (🔴/🟡/🟢) عشان تطلع لك مراجعتها تلقائيًا في لوحة اليوم، قسّمها لـ 4 خطوات صغيرة، وزّع المحاضرات قبل الامتحان بضغطة، واختر طاقتك النهاردة وقفلة يومك قبل النوم.",
    href: "/today",
    ctaLabel: "افتح لوحة اليوم",
  },
  {
    id: "2026-12-30-focus-flow-upgrade",
    date: "2026-12-30",
    badge: "جديد",
    title: "تطوير فلو المذاكرة: مؤقت عائم + ركن التشتّت + بطاقة فورية",
    summary: "المؤقت بقى يكمل معاك وأنت بتتنقل بين الصفحات، مع أزرار (5 د لكسر التسويف / 25 / 50)، استراحة تلقائية، ركن التشتّت، وتقييم 10 ثوانٍ بعد الجلسة تقدر تحوّله لبطاقة مراجعة بضغطة.",
    href: "/today#focus-timer",
    ctaLabel: "جرّبه الآن",
  },
  {
    id: "2026-12-27-adhan-alerts",
    date: "2026-12-27",
    badge: "جديد",
    title: "تنبيهات الأذان وصوت الصلاة في أجزخانة",
    summary: "فعّل إشعارات الأذان وصوت الأذان أو نغمة هادئة وقت كل صلاة مباشرة من الإعدادات — وتذكير وقت الأذان نفسه عبر بوت Telegram لما تقفل المتصفح.",
    href: "/settings",
    ctaLabel: "إعدادات الأذان",
  },
  {
    id: "2026-12-27-welcome-dua",
    date: "2026-12-27",
    badge: "جديد",
    title: "رسالة ترحيب ودعاء نبوي بالكاركتر",
    summary: "أول ما مستخدم جديد ينضم لأجزخانة، رفيقنا بيستقبله بترحيب دافئ ودعاء من أدعية النبي ﷺ يفرح قلبه — وكمان عند ربط بوت Telegram.",
    href: "/today",
    ctaLabel: "افتح لوحة اليوم",
  },
  {
    id: "2026-12-27-ctrl-k-search",
    date: "2026-12-27",
    badge: "جديد",
    title: "بحث سريع (Ctrl+K) في كل أجزخانة",
    summary: "دوّر فورًا على أي صفحة، مادة، محاضرة، امتحان، حزمة بطاقات أو غرفة من السايدبار أو بضغطة Ctrl+K.",
    href: "/today",
    ctaLabel: "جرّبها الآن",
  },
  {
    id: "2026-12-27-referrals-good-guide",
    date: "2026-12-27",
    badge: "جديد",
    title: "عدّاد الدعوات وشارة «دالّ على الخير»",
    summary: "اعرف كام طالب أو رفيق انضم لأجزخانة عن طريق رابطك في ملفك الشخصي، وافتح شارة «دالّ على الخير».",
    href: "/profile",
    ctaLabel: "افتح ملفي",
  },
  {
    id: "2026-12-27-telegram-today-next",
    date: "2026-12-27",
    badge: "جديد",
    title: "أوامر /today و /next على بوت Telegram",
    summary: "ابعت /today للبوت لملخص مهامك وبطاقاتك، أو /next لمعرفة محاضرات اليوم وأقرب امتحان — مع تذكيرات SM-2 الصباحية.",
    href: "/settings",
    ctaLabel: "إعدادات Telegram",
  },
  {
    id: "2026-12-27-azhar-balance",
    date: "2026-12-27",
    badge: "جديد",
    title: "كارت توازن طالب الأزهر + محتوى يومي لطيف",
    summary: "راعينا حمل المواد الشرعية والعربية مع مواد الكلية/التخصص لطلاب الأزهر، وضفنا بسمة يومية خفيفة بدون أي تحيّز.",
    href: "/today",
    ctaLabel: "افتح لوحة اليوم",
  },
  {
    id: "2026-12-27-deck-sharing",
    date: "2026-12-27",
    badge: "جديد",
    title: "مشاركة حزم البطاقات مع الدفعة",
    summary: "اعمل لينك مشاركة لأي مجموعة بطاقات وابعته لجروب دفعتك؛ صحابك يقدروا يعاينوها ويضيفوها لحسابهم بضغطة واحدة.",
    href: "/flashcards",
    ctaLabel: "افتح البطاقات",
  },
  {
    id: "2026-12-27-exam-sprint",
    date: "2026-12-27",
    badge: "جديد",
    title: "وضع «ليلة الامتحان» بدون تشتيت",
    summary: "شاشة هادية بعدّاد تنازلي ودعاء المذاكرة ومؤقت 45 دقيقة وأولويات المحاضرات الأقل تركيزًا + البطاقات المستحقة.",
    href: "/exams",
    ctaLabel: "افتح الامتحانات",
  },
  {
    id: "2026-12-27-ambient-audio",
    date: "2026-12-27",
    badge: "جديد",
    title: "أصوات خلفية هادية جوه مؤقت التركيز",
    summary: "اختر مطر هادئ، ضوضاء دافئة، أو نسيم هادئ مباشرة جوه المؤقت — بتشتغل بدون إنترنت وتقف تلقائيًا عند الإيقاف.",
    href: "/today#focus-timer",
    ctaLabel: "جرّب المؤقت",
  },
  {
    id: "2026-12-27-story-card",
    date: "2026-12-27",
    badge: "جديد",
    title: "بطاقة Story أسبوعية بالكاركتر",
    summary: "نزّل أو شارك صورة إنجاز أسبوعك (وقت تركيزك وسلسلتك فقط — بدون أي بيانات عبادة) مباشرة من صفحة تحليلاتك.",
    href: "/analytics",
    ctaLabel: "افتح تحليلاتي",
  },
  {
    id: "2026-12-27-high-school-card",
    date: "2026-12-27",
    badge: "تحديث",
    title: "وضع الثانوية العامة حسب الشعبة",
    summary: "مواد مخصصة لـ علمي علوم / علمي رياضة / أدبي مع عدّاد أقرب امتحان وجلسة مراجعة سريعة على لوحة اليوم.",
    href: "/today",
    ctaLabel: "استكشف",
  },
  {
    id: "2026-12-27-fixes-analytics-subjects",
    date: "2026-12-27",
    badge: "إصلاح",
    title: "إصلاح تحليلات الأسبوع وتواريخ الامتحانات",
    summary: "استبدلنا رسم التحليلات برسم SVG سريع وخفيف، وصلحنا حفظ تواريخ الامتحانات وتحسين ألوان الوضع الليلي في كل الصفحات.",
    href: "/subjects",
    ctaLabel: "راجع موادك",
  },
];

export const UPDATES_SEEN_KEY = "ajzakhana-updates-seen-v1";

export function countUnreadUpdates(
  seenIds: ReadonlySet<string>,
  updates: readonly AppUpdateEntry[] = APP_UPDATES
): number {
  let count = 0;
  for (const item of updates) {
    if (!seenIds.has(item.id)) count += 1;
  }
  return count;
}

export function getLatestUnreadUpdate(
  seenIds: ReadonlySet<string>,
  updates: readonly AppUpdateEntry[] = APP_UPDATES
): AppUpdateEntry | null {
  return updates.find((item) => !seenIds.has(item.id)) ?? null;
}

export function parseSeenUpdateIds(raw: string | null | undefined): Set<string> {
  if (!raw) return new Set();
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((entry): entry is string => typeof entry === "string"));
  } catch {
    return new Set();
  }
}
