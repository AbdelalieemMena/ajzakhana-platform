// Feature 2: exam countdown and the study plan it generates.
//
// Pure, so the distribution can be tested without a database — and it needs
// testing, because "the hours add up" is exactly the kind of claim that is
// wrong by a rounding error nobody checks.

export const DEFAULT_HOURS_PER_DAY = 2;
/** Friday is the weekend day this audience actually rests on. */
export const DEFAULT_REST_WEEKDAY = 5;
/** The smallest slice worth putting on a plan. */
export const MIN_SLICE_HOURS = 0.25;

export type PlanDay = { date: string; hoursPlanned: number };

function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(key: string, amount: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return dateKey(d);
}

export function weekdayOf(key: string): number {
  return new Date(`${key}T12:00:00Z`).getUTCDay();
}

/** Whole days from today to the exam. Negative once the exam has passed. */
export function daysUntil(examDate: string, todayKey: string): number {
  const a = new Date(`${examDate}T00:00:00Z`).getTime();
  const b = new Date(`${todayKey}T00:00:00Z`).getTime();
  return Math.round((a - b) / 86_400_000);
}

/**
 * Spread study hours over the days before an exam.
 *
 * Later days carry more, because revision intensifies as the date approaches
 * and a flat plan front-loads work into the week people are least worried. The
 * weighting is linear from 1.0 on the first day to 1.6 on the last.
 *
 * Rest days are skipped — unless skipping them would leave nowhere to study,
 * in which case they are used. A plan that refuses to schedule anything is
 * worse than one that asks for an hour on a Friday.
 */
export function generateStudyPlan(input: {
  examDate: string;
  todayKey: string;
  hoursPerDay?: number;
  totalHours?: number | null;
  restWeekday?: number | null;
}): PlanDay[] {
  const remaining = daysUntil(input.examDate, input.todayKey);
  if (remaining <= 0) return [];

  const restWeekday = input.restWeekday ?? DEFAULT_REST_WEEKDAY;
  const all: string[] = [];
  for (let i = 0; i < remaining; i += 1) all.push(addDays(input.todayKey, i));

  let days = all.filter((key) => weekdayOf(key) !== restWeekday);
  if (!days.length) days = all;

  const perDay = input.hoursPerDay && input.hoursPerDay > 0 ? input.hoursPerDay : DEFAULT_HOURS_PER_DAY;
  const budget = input.totalHours && input.totalHours > 0 ? input.totalHours : perDay * days.length;

  // A small budget spread thin rounds to zero-hour days, and "study 0 hours
  // today" is noise on a plan. Use only as many days as can carry at least a
  // quarter hour each, and take them from the END of the window — the days
  // nearest the exam, which is where the revision belongs anyway.
  const maxDays = Math.max(1, Math.floor(budget / MIN_SLICE_HOURS));
  if (days.length > maxDays) days = days.slice(days.length - maxDays);

  // Linear ramp, then normalised so the weights sum to the budget exactly.
  const weights = days.map((_, i) => (days.length === 1 ? 1 : 1 + (0.6 * i) / (days.length - 1)));
  const weightSum = weights.reduce((a, b) => a + b, 0);

  const plan = days.map((date, i) => ({
    date,
    hoursPlanned: Math.max(MIN_SLICE_HOURS, Math.round(((budget * weights[i]) / weightSum) * 4) / 4),
  }));

  // Rounding to the quarter hour loses or gains a little; the difference goes
  // on the last day so the plan totals what was asked for.
  const drift = Math.round((budget - plan.reduce((a, b) => a + b.hoursPlanned, 0)) * 4) / 4;
  if (drift !== 0 && plan.length) {
    const last = plan[plan.length - 1];
    last.hoursPlanned = Math.max(0.25, Math.round((last.hoursPlanned + drift) * 4) / 4);
  }
  return plan;
}

export function planTotals(plan: ReadonlyArray<{ hoursPlanned: number; completed?: boolean }>) {
  const total = plan.reduce((sum, d) => sum + d.hoursPlanned, 0);
  const done = plan.filter((d) => d.completed).reduce((sum, d) => sum + d.hoursPlanned, 0);
  return {
    totalHours: Math.round(total * 4) / 4,
    doneHours: Math.round(done * 4) / 4,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

/** The countdown line on the card. */
export function describeCountdown(days: number): string {
  if (days < 0) return "عدّى";
  if (days === 0) return "النهارده 🔥";
  if (days === 1) return "بكرة 🔥";
  if (days === 2) return "بعد يومين";
  if (days <= 10) return `بعد ${days} أيام`;
  return `بعد ${days} يومًا`;
}

/** Red when it is close enough to matter, amber next, plum otherwise. */
export function countdownTone(days: number): "danger" | "warning" | "neutral" {
  if (days <= 3) return "danger";
  if (days <= 10) return "warning";
  return "neutral";
}
