// FR-ROM-11..17: the cohort layer on top of a study room.
//
// Everything here is pure. That is the point: the behavioural coverage for the
// college-discovery features lives in a Postgres-guarded suite that CI skips,
// and FEATURES.md records that as a real gap. Keeping the day boundaries, the
// week reset and the rhythm arithmetic in functions that need no database means
// the parts most likely to be wrong are the parts CI actually runs.
//
// Every date in this layer is an Africa/Cairo YYYY-MM-DD, the same shape as
// daily_worship.dateKey, so the "resets at midnight" and "resets each Monday"
// promises are comparisons at read time rather than scheduled jobs.

export const CAIRO_TIMEZONE = "Africa/Cairo";

/** FR-ROM-11: a single field, and short enough to answer on a phone. */
export const REFLECTION_MAX_LENGTH = 140;

/**
 * FR-ROM-11: the board unlocks when everyone has answered, or after this, so
 * one member who closed the tab cannot hold the room shut.
 */
export const SILENT_MODE_TIMEOUT_MS = 2 * 60 * 1000;

export const CHALLENGE_TEXT_MAX_LENGTH = 220;

export const CHALLENGE_STATUSES = ["done", "in_progress", "missed"] as const;
export type ChallengeStatus = (typeof CHALLENGE_STATUSES)[number];

// FR-ROM-12 is explicit that the signal is an icon and nothing else: no text,
// no chat. The label exists only for screen readers.
export const CHALLENGE_STATUS_DISPLAY: Record<ChallengeStatus, { icon: string; label: string }> = {
  done: { icon: "✅", label: "أنجزته اليوم" },
  in_progress: { icon: "🔄", label: "جارٍ" },
  missed: { icon: "❌", label: "فاتني اليوم" },
};

export function isChallengeStatus(value: unknown): value is ChallengeStatus {
  return typeof value === "string" && (CHALLENGE_STATUSES as readonly string[]).includes(value);
}

/**
 * The Africa/Cairo calendar date of an instant, as YYYY-MM-DD.
 *
 * en-CA because it formats as YYYY-MM-DD; building the string from parts rather
 * than slicing toISOString, which would give the UTC date and put every hour
 * after 22:00 Cairo on the wrong day.
 */
export function cairoDateKey(value: Date = new Date(), timezone: string = CAIRO_TIMEZONE): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(value);
    const field = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
    const key = `${field("year")}-${field("month")}-${field("day")}`;
    return DATE_KEY_PATTERN.test(key) ? key : value.toISOString().slice(0, 10);
  } catch {
    // An unknown timezone must not take the room's status display down with it.
    return value.toISOString().slice(0, 10);
  }
}

export const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_KEY_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * FR-ROM-12: the Monday of the ISO week a date falls in. Sunday belongs to the
 * week that has just ended, not the one about to start — getUTCDay() calls
 * Sunday 0, which would otherwise roll it forward a week.
 *
 * Computed in UTC on a date-only string, so it never crosses a day boundary of
 * its own while working out which week it is in.
 */
export function weekStartDateKey(dateKey: string): string {
  if (!isDateKey(dateKey)) throw new Error(`Invalid date key: ${dateKey}`);
  const date = new Date(`${dateKey}T00:00:00Z`);
  const weekday = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - (weekday === 0 ? 6 : weekday - 1));
  return date.toISOString().slice(0, 10);
}

/** FR-ROM-12: the current week in Cairo terms, which is what resets on Monday. */
export function currentWeekStart(now: Date = new Date(), timezone: string = CAIRO_TIMEZONE): string {
  return weekStartDateKey(cairoDateKey(now, timezone));
}

export function isCurrentWeek(weekStart: string, now: Date = new Date(), timezone: string = CAIRO_TIMEZONE): boolean {
  return isDateKey(weekStart) && weekStart === currentWeekStart(now, timezone);
}

// ---------------------------------------------------------------------------
// FR-ROM-17 — cohort rhythm
// ---------------------------------------------------------------------------

export type CohortRhythmScore = {
  /** Members whose day holds both a focus session and a worship entry. */
  complete: number;
  /** Members counted at all today: membership minus anyone marked absent. */
  total: number;
  /** Members excluded by FR-ROM-16, surfaced so the drop in `total` is legible. */
  absent: number;
};

/**
 * FR-ROM-17. A rhythm day is a focus session *and* a worship entry for the same
 * member on the same Cairo day — the product's own definition of the north
 * star, reused rather than re-invented here.
 *
 * FR-ROM-16 members leave the denominator entirely. Counting an absence as a
 * miss would make the safe absence cost the room something, which is the exact
 * pressure the requirement exists to remove.
 */
export function summarizeCohortRhythm(input: {
  memberIds: readonly number[];
  absentMemberIds: readonly number[];
  focusMemberIds: readonly number[];
  worshipMemberIds: readonly number[];
}): CohortRhythmScore {
  // Deduped to an array rather than iterated as a Set: the client tsconfig
  // targets below es2015, where `for...of` over a Set does not compile.
  const seen = new Set<number>();
  const members: number[] = [];
  for (const id of input.memberIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    members.push(id);
  }
  const absent = new Set(input.absentMemberIds.filter((id) => seen.has(id)));
  const focus = new Set(input.focusMemberIds);
  const worship = new Set(input.worshipMemberIds);

  let complete = 0;
  for (const id of members) {
    if (absent.has(id)) continue;
    if (focus.has(id) && worship.has(id)) complete += 1;
  }
  return { complete, total: members.length - absent.size, absent: absent.size };
}

/** The room card's single line. No individual scores: FR-ROM-17 says so. */
export function describeCohortRhythm(score: CohortRhythmScore): string {
  if (score.total === 0) {
    return score.absent > 0 ? "كل الأعضاء غائبون اليوم" : "لا أعضاء بعد";
  }
  return `${score.complete} من ${score.total} أعضاء اكتمل إيقاعهم اليوم`;
}

// ---------------------------------------------------------------------------
// FR-ROM-15 — scheduling
// ---------------------------------------------------------------------------

export function isFutureSchedule(scheduledAt: Date | string, now: Date = new Date()): boolean {
  const at = scheduledAt instanceof Date ? scheduledAt : new Date(scheduledAt);
  return !Number.isNaN(at.getTime()) && at.getTime() > now.getTime();
}

/**
 * FR-ROM-15's banner text. Formatted in Cairo regardless of the viewer's own
 * clock: the session happens at one time for the whole room, and a member
 * travelling should read the same banner as everyone else.
 */
export function describeScheduledSession(scheduledAt: Date | string, timezone: string = CAIRO_TIMEZONE): string {
  const at = scheduledAt instanceof Date ? scheduledAt : new Date(scheduledAt);
  if (Number.isNaN(at.getTime())) return "";
  try {
    const day = new Intl.DateTimeFormat("ar-EG", { timeZone: timezone, weekday: "long", day: "numeric", month: "long" }).format(at);
    const time = new Intl.DateTimeFormat("ar-EG", { timeZone: timezone, hour: "numeric", minute: "2-digit", hour12: true }).format(at);
    return `${day} · ${time}`;
  } catch {
    return at.toISOString().slice(0, 16).replace("T", " ");
  }
}

// ---------------------------------------------------------------------------
// FR-ROM-11 — silent mode
// ---------------------------------------------------------------------------

export function normalizeReflection(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, REFLECTION_MAX_LENGTH);
}

/**
 * FR-ROM-11: the board reopens when every member has answered, or when the
 * two-minute grace has run out. Both halves matter — without the timeout a
 * single member who closed the tab keeps the room locked indefinitely.
 */
export function shouldUnlockBoard(input: {
  memberCount: number;
  reflectionCount: number;
  timerEndedAt: Date | null;
  now?: Date;
}): boolean {
  if (input.memberCount <= 0) return true;
  if (input.reflectionCount >= input.memberCount) return true;
  if (!input.timerEndedAt) return false;
  const now = input.now ?? new Date();
  return now.getTime() - input.timerEndedAt.getTime() >= SILENT_MODE_TIMEOUT_MS;
}

export type SessionSummaryRecord = {
  sessionDate: string;
  durationMinutes: number;
  goal: string;
  attendees: string[];
  completedGoals: string[];
  reflections: Array<{ userId: number; name: string | null; text: string }>;
};

/**
 * FR-ROM-14 in stub form. FR-ROM-11 promises the reflections are appended to a
 * session summary, so the shape that promise writes into is defined here and
 * stored as JSON — completing FR-ROM-14 fills in the archived board page
 * without changing this record or needing another migration.
 */
export function buildSessionSummary(input: {
  sessionDate: string;
  durationSeconds: number;
  goal: string;
  attendees: readonly string[];
  completedGoals: readonly string[];
  reflections: ReadonlyArray<{ userId: number; name: string | null; text: string }>;
}): SessionSummaryRecord {
  return {
    sessionDate: input.sessionDate,
    durationMinutes: Math.max(0, Math.round(input.durationSeconds / 60)),
    goal: input.goal,
    attendees: [...input.attendees],
    completedGoals: [...input.completedGoals],
    reflections: input.reflections.map((entry) => ({
      userId: entry.userId,
      name: entry.name,
      text: normalizeReflection(entry.text),
    })),
  };
}

export function parseSessionSummary(raw: string): SessionSummaryRecord | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SessionSummaryRecord>;
    if (!parsed || typeof parsed.sessionDate !== "string") return null;
    return {
      sessionDate: parsed.sessionDate,
      durationMinutes: typeof parsed.durationMinutes === "number" ? parsed.durationMinutes : 0,
      goal: typeof parsed.goal === "string" ? parsed.goal : "",
      attendees: Array.isArray(parsed.attendees) ? parsed.attendees.filter((name): name is string => typeof name === "string") : [],
      completedGoals: Array.isArray(parsed.completedGoals) ? parsed.completedGoals.filter((title): title is string => typeof title === "string") : [],
      reflections: Array.isArray(parsed.reflections) ? parsed.reflections.filter((entry): entry is SessionSummaryRecord["reflections"][number] => Boolean(entry) && typeof entry.text === "string") : [],
    };
  } catch {
    return null;
  }
}

// FR-ROM-16 badge copy, kept beside the rest so the two surfaces that show it
// (member list and room card) cannot drift apart.
export const ABSENCE_LABELS = {
  absent: "غائب",
  markAbsent: "غائب اليوم",
  markPresent: "حاضر",
  absentToday: "غائب اليوم",
} as const;

// ---------------------------------------------------------------------------
// Collective Room Cohort Streak (zero individual exposure)
// ---------------------------------------------------------------------------

/** Shifts a YYYY-MM-DD key by `deltaDays` in UTC so DST never shifts a day. */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return date.toISOString().slice(0, 10);
}

/**
 * A collective room day qualifies when at least half of non-absent members
 * complete a rhythm day (focus + worship). Keeps safe absence penalty-free.
 */
export function roomDayQualifies(score: CohortRhythmScore): boolean {
  return score.total > 0 && score.complete * 2 >= score.total;
}

/**
 * Consecutive qualifying days ending today — or ending yesterday so the
 * streak never falsely resets every morning before members start studying.
 */
export function computeCohortStreak(
  qualifyingDateKeys: Iterable<string>,
  today: string
): number {
  const active = new Set(qualifyingDateKeys);
  let cursor = active.has(today) ? today : shiftDateKey(today, -1);
  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function buildLast7DaysStrip(
  qualifyingDateKeys: Iterable<string>,
  today: string
): Array<{ dateKey: string; active: boolean }> {
  const active = new Set(qualifyingDateKeys);
  return Array.from({ length: 7 }, (_, index) => {
    const dateKey = shiftDateKey(today, index - 6);
    return { dateKey, active: active.has(dateKey) };
  });
}
