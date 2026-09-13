export type FocusTimerState = {
  selectedMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  finished: boolean;
};

export type FocusTimerAction =
  | { type: "toggle"; canStart: boolean }
  | { type: "tick" }
  | { type: "reset"; minutes?: number };

export function createFocusTimerState(minutes: number): FocusTimerState {
  return { selectedMinutes: minutes, remainingSeconds: minutes * 60, isRunning: false, finished: false };
}

export function reduceFocusTimer(state: FocusTimerState, action: FocusTimerAction): FocusTimerState {
  if (action.type === "reset") return createFocusTimerState(action.minutes ?? state.selectedMinutes);
  if (action.type === "toggle") {
    if (!state.isRunning && !action.canStart) return state;
    if (state.isRunning) return { ...state, isRunning: false };
    if (state.finished || state.remainingSeconds === 0) return { ...state, remainingSeconds: state.selectedMinutes * 60, finished: false, isRunning: true };
    return { ...state, isRunning: true };
  }
  if (!state.isRunning || state.remainingSeconds === 0) return state;
  if (state.remainingSeconds === 1) return { ...state, remainingSeconds: 0, isRunning: false, finished: true };
  return { ...state, remainingSeconds: state.remainingSeconds - 1 };
}
