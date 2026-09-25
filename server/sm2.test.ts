// SM-2 spaced repetition.
//
// Tested closely because a scheduling bug is silent: nothing throws, the card
// just comes back on the wrong day and nobody notices for weeks.
import { describe, expect, it } from "vitest";

import {
  DAY_MS,
  describeInterval,
  isDue,
  isSm2Quality,
  reviewCard,
  SM2_DEFAULT_EASE,
  SM2_MIN_EASE,
  type Sm2State,
} from "../shared/sm2";

const fresh = (): Sm2State => ({ interval: 1, easeFactor: SM2_DEFAULT_EASE, repetitions: 0 });
const NOW = new Date("2026-09-25T09:00:00Z");
const daysBetween = (a: Date, b: Date) => Math.round((a.getTime() - b.getTime()) / DAY_MS);

describe("the interval ladder", () => {
  it("sends the first success to tomorrow", () => {
    const r = reviewCard(fresh(), 5, NOW);
    expect(r.repetitions).toBe(1);
    expect(r.interval).toBe(1);
    expect(daysBetween(r.nextReviewAt, NOW)).toBe(1);
  });

  it("sends the second success to six days", () => {
    const r = reviewCard({ interval: 1, easeFactor: SM2_DEFAULT_EASE, repetitions: 1 }, 4, NOW);
    expect(r.repetitions).toBe(2);
    expect(r.interval).toBe(6);
  });

  it("multiplies by ease from the third success on", () => {
    const r = reviewCard({ interval: 6, easeFactor: 2.5, repetitions: 2 }, 4, NOW);
    // 6 * 2.5 = 15, with ease unchanged at quality 4.
    expect(r.interval).toBe(15);
    expect(r.repetitions).toBe(3);
  });

  it("puts nextReviewAt exactly interval days out", () => {
    const r = reviewCard({ interval: 6, easeFactor: 2.5, repetitions: 2 }, 5, NOW);
    expect(daysBetween(r.nextReviewAt, NOW)).toBe(r.interval);
  });

  it("never stalls, even at the ease floor", () => {
    // 1 * 1.3 rounds to 1. Without a guard the card would repeat at one day
    // forever and never graduate, which is the one outcome SM-2 must not have.
    const r = reviewCard({ interval: 1, easeFactor: SM2_MIN_EASE, repetitions: 5 }, 3, NOW);
    expect(r.interval).toBeGreaterThan(1);
  });
});

describe("lapses", () => {
  it("resets the ladder below quality 3", () => {
    const r = reviewCard({ interval: 30, easeFactor: 2.5, repetitions: 6 }, 2, NOW);
    expect(r.repetitions).toBe(0);
    expect(r.interval).toBe(1);
  });

  it("treats 3 as a pass and 2 as a lapse, on the boundary", () => {
    expect(reviewCard({ interval: 10, easeFactor: 2.5, repetitions: 3 }, 3, NOW).repetitions).toBe(4);
    expect(reviewCard({ interval: 10, easeFactor: 2.5, repetitions: 3 }, 2, NOW).repetitions).toBe(0);
  });

  it("keeps the ease it has earned, so a hard card stays hard", () => {
    // The ladder restarts but the ease does not, which is what makes a card
    // you keep forgetting come back sooner each cycle.
    const r = reviewCard({ interval: 30, easeFactor: 1.8, repetitions: 6 }, 0, NOW);
    expect(r.easeFactor).toBeLessThan(1.8);
    expect(r.easeFactor).toBeGreaterThanOrEqual(SM2_MIN_EASE);
  });
});

describe("ease factor", () => {
  it("rises on a perfect recall and falls on a hard one", () => {
    expect(reviewCard(fresh(), 5, NOW).easeFactor).toBeGreaterThan(SM2_DEFAULT_EASE);
    expect(reviewCard(fresh(), 3, NOW).easeFactor).toBeLessThan(SM2_DEFAULT_EASE);
  });

  it("is unchanged at quality 4", () => {
    // 0.1 - (5-4)*(0.08 + 1*0.02) = 0.1 - 0.1 = 0
    expect(reviewCard(fresh(), 4, NOW).easeFactor).toBeCloseTo(SM2_DEFAULT_EASE, 5);
  });

  it("never falls below the 1.3 floor, however many failures", () => {
    let state = fresh();
    for (let i = 0; i < 40; i += 1) state = reviewCard(state, 0, NOW);
    expect(state.easeFactor).toBe(SM2_MIN_EASE);
  });

  it("does not run away upward either", () => {
    let state = fresh();
    for (let i = 0; i < 40; i += 1) state = reviewCard(state, 5, NOW);
    // +0.1 per perfect review is the documented behaviour; the guard here is
    // that it stays finite and the interval stays a sane number.
    expect(Number.isFinite(state.easeFactor)).toBe(true);
    expect(Number.isFinite(state.interval)).toBe(true);
    expect(state.interval).toBeGreaterThan(0);
  });
});

describe("input handling", () => {
  it("accepts only whole grades 0-5", () => {
    expect(isSm2Quality(0)).toBe(true);
    expect(isSm2Quality(5)).toBe(true);
    expect(isSm2Quality(6)).toBe(false);
    expect(isSm2Quality(-1)).toBe(false);
    expect(isSm2Quality(3.5)).toBe(false);
    expect(isSm2Quality("4")).toBe(false);
  });

  it("clamps a grade outside the range rather than producing nonsense", () => {
    expect(reviewCard(fresh(), 99, NOW).interval).toBe(reviewCard(fresh(), 5, NOW).interval);
    expect(reviewCard(fresh(), -5, NOW).repetitions).toBe(0);
  });
});

describe("due checks and copy", () => {
  it("counts a card due at or before now", () => {
    expect(isDue(new Date(NOW.getTime() - 1000), NOW)).toBe(true);
    expect(isDue(NOW, NOW)).toBe(true);
    expect(isDue(new Date(NOW.getTime() + 1000), NOW)).toBe(false);
    expect(isDue("not a date", NOW)).toBe(false);
  });

  it("describes intervals in Arabic at each scale", () => {
    expect(describeInterval(1)).toBe("بكرة");
    expect(describeInterval(3)).toContain("أيام");
    expect(describeInterval(14)).toContain("أسابيع");
    expect(describeInterval(60)).toContain("شهور");
    expect(describeInterval(400)).toContain("سنة");
  });
});
