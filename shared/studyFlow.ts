// Pure study-flow logic: spaced lecture review scheduling, micro-checklist
// steps, and deterministic exam-prep lecture distribution (reserving exam eve
// for light revision only). Kept free of DOM/DB/network code for direct CI tests.

export type LectureMastery = "needs_review" | "partial" | "mastered";

export const LECTURE_REVIEW_DAYS: Readonly<Record<LectureMastery, number>> = {
  needs_review: 1,
  partial: 3,
  mastered: 7,
};

export const LECTURE_MASTERY_META: Readonly<
  Record<LectureMastery, { label: string; emoji: string; nextHint: string }>
> = {
  needs_review: { label: "محتاجة إعادة", emoji: "🔴", nextHint: "مراجعة بعد يوم" },
  partial: { label: "نص نص", emoji: "🟡", nextHint: "مراجعة بعد 3 أيام" },
  mastered: { label: "متقنة", emoji: "🟢", nextHint: "مراجعة بعد أسبوع" },
};

export const LECTURE_MICRO_STEPS = [
  "قراءة سريعة",
  "فهم وتلخيص",
  "حل أسئلة",
  "مراجعة",
] as const;

export function addDaysToDateKey(dateKey: string, days: number): string {
  const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return dateKey;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  dt.setUTCDate(dt.getUTCDate() + Math.round(days));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffDateKeys(fromDateKey: string, toDateKey: string): number {
  const parse = (key: string) => {
    const match = key.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return NaN;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  };
  const a = parse(fromDateKey);
  const b = parse(toDateKey);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

export function computeNextReviewDateKey(fromDateKey: string, mastery: LectureMastery): string {
  return addDaysToDateKey(fromDateKey, LECTURE_REVIEW_DAYS[mastery]);
}

export function isLectureDueForReview(
  nextReviewDateKey: string | null | undefined,
  todayDateKey: string
): boolean {
  if (!nextReviewDateKey) return false;
  return nextReviewDateKey <= todayDateKey;
}

export function countChecklistDone(checklist: readonly boolean[] | undefined): number {
  if (!checklist?.length) return 0;
  let done = 0;
  for (let i = 0; i < LECTURE_MICRO_STEPS.length; i += 1) {
    if (checklist[i]) done += 1;
  }
  return done;
}

export type ExamPlanDay = {
  dateKey: string;
  isRevisionDay: boolean;
  items: string[];
};

export type ExamStudyPlan = {
  subject: string;
  examDateKey: string;
  daysLeft: number;
  totalLectures: number;
  days: ExamPlanDay[];
};

/**
 * Splits unfinished lectures across days between `todayDateKey` and the day
 * before the exam. When at least 2 days remain, the final day (exam eve) is
 * reserved purely for calm revision and past-paper drills.
 */
export function generateExamStudyPlan(input: {
  subject: string;
  examDateKey: string;
  todayDateKey: string;
  lectures: readonly string[];
}): ExamStudyPlan {
  const cleanLectures = input.lectures.map((item) => item.trim()).filter(Boolean);
  const normalizedExamDate = input.examDateKey.slice(0, 10);
  const rawDaysLeft = diffDateKeys(input.todayDateKey, normalizedExamDate);
  const daysLeft = Math.max(0, rawDaysLeft);

  if (daysLeft === 0) {
    return {
      subject: input.subject,
      examDateKey: normalizedExamDate,
      daysLeft: 0,
      totalLectures: cleanLectures.length,
      days: [
        {
          dateKey: input.todayDateKey,
          isRevisionDay: true,
          items: cleanLectures.length
            ? ["مراجعة مركّزة للنقاط الأهم فقط", ...cleanLectures.slice(0, 3)]
            : ["مراجعة خفيفة + قراءة الملخص + نوم بدري"],
        },
      ],
    };
  }

  const reserveEve = daysLeft >= 2;
  const studyDayCount = reserveEve ? daysLeft - 1 : daysLeft;
  const days: ExamPlanDay[] = [];

  for (let d = 0; d < studyDayCount; d += 1) {
    days.push({
      dateKey: addDaysToDateKey(input.todayDateKey, d),
      isRevisionDay: false,
      items: [],
    });
  }

  if (cleanLectures.length > 0 && studyDayCount > 0) {
    const base = Math.floor(cleanLectures.length / studyDayCount);
    const remainder = cleanLectures.length % studyDayCount;
    let cursor = 0;
    for (let d = 0; d < studyDayCount; d += 1) {
      const count = base + (d < remainder ? 1 : 0);
      if (count > 0) {
        days[d].items = cleanLectures.slice(cursor, cursor + count);
        cursor += count;
      } else {
        days[d].isRevisionDay = true;
        days[d].items = ["مراجعة سريعة وحل أسئلة على ما سبق"];
      }
    }
  } else if (studyDayCount > 0) {
    for (const day of days) {
      day.isRevisionDay = true;
      day.items = ["مراجعة + حل أسئلة على المادة"];
    }
  }

  if (reserveEve) {
    days.push({
      dateKey: addDaysToDateKey(input.todayDateKey, daysLeft - 1),
      isRevisionDay: true,
      items: ["ليلة الامتحان: مراجعة شاملة خفيفة + حل نموذج + نوم كافٍ"],
    });
  }

  return {
    subject: input.subject,
    examDateKey: normalizedExamDate,
    daysLeft,
    totalLectures: cleanLectures.length,
    days,
  };
}

export function formatStudyPlanText(plan: ExamStudyPlan): string {
  const header = `📅 خطة مذاكرة ${plan.subject} (الامتحان: ${plan.examDateKey})`;
  const lines = plan.days.map((day, idx) => {
    const tag = day.isRevisionDay ? " · مراجعة" : "";
    return `اليوم ${idx + 1} (${day.dateKey})${tag}: ${day.items.join(" + ")}`;
  });
  return [header, ...lines].join("\n");
}
