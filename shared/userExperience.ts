// Adaptive experience copy and navigation rules by user persona
// (university student, high-school student, or graduate).
//
// Zero database changes: reuses `userCategory` and `studentLevel` already
// stored on `academic_profiles`. Every surface falls back to the classic
// university-student experience when the profile is missing or incomplete.

export type UserExperience = "university" | "high_school" | "graduate";

export type ExperienceProfileInput = {
  userCategory?: string | null;
  studentLevel?: string | null;
} | null | undefined;

export function resolveUserExperience(profile: ExperienceProfileInput): UserExperience {
  if (profile?.userCategory === "graduate") return "graduate";
  if (profile?.studentLevel === "high_school") return "high_school";
  return "university";
}

export function isGraduateProfile(profile: ExperienceProfileInput): boolean {
  return resolveUserExperience(profile) === "graduate";
}

export const SIDEBAR_LABELS_BY_EXPERIENCE: Record<UserExperience, Record<string, string>> = {
  university: {},
  high_school: {
    "/schedule": "جدول الحصص",
  },
  graduate: {
    "/subjects": "مساراتي وكورساتي",
    "/exams": "أهدافي ومواعيدي",
    "/schedule": "جدولي الأسبوعي",
    "/rooms": "غرف الإنجاز",
    "/profile": "ملفي المهني",
  },
};

export function adaptSidebarLabel(
  experience: UserExperience,
  path: string,
  defaultLabel: string
): string {
  return SIDEBAR_LABELS_BY_EXPERIENCE[experience][path] ?? defaultLabel;
}

export function shouldShowSidebarPath(experience: UserExperience, path: string): boolean {
  // GPA tracking only applies to university students.
  if (path === "/gpa" && experience !== "university") return false;
  return true;
}

export function getTodayCopy(experience: UserExperience) {
  if (experience === "graduate") {
    return {
      heroTitle: "يومك، بتوازن يليق بيك.",
      heroSubtitle:
        "الشغل، ساعتك اليومية للتطوير، صلاتك ووردك في إيقاع واحد هادئ — خطوة صغيرة ثابتة تصنع فرقًا كبيرًا.",
      primaryCtaLabel: "افتح مساراتي وكورساتي",
      primaryCtaHref: "/subjects",
      shortcuts: [
        { label: "مساراتي وكورساتي", hint: "رتّب تعلّمك ومهاراتك", href: "/subjects" },
        { label: "غرف الإنجاز", hint: "أنجز مع رفاق مجالك", href: "/rooms" },
        { label: "مساحتي", hint: "دوّن أفكارك وملاحظاتك", href: "/space" },
        { label: "التقويم", hint: "راجع التزامات أسبوعك", href: "/calendar" },
      ],
      goalPlaceholder: "هدف الجلسة: درس من كورس أو فصل من كتاب",
      todayScheduleLabel: "مواعيد النهارده",
      upcomingRoomsKicker: "غرف الإنجاز",
      upcomingRoomsTitle: "جلسات إنجاز قادمة مع رفاقك.",
    };
  }

  return {
    heroTitle: "يومك، كما تريده.",
    heroSubtitle:
      "الصلاة، الجلسة، المهام والورد في إيقاع واحد؛ ابدأ بما تستطيع واترك الباقي لخطوتك التالية.",
    primaryCtaLabel: "افتح خريطة مادتي",
    primaryCtaHref: "/subjects",
    shortcuts: [
      { label: "خريطة المواد", hint: "رتّب مذاكرتك", href: "/subjects" },
      { label: "غرف المذاكرة", hint: "ذاكر مع رفاقك", href: "/rooms" },
      { label: "مساحتي", hint: "نظّم أفكارك", href: "/space" },
      { label: "التقويم", hint: "راجع أسبوعك", href: "/calendar" },
    ],
    goalPlaceholder: "هدف الجلسة: تلخيص محاضرة ٣",
    todayScheduleLabel: "محاضرات النهارده",
    upcomingRoomsKicker: "غرف المذاكرة",
    upcomingRoomsTitle: "جلسات قادمة مع دفعتك.",
  };
}

export const GRADUATE_GROWTH_ANCHORS = [
  { key: "fajr", label: "بعد الفجر" },
  { key: "dhuhr", label: "قبل الظهر" },
  { key: "asr", label: "بعد العصر" },
  { key: "maghrib", label: "بعد المغرب" },
  { key: "isha", label: "بعد العشاء" },
] as const;

export const GRADUATE_GROWTH_DURATIONS = [25, 45, 60] as const;

export const GRADUATE_GROWTH_PRESETS = [
  "درس من كورس جديد",
  "قراءة ٢٠ صفحة",
  "شغل على مشروعي الجانبي",
  "مراجعة شهادة أو مهارة",
] as const;
