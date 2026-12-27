// Azhar student detection, dual-load balance guidance (Sharia + major/science),
// and lighthearted, respectful, unbiased Egyptian humor for all students.
//
// Zero database changes: reuses `university`, `college`, `highSchoolTrack`, and
// `studentLevel` already stored on `academic_profiles`.

export type AzharProfileInput = {
  userCategory?: string | null;
  studentLevel?: string | null;
  university?: string | null;
  college?: string | null;
  highSchoolTrack?: string | null;
} | null | undefined;

const AZHAR_PATTERN = /(أزهر|ازهر|azhar|معهد|الشريعة والقانون|أصول الدين|اصول الدين|اللغة العربية|الدراسات الإسلامية)/i;

export function isAzharProfile(profile: AzharProfileInput): boolean {
  if (!profile || profile.userCategory === "graduate") return false;
  const hay = [
    profile.university,
    profile.college,
    profile.highSchoolTrack,
  ]
    .filter(Boolean)
    .join(" ");
  if (!hay) return false;
  // Avoid matching technical institutes like "معهد هندسي / تكنولوجي" or "معهد فني صحي"
  if (/معهد\s+(فني|هندسي|تكنولوجي|عالي)/i.test(hay) && !/(أزهر|ازهر|azhar|شريعة|أصول الدين)/i.test(hay)) {
    return false;
  }
  return AZHAR_PATTERN.test(hay);
}

export const AZHAR_HIGH_SCHOOL_SHARIA_SUBJECTS = [
  "القرآن الكريم",
  "الفقه",
  "التوحيد",
  "التفسير",
  "الحديث",
  "النحو",
  "الصرف",
  "البلاغة",
  "الأدب والنصوص",
  "التجويد",
] as const;

export const AZHAR_UNIVERSITY_SHARIA_SUBJECTS = [
  "القرآن الكريم",
  "الفقه",
  "التفسير وعلوم القرآن",
  "الحديث وعلومه",
  "العقيدة",
  "النحو والصرف",
] as const;

export const AZHAR_BALANCE_TIPS = [
  { label: "بعد الفجر", text: "أخف وقت لحفظ القرآن الكريم والمتون — تثبيت أسرع ومجهود أقل." },
  { label: "قبل الظهر", text: "وقت ذهبي لمواد التخصص الثقيلة والمسائل اللي محتاجة تركيز عميق." },
  { label: "بعد العصر", text: "جلسة ٢٥ دقيقة لمادة شرعية أو مراجعة نحو وصرف عشان الضغط ما يتراكمش." },
  { label: "قاعدة ٧٠ / ٣٠", text: "لو ضغوط الكلية عالية الأسبوع ده، خلّي ٧٠٪ للتخصص و٣٠٪ للشرعي… المهم ما تنقطعش." },
] as const;

// Respectful, playful Egyptian humor celebrating the real double load of Azhar
// students — zero mockery, zero bias against general education students.
export const AZHAR_LIGHT_HUMOR = [
  "طالب الأزهر داخل الامتحان بقلب جامد… ومعاه ٢×١: شوية فيزياء وبعدين إعراب «ما لم يُسمَّ فاعله»! ربنا يقويك.",
  "قالوا لك: «تذاكر الكلية ولا الشرعي؟» — وإنت بتبص للاتنين وتقول: «بسم الله نبدأ… والباقي على الله».",
  "لو فاكر إن ١٠ مواد كتير… طالب الأزهر بيصحى يراجع باب الفقه قبل ما يفتح أول محاضرة هندسة أو طب. أبطال والله!",
  "السر عند الأزهري الشاطر مش إنه يذاكر ١٦ ساعة… السر في ربع ساعة قرآن بعد الفجر بتبارك له في اليوم كله.",
  "لما تخلص معادلات الكيمياء وبعدين تلاقي النحو مستنيك في الزاوية: «فكّني من الإعراب دلوقتي… ولا يلا نعربها بالمرة!»",
  "كل الطلاب بيتعبوا، والأزهري بس زايد عليه شيلة الشرعي والعربي — فلو خلّصت نص جدولك النهارده، إنت كده عامل عظمة!",
] as const;

// Equally warm, fun, unbiased humor for general education students.
export const GENERAL_LIGHT_HUMOR = [
  "خطة المذاكرة أول الترم: «هخلص المنهج مرتين». خطة ليلة الامتحان: «يا رب بس نفهم الفهرس!» — ابدأ دلوقتي أحسن.",
  "أصعب معركة مش الامتحان… أصعب معركة إنك تسيب الموبايل وتفتح أول صفحة. وبعدها كله بيسهل!",
  "٢٥ دقيقة تركيز حقيقي أحسن من ٣ ساعات قدام الكتاب بتتأمل في السقف وتعدّ المراوح.",
  "مفيش حد بيتولد منظم… كل الشطار بدأوا بمهمة واحدة صغيرة وكمّلوا بهدوء.",
  "كوباية المية، دعاء قصير، وتليفونك في أوضة تانية… مبروك، إنت كده سبقت نص الدفعة!",
  "المراجعة بتثبّت المعلومة زي ما المية بتثبّت الشاي — شوية شوية من غير غليان زيادة عن اللزوم.",
] as const;

export function pickHumorLine(isAzhar: boolean, seed = 0): string {
  const pool = isAzhar ? AZHAR_LIGHT_HUMOR : GENERAL_LIGHT_HUMOR;
  const idx = Math.abs(Math.floor(seed)) % pool.length;
  return pool[idx];
}

export function dailySeed(dateKey: string): number {
  let sum = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    sum += dateKey.charCodeAt(i);
  }
  return sum;
}
