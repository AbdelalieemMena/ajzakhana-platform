export const ACTIVATION_DISMISS_KEY = "ajzakhana-activation-done";

export const ACTIVATION_YEARS = [
  "الأولى",
  "الثانية",
  "الثالثة",
  "الرابعة",
  "الخامسة",
  "امتياز",
  "دراسات عليا",
] as const;

export const ACTIVATION_SEMESTERS = ["الأول", "الثاني", "صيفي"] as const;

export type ActivationStep = "college" | "subject" | "session";

export type ActivationStudySubject = {
  totalFocusMinutes?: number | null;
  items?: Array<{ itemType: string }>;
};

export function summarizeStudyForActivation(subjects: ActivationStudySubject[]) {
  return {
    subjectCount: subjects.length,
    lectureCount: subjects.reduce(
      (sum, subject) =>
        sum + (subject.items?.filter((item) => item.itemType === "lecture").length ?? 0),
      0
    ),
    lifetimeFocusMinutes: subjects.reduce(
      (sum, subject) => sum + (subject.totalFocusMinutes ?? 0),
      0
    ),
  };
}

export function nextActivationStep(input: {
  hasAcademicProfile: boolean;
  subjectCount: number;
  lectureCount: number;
  lifetimeFocusMinutes: number;
  dismissed?: boolean;
}): ActivationStep | null {
  if (input.dismissed) return null;
  if (!input.hasAcademicProfile) return "college";
  if (input.subjectCount === 0 || input.lectureCount === 0) return "subject";
  if (input.lifetimeFocusMinutes <= 0) return "session";
  return null;
}

export function readActivationDismissed(storage?: Pick<Storage, "getItem"> | null) {
  try {
    const store = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
    return store?.getItem(ACTIVATION_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeActivationDismissed(storage?: Pick<Storage, "setItem"> | null) {
  try {
    const store = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
    store?.setItem(ACTIVATION_DISMISS_KEY, "1");
  } catch {
    /* storage may be unavailable */
  }
}
