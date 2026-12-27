// Personal profile form + first-entry onboarding modal.
//
// Asks every user entering Ajzakhana whether they are a student (high school
// or university) or a graduate, with Egyptian dropdown lists and an explicit
// "أخرى" (other) field everywhere, plus a personal bio space for graduates and
// students alike so the platform feels truly theirs.
import React, { useEffect, useState } from "react";
import { Briefcase, GraduationCap, School, Sparkles, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { brandMascot } from "@/lib/brandAssets";
import { trpc } from "@/lib/trpc";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { isAzharProfile } from "@shared/azharSupport";
import {
  EGYPTIAN_COLLEGES,
  EGYPTIAN_UNIVERSITIES,
  GRADUATE_FIELDS,
  HIGH_SCHOOL_GRADES,
  HIGH_SCHOOL_TRACKS,
  OTHER_OPTION,
  UNIVERSITY_SEMESTERS,
  UNIVERSITY_YEARS,
  resolveOptionValue,
  splitOptionValue,
  type StudentLevel,
  type UserCategory,
} from "@shared/personalProfile";

const SKIP_KEY = "ajzakhana-onboarding-skipped";
const fieldClass =
  "mt-1.5 w-full rounded-2xl border border-[#371931]/12 bg-[#ead9dd]/70 px-4 py-2.5 text-sm text-[#371931] outline-none transition focus:border-[#9b7b3d] focus:ring-2 focus:ring-[#9b7b3d]/15 dark:border-white/10 dark:bg-[#2a1525] dark:text-[#fff3e5]";

function SelectWithOther({
  label,
  options,
  selected,
  custom,
  placeholder,
  otherPlaceholder,
  onSelectChange,
  onCustomChange,
}: {
  label: string;
  options: readonly string[];
  selected: string;
  custom: string;
  placeholder: string;
  otherPlaceholder: string;
  onSelectChange: (value: string) => void;
  onCustomChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-[#5b334f] dark:text-[#ead9dd]">
        {label}
        <select
          value={selected}
          onChange={(event) => onSelectChange(event.target.value)}
          className={fieldClass}
        >
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
          <option value={OTHER_OPTION}>أخرى (اكتب بنفسك)</option>
        </select>
      </label>
      {selected === OTHER_OPTION ? (
        <input
          type="text"
          value={custom}
          onChange={(event) => onCustomChange(event.target.value)}
          placeholder={otherPlaceholder}
          className={fieldClass}
        />
      ) : null}
    </div>
  );
}

export function PersonalProfileForm({
  onSaved,
  onSkip,
  submitLabel = "احفظ بياناتي",
}: {
  onSaved?: () => void;
  onSkip?: () => void;
  submitLabel?: string;
}) {
  const utils = trpc.useUtils();
  const profileQuery = trpc.profile.getAcademic.useQuery();
  const savePersonal = trpc.profile.savePersonal.useMutation({
    onSuccess: async () => {
      await utils.profile.getAcademic.invalidate();
      toast.success("اتحفظت بياناتك — أجزخانة دلوقتي على مقاسك");
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "تعذر حفظ البيانات الآن."),
  });

  const [category, setCategory] = useState<UserCategory>("student");
  const [studentLevel, setStudentLevel] = useState<StudentLevel>("university");

  const [uniSel, setUniSel] = useState("");
  const [uniCustom, setUniCustom] = useState("");
  const [collegeSel, setCollegeSel] = useState("");
  const [collegeCustom, setCollegeCustom] = useState("");
  const [department, setDepartment] = useState("");
  const [yearSel, setYearSel] = useState("");
  const [yearCustom, setYearCustom] = useState("");
  const [semester, setSemester] = useState<string>(UNIVERSITY_SEMESTERS[0]);

  const [hsGrade, setHsGrade] = useState<string>(HIGH_SCHOOL_GRADES[2]);
  const [hsTrackSel, setHsTrackSel] = useState("");
  const [hsTrackCustom, setHsTrackCustom] = useState("");
  const [schoolName, setSchoolName] = useState("");

  const [jobSel, setJobSel] = useState("");
  const [jobCustom, setJobCustom] = useState("");
  const [workplace, setWorkplace] = useState("");

  const [bio, setBio] = useState("");

  useEffect(() => {
    const data = profileQuery.data as Record<string, string | null | undefined> | null | undefined;
    if (!data) return;
    const savedCategory: UserCategory = data.userCategory === "graduate" ? "graduate" : "student";
    setCategory(savedCategory);
    if (savedCategory === "graduate") {
      const job = splitOptionValue(data.jobTitle, GRADUATE_FIELDS);
      setJobSel(job.selected);
      setJobCustom(job.custom);
      setWorkplace(data.workplace ?? "");
    } else if (data.studentLevel === "high_school") {
      setStudentLevel("high_school");
      setHsGrade(data.academicYear || HIGH_SCHOOL_GRADES[2]);
      const track = splitOptionValue(data.highSchoolTrack, HIGH_SCHOOL_TRACKS);
      setHsTrackSel(track.selected);
      setHsTrackCustom(track.custom);
      setSchoolName(data.university ?? "");
    } else {
      setStudentLevel("university");
      const uni = splitOptionValue(data.university, EGYPTIAN_UNIVERSITIES);
      setUniSel(uni.selected);
      setUniCustom(uni.custom);
      const col = splitOptionValue(data.college, EGYPTIAN_COLLEGES);
      setCollegeSel(col.selected);
      setCollegeCustom(col.custom);
      setDepartment(data.department ?? "");
      const yr = splitOptionValue(data.academicYear, UNIVERSITY_YEARS);
      setYearSel(yr.selected);
      setYearCustom(yr.custom);
      setSemester(data.semester || UNIVERSITY_SEMESTERS[0]);
    }
    setBio(data.bio ?? "");
  }, [profileQuery.data]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (category === "graduate") {
      const jobTitle = resolveOptionValue(jobSel, jobCustom);
      if (jobTitle.length < 2) {
        toast.error("اختَر شغلك الحالي أو اكتبه بنفسك.");
        return;
      }
      savePersonal.mutate({
        userCategory: "graduate",
        jobTitle,
        workplace: workplace.trim() || null,
        bio: bio.trim() || null,
      });
      return;
    }

    if (studentLevel === "high_school") {
      const track = resolveOptionValue(hsTrackSel, hsTrackCustom);
      savePersonal.mutate({
        userCategory: "student",
        studentLevel: "high_school",
        academicYear: hsGrade || HIGH_SCHOOL_GRADES[2],
        highSchoolTrack: track || null,
        university: schoolName.trim() || null,
        bio: bio.trim() || null,
      });
      return;
    }

    const university = resolveOptionValue(uniSel, uniCustom);
    const college = resolveOptionValue(collegeSel, collegeCustom);
    const academicYear = resolveOptionValue(yearSel, yearCustom);
    if (university.length < 2) {
      toast.error("اختَر جامعتك أو اكتبها بنفسك.");
      return;
    }
    if (college.length < 2) {
      toast.error("اختَر كليتك أو اكتبها بنفسك.");
      return;
    }
    savePersonal.mutate({
      userCategory: "student",
      studentLevel: "university",
      university,
      college,
      department: department.trim() || college,
      academicYear: academicYear || "غير محدد",
      semester: semester || UNIVERSITY_SEMESTERS[0],
      bio: bio.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 text-right" dir="rtl">
      <div>
        <p className="mb-2 text-xs font-bold text-[#9b7b3d]">إنت حاليًا…</p>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="حالتك الحالية">
          <button
            type="button"
            role="radio"
            aria-checked={category === "student"}
            onClick={() => setCategory("student")}
            className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-bold transition ${
              category === "student"
                ? "border-[#371931] bg-[#371931] text-[#fff3e5] dark:border-[#9b7b3d] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
                : "border-[#371931]/12 bg-white/70 text-[#5b334f] hover:border-[#9b7b3d] dark:border-white/10 dark:bg-white/5 dark:text-[#ead9dd]"
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            طالب
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={category === "graduate"}
            onClick={() => setCategory("graduate")}
            className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-bold transition ${
              category === "graduate"
                ? "border-[#371931] bg-[#371931] text-[#fff3e5] dark:border-[#9b7b3d] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
                : "border-[#371931]/12 bg-white/70 text-[#5b334f] hover:border-[#9b7b3d] dark:border-white/10 dark:bg-white/5 dark:text-[#ead9dd]"
            }`}
          >
            <Briefcase className="h-4 w-4" />
            خريج
          </button>
        </div>
      </div>

      {category === "student" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="المرحلة الدراسية">
            <button
              type="button"
              role="radio"
              aria-checked={studentLevel === "university"}
              onClick={() => setStudentLevel("university")}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                studentLevel === "university"
                  ? "border-ajzakhana-teal bg-ajzakhana-teal/12 text-[#371931] dark:border-ajzakhana-teal-dark dark:text-[#fff3e5]"
                  : "border-[#371931]/10 bg-white/60 text-[#705466] dark:border-white/10 dark:bg-white/5 dark:text-[#ead9dd]"
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              طالب جامعي
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={studentLevel === "high_school"}
              onClick={() => setStudentLevel("high_school")}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                studentLevel === "high_school"
                  ? "border-ajzakhana-teal bg-ajzakhana-teal/12 text-[#371931] dark:border-ajzakhana-teal-dark dark:text-[#fff3e5]"
                  : "border-[#371931]/10 bg-white/60 text-[#705466] dark:border-white/10 dark:bg-white/5 dark:text-[#ead9dd]"
              }`}
            >
              <School className="h-4 w-4" />
              طالب ثانوي
            </button>
          </div>

          {studentLevel === "university" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectWithOther
                label="الجامعة"
                options={EGYPTIAN_UNIVERSITIES}
                selected={uniSel}
                custom={uniCustom}
                placeholder="اختَر جامعتك…"
                otherPlaceholder="اكتب اسم جامعتك أو معهدك"
                onSelectChange={setUniSel}
                onCustomChange={setUniCustom}
              />
              <SelectWithOther
                label="الكلية"
                options={EGYPTIAN_COLLEGES}
                selected={collegeSel}
                custom={collegeCustom}
                placeholder="اختَر كليتك…"
                otherPlaceholder="اكتب اسم كليتك"
                onSelectChange={setCollegeSel}
                onCustomChange={setCollegeCustom}
              />
              <label className="block text-xs font-bold text-[#5b334f] dark:text-[#ead9dd]">
                القسم / التخصص (اختياري)
                <input
                  type="text"
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                  placeholder="مثال: طب بشري، صيدلة إكلينيكية، حاسبات"
                  className={fieldClass}
                />
              </label>
              <SelectWithOther
                label="الفرقة / السنة"
                options={UNIVERSITY_YEARS}
                selected={yearSel}
                custom={yearCustom}
                placeholder="اختَر فرقتك…"
                otherPlaceholder="اكتب السنة الدراسية"
                onSelectChange={setYearSel}
                onCustomChange={setYearCustom}
              />
              <label className="block text-xs font-bold text-[#5b334f] sm:col-span-2 dark:text-[#ead9dd]">
                الفصل الدراسي
                <select
                  value={semester}
                  onChange={(event) => setSemester(event.target.value)}
                  className={fieldClass}
                >
                  {UNIVERSITY_SEMESTERS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-[#5b334f] dark:text-[#ead9dd]">
                الصف الدراسي
                <select
                  value={hsGrade}
                  onChange={(event) => setHsGrade(event.target.value)}
                  className={fieldClass}
                >
                  {HIGH_SCHOOL_GRADES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
              <SelectWithOther
                label="الشعبة"
                options={HIGH_SCHOOL_TRACKS}
                selected={hsTrackSel}
                custom={hsTrackCustom}
                placeholder="اختَر شعبتك…"
                otherPlaceholder="اكتب شعبتك أو نظام دراستك"
                onSelectChange={setHsTrackSel}
                onCustomChange={setHsTrackCustom}
              />
              <label className="block text-xs font-bold text-[#5b334f] sm:col-span-2 dark:text-[#ead9dd]">
                اسم المدرسة أو المعهد الأزهري (اختياري)
                <input
                  type="text"
                  value={schoolName}
                  onChange={(event) => setSchoolName(event.target.value)}
                  placeholder="مثال: مدرسة النيل الثانوية أو معهد أزهري"
                  className={fieldClass}
                />
              </label>
            </div>
          )}
          {isAzharProfile({
            userCategory: "student",
            studentLevel,
            university: studentLevel === "high_school" ? schoolName : resolveOptionValue(uniSel, uniCustom),
            college: resolveOptionValue(collegeSel, collegeCustom),
            highSchoolTrack: resolveOptionValue(hsTrackSel, hsTrackCustom),
          }) ? (
            <p className="rounded-2xl border border-[#d4af5a]/35 bg-[#371931]/5 px-4 py-2.5 text-xs font-bold leading-6 text-[#5b334f] dark:bg-white/10 dark:text-[#d4af5a]">
              ✨ أهلًا بطالب الأزهر! هنراعِي معاك توازن المواد الشرعية والعربية مع مواد {studentLevel === "high_school" ? "تخصصك" : "كليتك"} جوه لوحة اليوم.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectWithOther
            label="شغال إيه دلوقتي؟"
            options={GRADUATE_FIELDS}
            selected={jobSel}
            custom={jobCustom}
            placeholder="اختَر مجالك…"
            otherPlaceholder="اكتب مسماك الوظيفي أو مجالك"
            onSelectChange={setJobSel}
            onCustomChange={setJobCustom}
          />
          <label className="block text-xs font-bold text-[#5b334f] dark:text-[#ead9dd]">
            شغال فين؟ (اختياري)
            <input
              type="text"
              value={workplace}
              onChange={(event) => setWorkplace(event.target.value)}
              placeholder="مثال: مستشفى، صيدلية، شركة، شغل حر…"
              className={fieldClass}
            />
          </label>
        </div>
      )}

      <label className="block text-xs font-bold text-[#5b334f] dark:text-[#ead9dd]">
        مساحتك الشخصية — احكي عن نفسك وأهدافك (اختياري)
        <textarea
          rows={3}
          maxLength={600}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          placeholder={
            category === "graduate"
              ? "اكتب عن شغلك، الكورسات أو الشهادات اللي بتحضّر لها، وأهدافك الفترة الجاية…"
              : "اكتب هدفك الترم ده، المواد اللي بتحبها أو حابب تركّز عليها…"
          }
          className={fieldClass}
        />
        <span className="mt-1 block text-[11px] font-normal text-[#705466] dark:text-[#ead9dd]/75">
          {bio.length}/600 — بتظهر لك إنت فقط في صفحتك الشخصية عشان أجزخانة تفضل على مقاسك.
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {onSkip ? (
          <button
            type="button"
            onClick={onSkip}
            className="rounded-full px-4 py-2.5 text-xs font-bold text-[#705466] hover:text-[#371931] dark:text-[#ead9dd]"
          >
            لاحقًا
          </button>
        ) : null}
        <Button
          type="submit"
          disabled={savePersonal.isPending}
          className="rounded-full bg-[#371931] px-6 py-2.5 text-sm font-bold text-[#fff3e5] hover:bg-[#5b334f] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
        >
          {savePersonal.isPending ? "جارٍ الحفظ…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function PersonalProfileCard() {
  return (
    <section
      className="rounded-[2rem] border border-[#371931]/10 bg-white/55 p-6 shadow-[0_18px_50px_rgba(55,25,49,.05)] dark:border-white/10 dark:bg-white/[.06]"
      dir="rtl"
    >
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#371931]/10 text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]">
          <UserRound className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-bold text-[#9b7b3d]">هويتك في أجزخانة</p>
          <h2 className="mt-1 font-display text-3xl text-[#371931] dark:text-[#fff3e5]">أجزخانة بتاعتك إنت</h2>
          <p className="mt-1 text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">
            عرّفنا بنفسك — طالب ثانوي، جامعي، أو خريج — عشان نقرّبك من غرف دفعتك وتبقى مساحتك على مقاسك.
          </p>
        </div>
      </div>
      <PersonalProfileForm submitLabel="احفظ هويتي" />
    </section>
  );
}

function readOnboardingSkipped(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(SKIP_KEY) === "true";
  } catch {
    return false;
  }
}

export function ProfileOnboardingModal() {
  const { user } = useAuth();
  const profileQuery = trpc.profile.getAcademic.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const [skipped, setSkipped] = useState<boolean>(() => readOnboardingSkipped());

  const open =
    Boolean(user) &&
    !profileQuery.isLoading &&
    !profileQuery.isError &&
    !profileQuery.data &&
    !skipped;

  if (!open) return null;

  const dismiss = () => {
    setSkipped(true);
    try {
      window.sessionStorage.setItem(SKIP_KEY, "true");
    } catch {
      /* sessionStorage may be unavailable */
    }
  };

  const firstName = user?.name?.trim().split(/\s+/)[0];

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) dismiss(); }}>
      <DialogContent
        className="max-h-[90vh] max-w-2xl overflow-y-auto border-[#371931]/15 bg-[#fff3e5] p-0 text-right shadow-[0_28px_90px_rgba(55,25,49,.3)] dark:border-white/10 dark:bg-[#2a1525]"
        dir="rtl"
      >
        <DialogHeader className="border-b border-[#371931]/10 bg-[#371931] px-6 py-5 text-right sm:text-right">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#d4af5a]">
                <Sparkles className="h-3.5 w-3.5" />
                أهلًا بيك{firstName ? ` يا ${firstName}` : ""} في أجزخانة
              </p>
              <DialogTitle className="mt-1 font-display text-3xl text-[#fff3e5]">
                خلّينا نظبّطها على مقاسك
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm text-[#ead9dd]">
                دقيقة واحدة نعرف فيها إنت طالب ولا خريج، وتقدر تعدّلها في أي وقت من الإعدادات.
              </DialogDescription>
            </div>
            <div className="relative shrink-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-1 rounded-full bg-[radial-gradient(circle,rgba(139,194,186,.32)_0%,transparent_72%)] blur-lg"
              />
              <picture className="relative block">
                <source srcSet={brandMascot.webp} type="image/webp" />
                <img
                  src={brandMascot.png}
                  alt="رفيق أجزخانة"
                  className="tour-mascot-float h-16 w-16 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,.4)] sm:h-24 sm:w-24"
                  width={96}
                  height={96}
                />
              </picture>
            </div>
          </div>
        </DialogHeader>
        <div className="p-6">
          <PersonalProfileForm
            submitLabel="ابدأ أجزخانتي"
            onSaved={dismiss}
            onSkip={dismiss}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
