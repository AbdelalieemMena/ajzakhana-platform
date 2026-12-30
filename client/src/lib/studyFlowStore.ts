// Client-side localStorage persistence for student study-flow enhancements:
// lecture mastery + spaced review dates, 4-step micro-checklist, last visited
// lecture ("كمّل من حيث وقفت"), daily energy mode, and tomorrow's first task
// ("قفلة اليوم"). Zero DB migrations required.
import {
  computeNextReviewDateKey,
  LECTURE_MICRO_STEPS,
  type LectureMastery,
} from "@shared/studyFlow";

export type EnergyMode = "high" | "medium" | "tired";

export type LectureFlowMeta = {
  mastery?: LectureMastery;
  lastReviewedDate?: string;
  nextReviewDate?: string;
  checklist?: boolean[];
};

export type LastVisitedLecture = {
  subjectId: number;
  subjectTitle: string;
  lectureId: number;
  lectureTitle: string;
  updatedAt: number;
};

export type TomorrowTaskNote = {
  forDateKey: string;
  text: string;
  createdAt: number;
};

export const LECTURE_META_KEY = "ajzakhana-lecture-meta-v1";
export const LAST_LECTURE_KEY = "ajzakhana-last-lecture-v1";
export const ENERGY_MODE_PREFIX = "ajzakhana-energy-mode-v1:";
export const TOMORROW_TASK_KEY = "ajzakhana-tomorrow-task-v1";
export const STUDY_FLOW_EVENT = "ajzakhana-study-flow-changed";

function emit(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(STUDY_FLOW_EVENT, { detail: { key } }));
  } catch {
    /* ignore */
  }
}

export function readAllLectureMeta(): Record<string, LectureFlowMeta> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LECTURE_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, LectureFlowMeta>) : {};
  } catch {
    return {};
  }
}

export function readLectureMeta(lectureId: number): LectureFlowMeta {
  return readAllLectureMeta()[String(lectureId)] ?? {};
}

export function updateLectureMeta(
  lectureId: number,
  patch: Partial<LectureFlowMeta>
): LectureFlowMeta {
  const all = readAllLectureMeta();
  const next: LectureFlowMeta = { ...(all[String(lectureId)] ?? {}), ...patch };
  all[String(lectureId)] = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LECTURE_META_KEY, JSON.stringify(all));
      emit(LECTURE_META_KEY);
    } catch {
      /* ignore */
    }
  }
  return next;
}

export function setLectureMastery(
  lectureId: number,
  mastery: LectureMastery,
  todayDateKey: string
): LectureFlowMeta {
  return updateLectureMeta(lectureId, {
    mastery,
    lastReviewedDate: todayDateKey,
    nextReviewDate: computeNextReviewDateKey(todayDateKey, mastery),
  });
}

export function toggleLectureMicroStep(lectureId: number, stepIndex: number): LectureFlowMeta {
  const current = readLectureMeta(lectureId);
  const checklist = Array.from(
    { length: LECTURE_MICRO_STEPS.length },
    (_, idx) => Boolean(current.checklist?.[idx])
  );
  if (stepIndex >= 0 && stepIndex < checklist.length) {
    checklist[stepIndex] = !checklist[stepIndex];
  }
  return updateLectureMeta(lectureId, { checklist });
}

export function readLastLecture(): LastVisitedLecture | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_LECTURE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastVisitedLecture>;
    if (
      typeof parsed.subjectId !== "number" ||
      typeof parsed.lectureId !== "number" ||
      typeof parsed.lectureTitle !== "string"
    ) {
      return null;
    }
    return {
      subjectId: parsed.subjectId,
      subjectTitle: parsed.subjectTitle ?? "",
      lectureId: parsed.lectureId,
      lectureTitle: parsed.lectureTitle,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function writeLastLecture(entry: Omit<LastVisitedLecture, "updatedAt">): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LAST_LECTURE_KEY,
      JSON.stringify({ ...entry, updatedAt: Date.now() })
    );
    emit(LAST_LECTURE_KEY);
  } catch {
    /* ignore */
  }
}

export function readEnergyMode(dateKey: string): EnergyMode {
  if (typeof window === "undefined") return "medium";
  try {
    const raw = window.localStorage.getItem(`${ENERGY_MODE_PREFIX}${dateKey}`);
    return raw === "high" || raw === "medium" || raw === "tired" ? raw : "medium";
  } catch {
    return "medium";
  }
}

export function writeEnergyMode(dateKey: string, mode: EnergyMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${ENERGY_MODE_PREFIX}${dateKey}`, mode);
    emit(ENERGY_MODE_PREFIX);
  } catch {
    /* ignore */
  }
}

export function readTomorrowTask(): TomorrowTaskNote | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOMORROW_TASK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TomorrowTaskNote>;
    if (typeof parsed.forDateKey !== "string" || typeof parsed.text !== "string" || !parsed.text.trim()) {
      return null;
    }
    return {
      forDateKey: parsed.forDateKey,
      text: parsed.text.trim(),
      createdAt: typeof parsed.createdAt === "number" ? parsed.createdAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function writeTomorrowTask(note: TomorrowTaskNote | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!note) {
      window.localStorage.removeItem(TOMORROW_TASK_KEY);
    } else {
      window.localStorage.setItem(TOMORROW_TASK_KEY, JSON.stringify(note));
    }
    emit(TOMORROW_TASK_KEY);
  } catch {
    /* ignore */
  }
}
