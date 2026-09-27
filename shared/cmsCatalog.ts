export type CmsFieldType = "text" | "textarea";

export type CmsFieldDefinition = {
  key: string;
  label: string;
  defaultValue: string;
  type?: CmsFieldType;
};

export type CmsPageDefinition = {
  key: string;
  title: string;
  path: string;
  description: string;
  seo: {
    title: string;
    description: string;
    keywords: string;
  };
  fields: CmsFieldDefinition[];
};

export const CMS_PAGES: CmsPageDefinition[] = [
  {
    key: "home",
    title: "الصفحة الرئيسية",
    path: "/",
    description: "واجهة أجزخانة التسويقية — كل سطر يظهر للزائر.",
    seo: {
      title: "أجزخانة — منظّم يوم طالب الجامعة",
      description:
        "مساحة عربية واحدة للمذاكرة والعبادة والراحة وغرف الرفقة. مبنية لطالب الجامعة أولًا، وتصلح للثانوية وما بعد التخرج.",
      keywords: "أجزخانة, مذاكرة, طالب جامعة, تركيز, غرف مذاكرة, عبادتي",
    },
    fields: [
      { key: "nav.spaces", label: "قائمة: المساحات", defaultValue: "المساحات" },
      { key: "nav.today", label: "قائمة: اليوم", defaultValue: "اليوم" },
      { key: "nav.ritual", label: "قائمة: إيقاعك", defaultValue: "إيقاعك" },
      { key: "nav.pricing", label: "قائمة: الباقات", defaultValue: "الباقات" },
      { key: "nav.about", label: "قائمة: عن أجزخانة", defaultValue: "عن أجزخانة" },
      { key: "nav.start", label: "زر ابدأ يومك", defaultValue: "ابدأ يومك" },
      { key: "nav.enter", label: "زر ادخل مساحتك", defaultValue: "ادخل مساحتك" },
      { key: "hero.eyebrow", label: "سطر فوق العنوان", defaultValue: "مساحة واحدة تلمّ يومك على مهل" },
      { key: "hero.title", label: "العنوان الرئيسي", defaultValue: "يومك له شكلٌ أجمل" },
      { key: "hero.titleAccent", label: "تكملة العنوان", defaultValue: "حين يكون لك." },
      {
        key: "hero.support",
        label: "الفقرة تحت العنوان",
        type: "textarea",
        defaultValue:
          "مذاكرتك وصلاتك وراحتك في مساحة واحدة تعرف إيقاعك. ابدأ جلسة تركيز في ثانية، واعرف موعد الصلاة قبل أن يفوتك، وذاكر مع دفعتك في غرفة لها مؤقت وهدف.",
      },
      { key: "hero.audience", label: "سطر جمهور الجامعة", defaultValue: "مبنية لطالب الجامعة أولًا، وتسع الثانوية وما بعد التخرج من غير ضجيج." },
      { key: "hero.cta", label: "زر ابدأ مساحتك", defaultValue: "ابدأ يومك مجانًا" },
      { key: "hero.roomsCta", label: "زر غرف الرفقة", defaultValue: "ذاكر مع دفعتك" },
      { key: "hero.preview", label: "زر شاهد يومك", defaultValue: "شاهد يومك" },
      { key: "hero.benefit1", label: "ميزة 1", defaultValue: "مجاني للأبد" },
      { key: "hero.benefit2", label: "ميزة 2", defaultValue: "خصوصيتك أولًا" },
      { key: "hero.benefit3", label: "ميزة 3", defaultValue: "يعمل بلا إنترنت" },
      { key: "identity.kicker", label: "هوية الطالب: السطر الصغير", defaultValue: "لطلاب الجامعة، في كل مرحلة" },
      { key: "identity.title", label: "هوية الطالب: العنوان", defaultValue: "من أول محاضرة إلى مشروع التخرج." },
      {
        key: "identity.text",
        label: "هوية الطالب: الشرح",
        type: "textarea",
        defaultValue: "أجزخانة تجمع مادتك، تركيزك، فريقك، ووقتك الهادئ في مساحة واحدة تعرف إيقاعك.",
      },
      { key: "features.kicker", label: "المساحات: السطر الصغير", defaultValue: "المساحات التي تحتاجها" },
      { key: "features.title", label: "المساحات: العنوان", type: "textarea", defaultValue: "أجزخانة لا تجمع أدوات، بل تجمعك أنت." },
      { key: "features.text", label: "المساحات: الشرح", type: "textarea", defaultValue: "كل مساحة لها دور بسيط، لكنها تعمل مع غيرها في يومك الحقيقي." },
      { key: "feature.study.title", label: "مذاكرتي: العنوان", defaultValue: "مذاكرتي" },
      { key: "feature.study.text", label: "مذاكرتي: النص", type: "textarea", defaultValue: "موادك، محاضراتك، ومهامك في خطّة واضحة لا تترك شيئًا للصدفة." },
      { key: "feature.rest.title", label: "راحتي: العنوان", defaultValue: "راحتي" },
      { key: "feature.rest.text", label: "راحتي: النص", type: "textarea", defaultValue: "استراحة مقصودة، قائمة خفيفة، وعجلة لطيفة تعرف متى تمنحك نفسًا." },
      { key: "feature.worship.title", label: "عبادتي: العنوان", defaultValue: "عبادتي" },
      { key: "feature.worship.text", label: "عبادتي: النص", type: "textarea", defaultValue: "وردك، صلاتك وأذكارك في روتين هادئ يحترم خصوصيتك وإيقاع يومك." },
      { key: "feature.ilm.title", label: "علمي الشرعي: العنوان", defaultValue: "علمي الشرعي" },
      { key: "feature.ilm.text", label: "علمي الشرعي: النص", type: "textarea", defaultValue: "مسارات تعلّم، دروس وملاحظات تحفظ أثر ما تقرأه وتراجعه." },
      { key: "feature.library.title", label: "مكتبتي: العنوان", defaultValue: "مكتبتي" },
      { key: "feature.library.text", label: "مكتبتي: النص", type: "textarea", defaultValue: "روابطك، بودكاستك ومفضلاتك في مكتبة شخصية سهلة الرجوع." },
      { key: "feature.timer.title", label: "التايمر: العنوان", defaultValue: "التايمر" },
      { key: "feature.timer.text", label: "التايمر: النص", type: "textarea", defaultValue: "جلسات تركيز مرنة، صوت بداية ونهاية، وسجل صادق لما أنجزت." },
      { key: "feature.rooms.title", label: "غرف الرفقة: العنوان", defaultValue: "غرف الرفقة" },
      { key: "feature.rooms.text", label: "غرف الرفقة: النص", type: "textarea", defaultValue: "هدف واحد، مؤقت مشترك، ورفاق لا يتركونك في منتصف المسألة." },
      { key: "pricing.kicker", label: "شريط الباقات: السطر الصغير", defaultValue: "الرفقة ليست رفاهية… لكنها تستحق بابًا" },
      { key: "pricing.title", label: "شريط الباقات: العنوان", defaultValue: "يومك مجاني. الغرفة لمن اختار أن لا يذاكر وحده." },
      {
        key: "pricing.text",
        label: "شريط الباقات: الشرح",
        type: "textarea",
        defaultValue: "فردي من أربعين جنيهًا في الشهر. دائرة حتى خمسة بمائة وثمانين. حتى نوفمبر الغرف مفتوحة للجميع كرمًا.",
      },
      { key: "pricing.cta", label: "شريط الباقات: الزر", defaultValue: "قارن الباقات" },
      { key: "footer.blurb", label: "الفوتر: النبذة", type: "textarea", defaultValue: "منصة عربية تجعل الإنتاجية أقرب، والمذاكرة أهدأ، والعبادة جزءًا طبيعيًا من يومك. الغرف للرفقة، ويومك يبقى لك." },
      { key: "footer.contact", label: "الفوتر: تواصل", type: "textarea", defaultValue: "نسعد بتواصلك إلى أن تكتمل حسابات أجزخانة الرسمية." },
    ],
  },
  {
    key: "pricing",
    title: "الباقات",
    path: "/pricing",
    description: "صفحة الأسعار والمنحة ودائرة الدفعة.",
    seo: {
      title: "باقات أجزخانة — غرف الرفقة لطالب الجامعة",
      description: "يومك مجاني. غرف المذاكرة باشتراك فردي أو دائرة دفعة، أو بمنحة أجزخانة إن لزم الأمر.",
      keywords: "باقات أجزخانة, غرف مذاكرة, اشتراك طلاب, منحة أجزخانة",
    },
    fields: [
      { key: "kicker", label: "السطر الصغير", defaultValue: "الغرف من 1 نوفمبر · الباقي مجاني دائمًا" },
      { key: "headline", label: "العنوان", defaultValue: "الرفقة لها باب. يومك يبقى مفتوحًا." },
      {
        key: "subhead",
        label: "الشرح",
        type: "textarea",
        defaultValue:
          "مذاكرتك، عبادتك، مساحتك، وتقويمك مجانًا إلى الأبد. غرف المذاكرة — حيث يجلس الرفاق على هدف واحد — باشتراك بسيط، أو بمنحة أجزخانة إن كان الظرف يقتضي.",
      },
      { key: "individual.kicker", label: "الفردي: السطر", defaultValue: "لنفسك" },
      { key: "individual.title", label: "الفردي: العنوان", defaultValue: "رفيق الغرفة" },
      { key: "individual.promise", label: "الفردي: الوعد", defaultValue: "غرفة تُضيء عندما تقرر أن لا تذاكر وحدك." },
      { key: "org.kicker", label: "الدائرة: السطر", defaultValue: "للدفعة" },
      { key: "org.title", label: "الدائرة: العنوان", defaultValue: "دائرة المذاكرة" },
      { key: "org.promise", label: "الدائرة: الوعد", defaultValue: "حتى خمسة، مؤقت واحد، ومحضر يعرف الجميع الخطوة التالية." },
      { key: "grant.title", label: "المنحة: العنوان", defaultValue: "منحة أجزخانة" },
      {
        key: "grant.text",
        label: "المنحة: النص",
        type: "textarea",
        defaultValue: "لو الظروف مش مناسبة للاشتراك دلوقتي، راسلنا. نفتح الغرف بمنحة أجزخانة — بهدوء، ومن غير ما نسمّي الظرف على الملأ.",
      },
    ],
  },
  {
    key: "rooms",
    title: "غرف المذاكرة",
    path: "/rooms",
    description: "مقدمة صفحة الغرف فقط. منطق الغرف نفسه لا يتغير.",
    seo: {
      title: "غرف المذاكرة — أجزخانة",
      description: "هدف واحد ومؤقت مشترك لدفعتك أو مشروع تخرجك. الغرف مفتوحة حتى 1 نوفمبر.",
      keywords: "غرف مذاكرة, دراسة جماعية, مشروع تخرج, أجزخانة",
    },
    fields: [
      { key: "kicker", label: "السطر الصغير", defaultValue: "حيث لا تكتمل المسألة وحدك" },
      { key: "title", label: "العنوان", defaultValue: "غرف المذاكرة للمقررات والمشاريع." },
      {
        key: "text",
        label: "الشرح",
        type: "textarea",
        defaultValue: "هدف واحد، مؤقت يمشي للجميع، ومحضر يخرجكم أعرف بما تبقّى. إلى 1 نوفمبر الغرف مفتوحة. بعدها الرفقة باشتراك أو منحة أجزخانة.",
      },
    ],
  },
  {
    key: "ajzakhantak",
    title: "أجزخانتك",
    path: "/ajzakhantak",
    description: "قصة التسويف، وكيف صُممت أجزخانة لتعالجه مشكلة بمشكلة.",
    seo: {
      title: "أجزخانتك — كيف تعالج أجزخانة التسويف",
      description: "مؤسس أجزخانة كان بيحب التسويف. هنا كل مشكلة عشناها مع التأجيل، والقرار الهندسي اللي بنيناه في أجزخانة عشان نعالجها.",
      keywords: "التسويف, علاج التسويف, تنظيم المذاكرة, أجزخانة, طلاب الجامعة",
    },
    fields: [
      { key: "hero.kicker", label: "السطر الصغير", defaultValue: "دفتر أجزخانة" },
      { key: "hero.title", label: "العنوان", defaultValue: "مؤسس أجزخانة كان بيحب التسويف." },
      { key: "hero.accent", label: "تكملة العنوان", defaultValue: "لكن انت فرصتك ترتّب أول دفعتك." },
      {
        key: "hero.text",
        label: "الفقرة تحت العنوان",
        type: "textarea",
        defaultValue: "الصفحة دي مش نصايح. دي الورق اللي اتكتب واتشطب واحنا بنبني أجزخانة: كل مشكلة عشناها مع التأجيل، وجنبها القرار اللي خدناه في التصميم عشان متتكررش.",
      },
      {
        key: "letter.body",
        label: "رسالة المؤسس",
        type: "textarea",
        defaultValue: "كنت بأجّل المذاكرة لبكرة، وبكرة لبعده، لحد ما الامتحان يبقى قدامي. مكانش ناقصني وقت، كان ناقصني أول خطوة واضحة، وحد يذاكر معايا، ودليل إني بتقدّم. أجزخانة اتبنت على الورق ده. وانت مش محتاج تستنى زيّي.",
      },
      { key: "letter.signature", label: "توقيع الرسالة", defaultValue: "عبدالعليم، مؤسس أجزخانة" },
      { key: "closing.title", label: "الخاتمة: العنوان", defaultValue: "دورك دلوقتي، مش بكرة." },
    ],
  },
  {
    key: "notfound",
    title: "صفحة 404",
    path: "/404",
    description: "ما يظهر إن ضاع الرابط.",
    seo: {
      title: "الصفحة غير موجودة — أجزخانة",
      description: "هذا المسار ليس في أجزخانة. عد إلى يومك أو الصفحة الرئيسية.",
      keywords: "أجزخانة, 404",
    },
    fields: [
      { key: "code", label: "الرقم", defaultValue: "404" },
      { key: "title", label: "العنوان", defaultValue: "الصفحة غير موجودة" },
      { key: "text", label: "الشرح", type: "textarea", defaultValue: "الصفحة التي تبحث عنها ليست هنا.\nربما نُقلت أو لم تعد موجودة." },
      { key: "cta", label: "زر الرئيسية", defaultValue: "الرئيسية" },
    ],
  },
];

export function getCmsPage(key: string) {
  return CMS_PAGES.find(page => page.key === key);
}

export function getCmsDefault(pageKey: string, fieldKey: string) {
  return getCmsPage(pageKey)?.fields.find(field => field.key === fieldKey)?.defaultValue ?? "";
}
