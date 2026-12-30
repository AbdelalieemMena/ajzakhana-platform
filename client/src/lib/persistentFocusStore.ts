// Persistent focus/break timer state, distraction pad ("ركن التشتّت"), and
// daily reflection log — stored purely in localStorage with custom-event sync
// so the timer keeps running as the student moves between /today, /flashcards,
// /subjects, and /rooms. Zero DB migrations and zero paid services.

export type FocusPhase = "focus" | "break";
export type FocusQuality = "great" | "ok" | "distracted";

export type PersistedFocusSession = {
  phase: FocusPhase;
  selectedMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  finished: boolean;
  endsAt?: number;
  label?: string;
  subjectName?: string;
  originPath?: string;
  updatedAt: number;
};

export type DistractionItem = {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
};

export type DailyFocusReflection = {
  id: string;
  minutes: number;
  quality: FocusQuality;
  note?: string;
  at: number;
};

export type DailyFocusLog = {
  date: string; // YYYY-MM-DD local
  sessions: DailyFocusReflection[];
};

export const ACTIVE_FOCUS_KEY = "ajzakhana-active-focus-v1";
export const DISTRACTION_PAD_KEY = "ajzakhana-distraction-pad-v1";
export const DAILY_FOCUS_LOG_KEY = "ajzakhana-daily-focus-log-v1";
export const FOCUS_STORE_EVENT = "ajzakhana-focus-store-changed";

export const FOCUS_PRESETS: ReadonlyArray<{
  minutes: number;
  breakMinutes: number;
  label: string;
  hint: string;
}> = [
  { minutes: 5, breakMinutes: 2, label: "5 د", hint: "مكسّل؟ ابدأ بيها" },
  { minutes: 25, breakMinutes: 5, label: "25 / 5", hint: "بومودورو متوازن" },
  { minutes: 50, breakMinutes: 10, label: "50 / 10", hint: "تركيز عميق" },
];

export const BREAK_TIPS: readonly string[] = [
  "اشرب كوب ميّه وقوم حرّك رجلك دقيقة.",
  "ريّح عينك: بص على حاجة بعيدة 20 ثانية.",
  "فرّد ضهرك وكتافك وخُد 3 أنفاس عميقة وهادية.",
  "فرصة لذكر خفيف: سبحان الله وبحمده، سبحان الله العظيم.",
  "ابعد عن السوشيال ميديا في الاستراحة عشان ترجع بنفس الصفاء.",
];

export function getRecommendedBreakMinutes(focusMinutes: number): number {
  if (focusMinutes <= 10) return 2;
  if (focusMinutes < 45) return 5;
  return 10;
}

export function pickBreakTip(seed = 0): string {
  const index = Math.abs(Math.floor(seed)) % BREAK_TIPS.length;
  return BREAK_TIPS[index];
}

export function localDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeRemainingSeconds(session: PersistedFocusSession, now = Date.now()): number {
  if (!session.isRunning || session.endsAt === undefined) return Math.max(0, session.remainingSeconds);
  return Math.max(0, Math.ceil((session.endsAt - now) / 1000));
}

function emitChange(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(FOCUS_STORE_EVENT, { detail: { key } }));
  } catch {
    /* ignore */
  }
}

export function readPersistedFocus(): PersistedFocusSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_FOCUS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedFocusSession>;
    if (
      (parsed.phase !== "focus" && parsed.phase !== "break") ||
      typeof parsed.selectedMinutes !== "number" ||
      typeof parsed.remainingSeconds !== "number"
    ) {
      return null;
    }
    return {
      phase: parsed.phase,
      selectedMinutes: Math.max(1, Math.min(240, Math.round(parsed.selectedMinutes))),
      remainingSeconds: Math.max(0, Math.round(parsed.remainingSeconds)),
      isRunning: Boolean(parsed.isRunning),
      finished: Boolean(parsed.finished),
      endsAt: typeof parsed.endsAt === "number" ? parsed.endsAt : undefined,
      label: typeof parsed.label === "string" ? parsed.label : undefined,
      subjectName: typeof parsed.subjectName === "string" ? parsed.subjectName : undefined,
      originPath: typeof parsed.originPath === "string" ? parsed.originPath : undefined,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function writePersistedFocus(session: PersistedFocusSession | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(ACTIVE_FOCUS_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_FOCUS_KEY, JSON.stringify(session));
    }
    emitChange(ACTIVE_FOCUS_KEY);
  } catch {
    /* storage may be unavailable */
  }
}

export function readDistractionPad(): DistractionItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DISTRACTION_PAD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DistractionItem =>
        Boolean(item) && typeof item.id === "string" && typeof item.text === "string"
    );
  } catch {
    return [];
  }
}

export function writeDistractionPad(items: DistractionItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DISTRACTION_PAD_KEY, JSON.stringify(items.slice(0, 40)));
    emitChange(DISTRACTION_PAD_KEY);
  } catch {
    /* storage may be unavailable */
  }
}

export function readDailyFocusLog(now = new Date()): DailyFocusLog {
  const today = localDateKey(now);
  if (typeof window === "undefined") return { date: today, sessions: [] };
  try {
    const raw = window.localStorage.getItem(DAILY_FOCUS_LOG_KEY);
    if (!raw) return { date: today, sessions: [] };
    const parsed = JSON.parse(raw) as Partial<DailyFocusLog>;
    if (parsed.date !== today || !Array.isArray(parsed.sessions)) {
      return { date: today, sessions: [] };
    }
    return { date: today, sessions: parsed.sessions };
  } catch {
    return { date: today, sessions: [] };
  }
}

export function appendDailyFocusReflection(entry: Omit<DailyFocusReflection, "id" | "at">): DailyFocusLog {
  const log = readDailyFocusLog();
  const next: DailyFocusLog = {
    date: log.date,
    sessions: [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        at: Date.now(),
        ...entry,
      },
      ...log.sessions,
    ].slice(0, 50),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DAILY_FOCUS_LOG_KEY, JSON.stringify(next));
      emitChange(DAILY_FOCUS_LOG_KEY);
    } catch {
      /* storage may be unavailable */
    }
  }
  return next;
}
