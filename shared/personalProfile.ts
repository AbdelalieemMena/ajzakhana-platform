// Personal profile options & helpers for Ajzakhana onboarding.
//
// Keeps the lists purely static and Arabic-first (Egyptian universities,
// colleges, high-school tracks, common graduate fields) with an explicit
// "أخرى" (other) option everywhere so nobody feels left out.

export const OTHER_OPTION = "__other__";

export type UserCategory = "student" | "graduate";
export type StudentLevel = "high_school" | "university";

export const EGYPTIAN_UNIVERSITIES = [
  "جامعة القاهرة",
  "جامعة عين شمس",
  "جامعة الإسكندرية",
  "جامعة المنصورة",
  "جامعة أسيوط",
  "جامعة طنطا",
  "جامعة الزقازيق",
  "جامعة حلوان",
  "جامعة المنيا",
  "جامعة بنها",
  "جامعة بني سويف",
  "جامعة الفيوم",
  "جامعة قناة السويس",
  "جامعة جنوب الوادي",
  "جامعة سوهاج",
  "جامعة كفر الشيخ",
  "جامعة المنوفية",
  "جامعة بورسعيد",
  "جامعة دمياط",
  "جامعة أسوان",
  "جامعة السويس",
  "جامعة مدينة السادات",
  "جامعة العريش",
  "جامعة مطروح",
  "جامعة الوادي الجديد",
  "جامعة الأقصر",
  "جامعة الأزهر",
  "الجامعة الأمريكية بالقاهرة (AUC)",
  "الجامعة الألمانية بالقاهرة (GUC)",
  "الجامعة البريطانية في مصر (BUE)",
  "جامعة مصر للعلوم والتكنولوجيا (MUST)",
  "جامعة 6 أكتوبر",
  "جامعة المستقبل",
  "جامعة النيل",
  "مدينة زويل للعلوم والتكنولوجيا",
  "الأكاديمية العربية للعلوم والتكنولوجيا",
  "جامعة الجلالة",
  "جامعة العلمين الدولية",
  "جامعة الملك سلمان الدولية",
  "جامعة المنصورة الجديدة",
  "جامعة فاروس بالإسكندرية",
  "الجامعة المصرية الروسية",
] as const;

export const EGYPTIAN_COLLEGES = [
  "كلية الطب البشري",
  "كلية طب الأسنان",
  "كلية الصيدلة",
  "كلية العلاج الطبيعي",
  "كلية الطب البيطري",
  "كلية التمريض",
  "كلية العلوم الطبية التطبيقية",
  "كلية الهندسة",
  "كلية الحاسبات والذكاء الاصطناعي",
  "كلية العلوم",
  "كلية الزراعة",
  "كلية التجارة",
  "كلية الحقوق",
  "كلية الآداب",
  "كلية التربية",
  "كلية التربية النوعية",
  "كلية الإعلام",
  "كلية الاقتصاد والعلوم السياسية",
  "كلية الألسن",
  "كلية الفنون الجميلة",
  "كلية الفنون التطبيقية",
  "كلية السياحة والفنادق",
  "كلية الآثار",
  "كلية الخدمة الاجتماعية",
  "كلية دار العلوم",
  "كلية الشريعة والقانون",
  "كلية أصول الدين",
  "كلية اللغة العربية",
  "كلية التخطيط الإقليمي والعمراني",
  "كلية التربية الرياضية",
  "معهد فني صحي",
  "معهد هندسي / تكنولوجي",
] as const;

export const UNIVERSITY_YEARS = [
  "الفرقة الإعدادية",
  "الفرقة الأولى",
  "الفرقة الثانية",
  "الفرقة الثالثة",
  "الفرقة الرابعة",
  "الفرقة الخامسة",
  "الفرقة السادسة",
  "سنة الامتياز",
  "دراسات عليا / ماجستير / دكتوراه",
] as const;

export const UNIVERSITY_SEMESTERS = [
  "الفصل الأول",
  "الفصل الثاني",
  "الفصل الصيفي",
] as const;

export const HIGH_SCHOOL_GRADES = [
  "الصف الأول الثانوي",
  "الصف الثاني الثانوي",
  "الصف الثالث الثانوي (ثانوية عامة)",
] as const;

export const HIGH_SCHOOL_TRACKS = [
  "علمي علوم",
  "علمي رياضة",
  "أدبي",
  "عام (لسه ما اتخصصتش)",
  "أزهري علمي",
  "أزهري أدبي",
  "دولي (IG / American)",
] as const;

export const GRADUATE_FIELDS = [
  "طبيب / امتياز / نائب",
  "صيدلي",
  "طبيب أسنان",
  "أخصائي علاج طبيعي",
  "مهندس برمجيات / مبرمج",
  "مهندس (مدني / كهرباء / ميكانيكا / عمارة)",
  "محاسب / مالية",
  "محامي / قانوني",
  "معلم / أكاديمي / باحث",
  "مصمم / مونتير / صناعة محتوى",
  "تسويق / مبيعات",
  "موارد بشرية (HR)",
  "عمل حر (Freelancer)",
  "رائد أعمال / صاحب مشروع",
  "باحث عن عمل / في مرحلة تحضير",
] as const;

export type PersonalProfileData = {
  userCategory?: UserCategory | string | null;
  studentLevel?: StudentLevel | string | null;
  university?: string | null;
  college?: string | null;
  department?: string | null;
  academicYear?: string | null;
  semester?: string | null;
  highSchoolTrack?: string | null;
  jobTitle?: string | null;
  workplace?: string | null;
  bio?: string | null;
};

/**
 * Turns the student's chosen dropdown value + optional "other" text into the
 * persisted string. Empty/whitespace becomes "".
 */
export function resolveOptionValue(selected: string, custom: string): string {
  if (selected === OTHER_OPTION) return custom.trim();
  return selected.trim();
}

/**
 * Initializes dropdown + custom text from an already-saved value so editing
 * an "other" entry keeps it in the custom input instead of dropping it.
 */
export function splitOptionValue(
  saved: string | null | undefined,
  options: readonly string[]
): { selected: string; custom: string } {
  const value = (saved ?? "").trim();
  if (!value) return { selected: "", custom: "" };
  if (options.includes(value)) return { selected: value, custom: "" };
  return { selected: OTHER_OPTION, custom: value };
}

/**
 * Builds a single warm Arabic subtitle summarizing who the user is, used on
 * the profile header and personalized greeting.
 */
export function formatPersonalIdentityLine(profile: PersonalProfileData | null | undefined): string | null {
  if (!profile) return null;
  const category = profile.userCategory ?? "student";
  if (category === "graduate") {
    const job = profile.jobTitle?.trim();
    const place = profile.workplace?.trim();
    if (job && place) return `${job} · ${place}`;
    if (job) return job;
    if (place) return `خريج · ${place}`;
    return "خريج";
  }
  if (profile.studentLevel === "high_school") {
    const parts = [profile.academicYear?.trim(), profile.highSchoolTrack?.trim()].filter(Boolean);
    return parts.length ? parts.join(" · ") : "طالب ثانوي";
  }
  const parts = [profile.college?.trim(), profile.university?.trim(), profile.academicYear?.trim()].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

/**
 * Builds the `academic_profiles` row values from a flexible student or
 * graduate submission, keeping `college`, `department`, `academicYear` and
 * `semester` non-empty so room discovery and legacy queries keep working.
 */
export function normalizeProfileForStorage(input: {
  userCategory: UserCategory;
  studentLevel?: StudentLevel | null;
  university?: string | null;
  college?: string | null;
  department?: string | null;
  academicYear?: string | null;
  semester?: string | null;
  highSchoolTrack?: string | null;
  jobTitle?: string | null;
  workplace?: string | null;
  bio?: string | null;
}) {
  const clean = (v: string | null | undefined) => (v ?? "").trim();

  if (input.userCategory === "graduate") {
    const jobTitle = clean(input.jobTitle);
    const workplace = clean(input.workplace);
    const bio = clean(input.bio);
    return {
      userCategory: "graduate" as const,
      studentLevel: null,
      university: null,
      college: clean(input.college) || "خريج",
      department: jobTitle || clean(input.department) || "عام",
      academicYear: "خريج",
      semester: workplace || clean(input.semester) || "—",
      highSchoolTrack: null,
      jobTitle: jobTitle || null,
      workplace: workplace || null,
      bio: bio || null,
    };
  }

  if (input.studentLevel === "high_school") {
    const track = clean(input.highSchoolTrack);
    const grade = clean(input.academicYear) || "المرحلة الثانوية";
    const school = clean(input.university);
    const bio = clean(input.bio);
    return {
      userCategory: "student" as const,
      studentLevel: "high_school" as const,
      university: school || null,
      college: "ثانوي",
      department: track || clean(input.department) || "عام",
      academicYear: grade,
      semester: clean(input.semester) || "الفصل الأول",
      highSchoolTrack: track || null,
      jobTitle: null,
      workplace: null,
      bio: bio || null,
    };
  }

  const university = clean(input.university);
  const college = clean(input.college);
  const department = clean(input.department) || college || "عام";
  const academicYear = clean(input.academicYear) || "غير محدد";
  const semester = clean(input.semester) || "الفصل الأول";
  const bio = clean(input.bio);

  return {
    userCategory: "student" as const,
    studentLevel: "university" as const,
    university: university || null,
    college,
    department,
    academicYear,
    semester,
    highSchoolTrack: null,
    jobTitle: null,
    workplace: null,
    bio: bio || null,
  };
}
