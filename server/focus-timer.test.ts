import { describe, expect, it } from "vitest";
import { createFocusTimerState, reduceFocusTimer } from "../client/src/lib/focusTimerModel";
import { normalizeCustomMinutes, shouldPlayCompletionTone } from "../client/src/components/FocusTimer";

describe("focus timer transitions", () => {
  it("starts, pauses, resets and starts a real new session after completion", () => {
    let state = createFocusTimerState(25);
    state = reduceFocusTimer(state, { type: "toggle", canStart: true });
    expect(state).toMatchObject({ isRunning: true, remainingSeconds: 1500, finished: false });
    state = reduceFocusTimer(state, { type: "toggle", canStart: true });
    expect(state.isRunning).toBe(false);
    state = reduceFocusTimer({ ...state, isRunning: true, remainingSeconds: 1 }, { type: "tick" });
    expect(state).toMatchObject({ isRunning: false, remainingSeconds: 0, finished: true });
    state = reduceFocusTimer(state, { type: "toggle", canStart: true });
    expect(state).toMatchObject({ isRunning: true, remainingSeconds: 1500, finished: false });
  });

  it("does not start without a valid session goal and does not tick after completion", () => {
    const initial = createFocusTimerState(25);
    expect(reduceFocusTimer(initial, { type: "toggle", canStart: false })).toEqual(initial);
    const complete = { ...initial, remainingSeconds: 0, finished: true };
    expect(reduceFocusTimer(complete, { type: "tick" })).toEqual(complete);
  });

  it("only plays completion audio when enabled with positive volume", () => {
    expect(shouldPlayCompletionTone(true, 70)).toBe(true);
    expect(shouldPlayCompletionTone(false, 70)).toBe(false);
    expect(shouldPlayCompletionTone(true, 0)).toBe(false);
  });

  it("applies a one-minute custom selection before starting", () => {
    const configured = reduceFocusTimer(createFocusTimerState(25), { type: "reset", minutes: 1 });
    const started = reduceFocusTimer(configured, { type: "toggle", canStart: true });
    expect(started.selectedMinutes).toBe(1);
    expect(started.remainingSeconds).toBe(60);
    expect(started.isRunning).toBe(true);
  });

  it("accepts safe custom minute values and rejects invalid durations", () => {
    expect(normalizeCustomMinutes("1")).toBe(1);
    expect(normalizeCustomMinutes("90")).toBe(90);
    expect(normalizeCustomMinutes(240)).toBe(240);
    expect(normalizeCustomMinutes("0")).toBeNull();
    expect(normalizeCustomMinutes("241")).toBeNull();
    expect(normalizeCustomMinutes("not-a-number")).toBeNull();
  });

  it("derives the countdown from the wall clock so a throttled tab does not finish late", () => {
    let state = reduceFocusTimer(createFocusTimerState(1), { type: "toggle", canStart: true, now: 0 });
    expect(state).toMatchObject({ isRunning: true, remainingSeconds: 60, endsAt: 60_000 });
    // One tick after 25s of a frozen tab catches up in one step.
    state = reduceFocusTimer(state, { type: "tick", now: 25_000 });
    expect(state.remainingSeconds).toBe(35);
    state = reduceFocusTimer(state, { type: "toggle", canStart: true, now: 30_000 });
    expect(state).toMatchObject({ isRunning: false, remainingSeconds: 30, endsAt: undefined });
    // Paused time does not count; resuming sets a fresh deadline.
    state = reduceFocusTimer(state, { type: "toggle", canStart: true, now: 100_000 });
    expect(state.endsAt).toBe(130_000);
    state = reduceFocusTimer(state, { type: "tick", now: 500_000 });
    expect(state).toMatchObject({ isRunning: false, remainingSeconds: 0, finished: true });
  });

  it("resets the countdown without restarting or completing another session", () => {
    let state = { ...createFocusTimerState(50), isRunning: true, remainingSeconds: 2988 };
    state = reduceFocusTimer(state, { type: "reset" });
    expect(state).toEqual({ selectedMinutes: 50, remainingSeconds: 3000, isRunning: false, finished: false });
  });
});
