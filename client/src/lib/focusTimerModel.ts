export type FocusTimerState = {
  selectedMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  finished: boolean;
  // Wall-clock deadline (ms) while running. Background tabs throttle or freeze
  // intervals, so remaining time is derived from the clock, not counted per tick.
  endsAt?: number;
};

export type FocusTimerAction =
  | { type: "toggle"; canStart: boolean; now?: number }
  | { type: "tick"; now?: number }
  | { type: "reset"; minutes?: number };

export function createFocusTimerState(minutes: number): FocusTimerState {
  return { selectedMinutes: minutes, remainingSeconds: minutes * 60, isRunning: false, finished: false };
}

function remainingAt(state: FocusTimerState, now: number | undefined) {
  if (now === undefined || state.endsAt === undefined) return state.remainingSeconds;
  return Math.max(0, Math.ceil((state.endsAt - now) / 1000));
}

export function reduceFocusTimer(state: FocusTimerState, action: FocusTimerAction): FocusTimerState {
  if (action.type === "reset") return createFocusTimerState(action.minutes ?? state.selectedMinutes);
  if (action.type === "toggle") {
    if (!state.isRunning && !action.canStart) return state;
    if (state.isRunning) {
      const remainingSeconds = remainingAt(state, action.now);
      if (remainingSeconds === 0) return { ...state, remainingSeconds: 0, isRunning: false, finished: true, endsAt: undefined };
      return { ...state, remainingSeconds, isRunning: false, endsAt: undefined };
    }
    const remainingSeconds = state.finished || state.remainingSeconds === 0 ? state.selectedMinutes * 60 : state.remainingSeconds;
    const endsAt = action.now === undefined ? undefined : action.now + remainingSeconds * 1000;
    return { ...state, remainingSeconds, finished: false, isRunning: true, endsAt };
  }
  if (!state.isRunning || state.remainingSeconds === 0) return state;
  // Clock-based tick when a deadline is known; otherwise the legacy one-second step.
  const remainingSeconds = action.now !== undefined && state.endsAt !== undefined ? remainingAt(state, action.now) : state.remainingSeconds - 1;
  if (remainingSeconds <= 0) return { ...state, remainingSeconds: 0, isRunning: false, finished: true, endsAt: undefined };
  if (remainingSeconds === state.remainingSeconds) return state;
  return { ...state, remainingSeconds };
}
