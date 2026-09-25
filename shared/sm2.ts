// SM-2 spaced repetition (SuperMemo 2).
//
// Pure, and tested, because the whole feature rests on it: a wrong ease factor
// does not throw, it just schedules a card for the wrong day, and nobody
// notices for weeks.

/** 0-5, where 3 is the lowest answer that still counts as recalled. */
export const SM2_MIN_QUALITY = 0;
export const SM2_MAX_QUALITY = 5;
export const SM2_PASS_THRESHOLD = 3;

/** The floor SM-2 puts on ease. Below it, intervals collapse toward daily. */
export const SM2_MIN_EASE = 1.3;
export const SM2_DEFAULT_EASE = 2.5;

export const DAY_MS = 24 * 60 * 60 * 1000;

export type Sm2State = {
  interval: number;
  easeFactor: number;
  repetitions: number;
};

export type Sm2Result = Sm2State & { nextReviewAt: Date };

export function isSm2Quality(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value)
    && value >= SM2_MIN_QUALITY && value <= SM2_MAX_QUALITY;
}

/**
 * One review.
 *
 * The ease factor is updated on every review, including a failed one — that is
 * SM-2 as written, and it is what makes a card you keep forgetting come back
 * sooner and sooner rather than settling at a fixed interval. Only the
 * repetition count and the interval reset on a lapse.
 */
export function reviewCard(state: Sm2State, quality: number, now: Date = new Date()): Sm2Result {
  const q = Math.min(SM2_MAX_QUALITY, Math.max(SM2_MIN_QUALITY, Math.round(quality)));

  const easeFactor = Math.max(
    SM2_MIN_EASE,
    state.easeFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)
  );

  let repetitions: number;
  let interval: number;

  if (q < SM2_PASS_THRESHOLD) {
    // A lapse. The card starts its ladder again tomorrow, but keeps the ease
    // it has earned (and just lost some of), so a chronically hard card stays
    // hard rather than being handed a clean slate.
    repetitions = 0;
    interval = 1;
  } else {
    repetitions = state.repetitions + 1;
    if (repetitions === 1) interval = 1;
    else if (repetitions === 2) interval = 6;
    // Rounded, and never allowed to stall: with ease at its 1.3 floor an
    // interval of 1 would round back to 1 forever and the card would never
    // graduate.
    else interval = Math.max(state.interval + 1, Math.round(state.interval * easeFactor));
  }

  return {
    interval,
    easeFactor: Number(easeFactor.toFixed(4)),
    repetitions,
    nextReviewAt: new Date(now.getTime() + interval * DAY_MS),
  };
}

export function isDue(nextReviewAt: Date | string, now: Date = new Date()): boolean {
  const at = nextReviewAt instanceof Date ? nextReviewAt : new Date(nextReviewAt);
  return !Number.isNaN(at.getTime()) && at.getTime() <= now.getTime();
}

/** Arabic labels for the rating buttons. */
export const SM2_QUALITY_LABELS: Record<number, string> = {
  0: "نسيت تمامًا",
  1: "صعبة جدًا",
  2: "صعبة",
  3: "بصعوبة",
  4: "كويسة",
  5: "سهلة",
};

export function describeInterval(days: number): string {
  if (days <= 1) return "بكرة";
  if (days < 7) return `بعد ${days} أيام`;
  if (days < 30) return `بعد ${Math.round(days / 7)} أسابيع`;
  if (days < 365) return `بعد ${Math.round(days / 30)} شهور`;
  return `بعد ${Math.round(days / 365)} سنة`;
}
