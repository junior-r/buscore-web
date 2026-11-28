/** Playback of a step-by-step simulation (pure; the view schedules `tick`). */
export const STEP_SPEEDS = [0.5, 1, 2] as const;
export type StepSpeed = (typeof STEP_SPEEDS)[number];

/** Time a step stays on screen at 1×. */
export const STEP_MS = 2400;

export interface StepperState {
  readonly index: number;
  readonly count: number;
  readonly playing: boolean;
  readonly speed: StepSpeed;
}

export type StepperAction =
  | { readonly type: 'toggle' }
  | { readonly type: 'pause' }
  | { readonly type: 'next' }
  | { readonly type: 'prev' }
  | { readonly type: 'goto'; readonly index: number }
  | { readonly type: 'tick' }
  | { readonly type: 'speed'; readonly speed: StepSpeed }
  | { readonly type: 'count'; readonly count: number };

export const initialStepper = (count: number): StepperState => ({ index: 0, count, playing: false, speed: 1 });

const clamp = (i: number, count: number) => Math.min(Math.max(0, count - 1), Math.max(0, i));

export function stepper(state: StepperState, action: StepperAction): StepperState {
  const last = state.count - 1;
  switch (action.type) {
    case 'toggle':
      if (state.count < 2) return state;
      // Play from the start again when the last step is showing.
      return state.playing ? { ...state, playing: false } : { ...state, playing: true, index: state.index >= last ? 0 : state.index };
    case 'pause':
      return state.playing ? { ...state, playing: false } : state;
    case 'next':
      return { ...state, playing: false, index: clamp(state.index + 1, state.count) };
    case 'prev':
      return { ...state, playing: false, index: clamp(state.index - 1, state.count) };
    case 'goto':
      return { ...state, playing: false, index: clamp(action.index, state.count) };
    case 'tick':
      if (!state.playing) return state;
      return state.index >= last ? { ...state, playing: false } : { ...state, index: state.index + 1, playing: state.index + 1 < last };
    case 'speed':
      return { ...state, speed: action.speed };
    case 'count':
      return { ...state, count: action.count, index: clamp(state.index, action.count), playing: state.playing && action.count > 1 };
  }
}

export const stepDelay = (speed: StepSpeed): number => Math.round(STEP_MS / speed);
