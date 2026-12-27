import React, { useMemo, useState } from "react";
import { BookOpen, ChevronLeft, GraduationCap, TimerReset } from "lucide-react";
import { toast } from "sonner";
import { FocusTimer } from "@/components/FocusTimer";
import { trpc } from "@/lib/trpc";
import type { UserExperience } from "@shared/userExperience";
import {
  ACTIVATION_SEMESTERS,
  ACTIVATION_YEARS,
  nextActivationStep,
  readActivationDismissed,
  summarizeStudyForActivation,
  writeActivationDismissed,
} from "@shared/activation";

type SubjectLike = {
  id: number;
  title: string;
  totalFocusMinutes?: number | null;
  items: Array<{ id: number; title: string; itemType: string }>;
};

export default function FirstDayActivation({
  hasAcademicProfile,
  subjects,
  soundEnabled,
  soundVolume,
  experience = "university",
  onReadyToFocus,
  onCompleteSession,
}: {
  hasAcademicProfile: boolean;
  subjects: SubjectLike[];
  soundEnabled: boolean;
  soundVolume: number;
  experience?: UserExperience;
  onReadyToFocus: (input: { subjectId: string; subjectItemId: string; goal: string }) => void;
  onCompleteSession: (durationMinutes: number, linked?: { subjectId?: string; subjectItemId?: string; goal?: string }) => void;
}) {
  const isGrad = experience === "graduate";
  const isHs = experience === "high_school";
  const utils = trpc.useUtils();
  const saveAcademic = trpc.profile.saveAcademic.useMutation();
  const addSubject = trpc.product.study.addSubject.useMutation();
  const addItem = trpc.product.study.addItem.useMutation();
  const [dismissed, setDismissed] = useState(() => readActivationDismissed());
  const [college, setCollege] = useState("");
  const [department, setDepartment] = useState("");
  const [academicYear, setAcademicYear] = useState("الأولى");
  const [semester, setSemester] = useState("الأول");
  const [subjectTitle, setSubjectTitle] = useState("");
  const [lectureTitle, setLectureTitle] = useState(
    isGrad ? "أول درس أو هدف" : isHs ? "أول حصة" : "المحاضرة الأولى"
  );
  const [goal, setGoal] = useState("");

  const summary = useMemo(() => summarizeStudyForActivation(subjects), [subjects]);
  const step = nextActivationStep({
    hasAcademicProfile,
    subjectCount: summary.subjectCount,
    lectureCount: summary.lectureCount,
    lifetimeFocusMinutes: summary.lifetimeFocusMinutes,
    dismissed,
  });

  const firstLecture = subjects[0]?.items.find((item) => item.itemType === "lecture");

  const dismiss = () => {
    writeActivationDismissed();
    setDismissed(true);
  };

  const saveCollege = async () => {
    if (college.trim().length < 2 || department.trim().length < 2) {
      toast.error("اكتب الكلية والقسم أولًا.");
      return;
    }
    try {
      await saveAcademic.mutateAsync({ college, department, academicYear, semester });
      await utils.profile.getAcademic.invalidate();
      toast.success("اتحفظت كليتك. نكمّل بمادة واحدة.");
    } catch {
      toast.error("تعذر حفظ الملف الأكاديمي الآن.");
    }
  };

  const saveSubject = async () => {
    if (subjectTitle.trim().length < 2 || lectureTitle.trim().length < 2) {
      toast.error("اكتب اسم المادة وأول محاضرة.");
      return;
    }
    try {
      const created = await addSubject.mutateAsync({ title: subjectTitle.trim(), color: "#705466" });
      let subjectId: number | null = created?.id ?? null;
      if (!subjectId) {
        await utils.product.study.list.invalidate();
        const list = await utils.product.study.list.fetch();
        subjectId = list.find((item) => item.title === subjectTitle.trim())?.id ?? null;
      }
      if (subjectId == null) throw new Error("missing-subject");
      const item = await addItem.mutateAsync({
        subjectId,
        title: lectureTitle.trim(),
        itemType: "lecture",
        scheduledFor: null,
      });
      await utils.product.study.list.invalidate();
      const sessionGoal = `مذاكرة: ${lectureTitle.trim()}`;
      setGoal(sessionGoal);
      onReadyToFocus({
        subjectId: String(subjectId),
        subjectItemId: item?.id ? String(item.id) : "",
        goal: sessionGoal,
      });
      toast.success("المادة والمحاضرة جاهزتان. ابدأ جلسة خمس وعشرين دقيقة.");
    } catch {
      toast.error("تعذر إنشاء المادة الآن.");
    }
  };

  const startSession = () => {
    const linkedSubject = subjects[0];
    const lecture = firstLecture;
    const sessionGoal = goal.trim() || (lecture ? `مذاكرة: ${lecture.title}` : "أول جلسة تركيز");
    if (sessionGoal.length < 2) {
      toast.error("اكتب هدف الجلسة قبل البدء.");
      return;
    }
    setGoal(sessionGoal);
    onReadyToFocus({
      subjectId: linkedSubject ? String(linkedSubject.id) : "",
      subjectItemId: lecture ? String(lecture.id) : "",
      goal: sessionGoal,
    });
  };

  if (!step) return null;

  return (
    <section
      aria-label="تفعيل أول يوم"
      className="overflow-hidden rounded-[2rem] border border-[#9b7b3d]/25 bg-[#371931] p-6 text-[#fff3e5] shadow-[0_20px_60px_rgba(55,25,49,.16)] sm:p-7"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-sm font-bold text-[#9b7b3d]">أول يومك في ثلاث دقائق</p>
          <h2 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
            {isGrad ? "مسارك، هدفك، ثم جلسة." : isHs ? "مادتك، حصتك، ثم جلسة." : "كلية، مادة، ثم جلسة."}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-7 text-[#ead9dd]">
            {isGrad
              ? "ده يكفي عشان تحس بأثر أجزخانة: مسار تطوير واضح، هدف محدد، وخمس وعشرون دقيقة تركيز."
              : "هذا يكفي لتلمس أثر أجزخانة: ملف جامعي، محاضرة لها زمن، وخمس وعشرون دقيقة تركيز."}
          </p>
        </div>
        <ol className="flex shrink-0 gap-2 text-xs font-bold">
          {(["college", "subject", "session"] as const).map((key, index) => (
            <li
              key={key}
              className={`rounded-full px-3 py-1.5 ${step === key ? "bg-[#9b7b3d] text-[#371931]" : "bg-white/10 text-[#ead9dd]"}`}
            >
              {index + 1}
            </li>
          ))}
        </ol>
      </div>

      {step === "college" ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-[#ead9dd]">
            الكلية
            <input value={college} onChange={(event) => setCollege(event.target.value)} placeholder="مثال: كلية الصيدلة" className="mt-2 w-full rounded-xl border border-white/10 bg-white/10 px-3 py-2.5 text-sm text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/70" />
          </label>
          <label className="text-xs font-bold text-[#ead9dd]">
            القسم
            <input value={department} onChange={(event) => setDepartment(event.target.value)} placeholder="مثال: صيدلة إكلينيكية" className="mt-2 w-full rounded-xl border border-white/10 bg-white/10 px-3 py-2.5 text-sm text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/70" />
          </label>
          <label className="text-xs font-bold text-[#ead9dd]">
            السنة
            <select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-white/10 px-3 py-2.5 text-sm text-[#fff3e5] outline-none">
              {ACTIVATION_YEARS.map((year) => <option key={year} value={year} className="text-[#371931]">{year}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-[#ead9dd]">
            الترم
            <select value={semester} onChange={(event) => setSemester(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-white/10 px-3 py-2.5 text-sm text-[#fff3e5] outline-none">
              {ACTIVATION_SEMESTERS.map((item) => <option key={item} value={item} className="text-[#371931]">{item}</option>)}
            </select>
          </label>
          <button type="button" disabled={saveAcademic.isPending} onClick={() => void saveCollege()} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#9b7b3d] px-5 py-3 text-sm font-bold text-[#371931] sm:col-span-2">
            <GraduationCap className="h-4 w-4" /> {saveAcademic.isPending ? "جارٍ الحفظ…" : "احفظ وكمل للمادة"}
          </button>
        </div>
      ) : null}

      {step === "subject" ? (
        <div className="mt-6 grid gap-3">
          <label className="text-xs font-bold text-[#ead9dd]">
            {isGrad ? "أول كورس أو مسار تطوير" : "أول مادة هذا الترم"}
            <input
              value={subjectTitle}
              onChange={(event) => setSubjectTitle(event.target.value)}
              placeholder={isGrad ? "مثال: تطوير مهارة أو شهادة مهنية" : "مثال: علم الأدوية"}
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/10 px-3 py-2.5 text-sm text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/70"
            />
          </label>
          <label className="text-xs font-bold text-[#ead9dd]">
            {isGrad ? "أول درس أو مهمة" : isHs ? "أول حصة" : "أول محاضرة"}
            <input
              value={lectureTitle}
              onChange={(event) => setLectureTitle(event.target.value)}
              placeholder={isGrad ? "مثال: الوحدة الأولى أو فصل من كتاب" : "مثال: الجهاز العصبي"}
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/10 px-3 py-2.5 text-sm text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/70"
            />
          </label>
          <button type="button" disabled={addSubject.isPending || addItem.isPending} onClick={() => void saveSubject()} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#9b7b3d] px-5 py-3 text-sm font-bold text-[#371931]">
            <BookOpen className="h-4 w-4" />{" "}
            {addSubject.isPending || addItem.isPending
              ? "جارٍ التجهيز…"
              : isGrad
                ? "أضف المسار وافتح الجلسة"
                : "أضف المادة وافتح الجلسة"}
          </button>
        </div>
      ) : null}

      {step === "session" ? (
        <div className="mt-6 space-y-4">
          <p className="text-sm leading-7 text-[#ead9dd]">
            {firstLecture ? `محاضرتك: ${firstLecture.title}. اكتب هدفًا قصيرًا وابدأ خمسًا وعشرين دقيقة.` : "اكتب هدف الجلسة ثم ابدأ."}
          </p>
          <input
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            onBlur={startSession}
            placeholder={firstLecture ? `مذاكرة: ${firstLecture.title}` : "هدف الجلسة"}
            className="w-full rounded-xl border border-white/10 bg-white/10 px-3 py-2.5 text-sm text-[#fff3e5] outline-none placeholder:text-[#ead9dd]/70"
          />
          <div className="rounded-[1.5rem] bg-[#fff3e5] p-4 text-[#371931]">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#705466]">
              <TimerReset className="h-4 w-4" /> جلسة سريعة 25 د
            </div>
            <FocusTimer
              initialMinutes={25}
              compact
              soundEnabled={soundEnabled}
              soundVolume={soundVolume}
              canStart={Boolean((goal.trim() || firstLecture?.title || "").length >= 2)}
              onStartBlocked={() => toast.error("اكتب هدف الجلسة قبل البدء.")}
              onComplete={(minutes) => {
                const linkedSubject = subjects[0];
                const lecture = firstLecture;
                const sessionGoal = goal.trim() || (lecture ? `مذاكرة: ${lecture.title}` : "أول جلسة تركيز");
                const linked = {
                  subjectId: linkedSubject ? String(linkedSubject.id) : "",
                  subjectItemId: lecture ? String(lecture.id) : "",
                  goal: sessionGoal,
                };
                onReadyToFocus(linked);
                onCompleteSession(minutes, linked);
                writeActivationDismissed();
                setDismissed(true);
              }}
            />
          </div>
        </div>
      ) : null}

      <button type="button" onClick={dismiss} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#ead9dd]/80">
        سأرتّب يومي لاحقًا <ChevronLeft className="h-3.5 w-3.5" />
      </button>
    </section>
  );
}
