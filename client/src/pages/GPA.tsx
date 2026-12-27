// Feature 4: GPA and grades.
import React, { useState } from "react";
import { GraduationCap, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconTile, SectionGroup, StatusPill, Surface } from "@/components/ui/surface";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { formatGpa, GPA_BAND_LABELS, gpaBand, GRADE_ORDER, isGrade } from "@shared/gpa";

const BAND_TEXT = {
  strong: "text-[#245640] dark:text-[#8fd3b4]",
  fair: "text-[#6b5027] dark:text-[#d4af5a]",
  weak: "text-[#8a2f38] dark:text-[#f2a7ad]",
  none: "text-[#705466] dark:text-[#ead9dd]",
} as const;

export default function GPA() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const data = trpc.product.gpa.getSemesters.useQuery(undefined, { enabled: Boolean(user) });
  const [name, setName] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));

  const refresh = () => utils.product.gpa.getSemesters.invalidate();
  const addSemester = trpc.product.gpa.addSemester.useMutation({
    onSuccess: () => { setName(""); toast.success("أُضيف الفصل"); void refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const deleteSemester = trpc.product.gpa.deleteSemester.useMutation({
    onSuccess: () => { toast.success("حُذف الفصل"); void refresh(); },
    onError: (e) => toast.error(e.message),
  });

  const cumulative = data.data?.cumulativeGpa ?? null;
  const band = gpaBand(cumulative);

  return (
    <DashboardLayout>
      <main dir="rtl" className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <header>
          <p className="section-kicker text-sm font-bold text-[#9b7b3d]">تقديراتك</p>
          <h1 className="mt-1 font-display text-4xl text-[#371931] dark:text-[#fff3e5]">المعدل التراكمي</h1>
        </header>

        <Surface className="text-center">
          <p className="text-xs font-bold text-[#705466] dark:text-[#ead9dd]">المعدل التراكمي</p>
          <p className={`mt-1 font-display text-6xl leading-none ${BAND_TEXT[band]}`}>
            {formatGpa(cumulative)}
          </p>
          <p className="mt-2 text-sm text-[#705466] dark:text-[#ead9dd]">{GPA_BAND_LABELS[band]}</p>
          {data.data ? (
            <p className="mt-1 text-xs text-[#705466] dark:text-[#ead9dd]">
              {data.data.earnedCredits} من {data.data.totalCredits} ساعة معتمدة
            </p>
          ) : null}
        </Surface>

        <Surface>
          <div className="flex items-start gap-3">
            <IconTile tone="teal"><Plus className="h-5 w-5" /></IconTile>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">فصل جديد</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم الفصل: الأول" aria-label="اسم الفصل" />
                <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} aria-label="السنة" className="sm:w-28" />
                <Button
                  disabled={!name.trim() || addSemester.isPending}
                  onClick={() => addSemester.mutate({ name, year: Number(year) || new Date().getFullYear() })}
                  className="bg-[#371931] text-[#fff3e5] hover:bg-[#5b334f]"
                >
                  إضافة
                </Button>
              </div>
            </div>
          </div>
        </Surface>

        <SectionGroup label="الفصول">
          {data.isLoading ? (
            <Surface><p className="text-sm text-[#705466]">جارٍ التحميل…</p></Surface>
          ) : data.isError ? (
            <Surface>
              <p role="alert" className="text-sm font-bold text-[#371931] dark:text-[#fff3e5]">تعذر تحميل فصولك.</p>
              <button type="button" onClick={() => void data.refetch()} className="mt-3 rounded-full border border-current px-4 py-2 text-sm font-bold text-[#705466] dark:text-[#ead9dd]">إعادة المحاولة</button>
            </Surface>
          ) : !data.data?.semesters.length ? (
            <Surface><p className="text-sm text-[#705466] dark:text-[#ead9dd]">مفيش فصول بعد.</p></Surface>
          ) : (
            <div className="space-y-4">
              {data.data.semesters.map((semester) => (
                <Surface key={semester.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <IconTile tone="plum" size="sm"><GraduationCap className="h-4 w-4" /></IconTile>
                      <div>
                        <h3 className="text-base font-bold text-[#371931] dark:text-[#fff3e5]">
                          {semester.name} · {semester.year}
                        </h3>
                        <p className="text-xs text-[#705466] dark:text-[#ead9dd]">{semester.credits} ساعة</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill tone={gpaBand(semester.gpa) === "weak" ? "danger" : gpaBand(semester.gpa) === "fair" ? "warning" : "success"}>
                        {formatGpa(semester.gpa)}
                      </StatusPill>
                      <Button size="sm" variant="outline" aria-label={`حذف ${semester.name}`} onClick={() => deleteSemester.mutate({ semesterId: semester.id })}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CourseList semesterId={semester.id} courses={semester.courses} onChange={refresh} />
                </Surface>
              ))}
            </div>
          )}
        </SectionGroup>
      </main>
    </DashboardLayout>
  );
}

function CourseList({
  semesterId,
  courses,
  onChange,
}: {
  semesterId: number;
  courses: Array<{ id: number; name: string; creditHours: number; grade: string | null }>;
  onChange: () => void;
}) {
  const [name, setName] = useState("");
  const [credits, setCredits] = useState("3");
  const addCourse = trpc.product.gpa.addCourse.useMutation({
    onSuccess: () => { setName(""); onChange(); },
    onError: (e) => toast.error(e.message),
  });
  const updateCourse = trpc.product.gpa.updateCourse.useMutation({
    onSuccess: onChange,
    onError: (e) => toast.error(e.message),
  });
  const deleteCourse = trpc.product.gpa.deleteCourse.useMutation({
    onSuccess: onChange,
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mt-3">
      {courses.length ? (
        <ul className="divide-y divide-[#371931]/8 dark:divide-white/10">
          {courses.map((course) => (
            <li key={course.id} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1 truncate text-sm text-[#371931] dark:text-[#fff3e5]">{course.name}</span>
              <span className="shrink-0 text-xs text-[#705466] dark:text-[#ead9dd]">{course.creditHours} س</span>
              <select
                aria-label={`تقدير ${course.name}`}
                value={course.grade ?? ""}
                // The select only ever offers GRADE_ORDER or the blank, but
                // its value is typed as a plain string; narrow it rather than
                // widening the input schema, which is what validates it.
                onChange={(e) => updateCourse.mutate({
                  courseId: course.id,
                  grade: isGrade(e.target.value) ? e.target.value : null,
                })}
                className="h-8 shrink-0 rounded-lg border border-[#371931]/12 bg-white px-2 text-xs dark:border-white/15 dark:bg-white/10 dark:text-[#fff3e5]"
              >
                <option className="text-[#371931]" value="">—</option>
                {GRADE_ORDER.map((grade) => <option className="text-[#371931]" key={grade} value={grade}>{grade}</option>)}
              </select>
              <button
                type="button"
                aria-label={`حذف ${course.name}`}
                onClick={() => deleteCourse.mutate({ courseId: course.id })}
                className="shrink-0 text-[#A33B45]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم المقرر" aria-label="اسم المقرر" className="h-9 text-xs" />
        <Input type="number" min="1" max="12" value={credits} onChange={(e) => setCredits(e.target.value)} aria-label="الساعات" className="h-9 w-24 text-xs" />
        <Button
          size="sm"
          disabled={!name.trim() || addCourse.isPending}
          onClick={() => addCourse.mutate({ semesterId, name, creditHours: Number(credits) || 3 })}
          className="h-9 bg-ajzakhana-teal text-white hover:bg-ajzakhana-teal-dark"
        >
          مقرر
        </Button>
      </div>
    </div>
  );
}
