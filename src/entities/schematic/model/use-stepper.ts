'use client';

import { useEffect, useReducer } from 'react';
import { initialStepper, stepDelay, stepper } from './stepper';

/** Stepper state plus the timer that advances it while playing. */
export function useStepper(count: number) {
  const [state, dispatch] = useReducer(stepper, count, initialStepper);
  useEffect(() => {
    if (state.count !== count) dispatch({ type: 'count', count });
  }, [count, state.count]);
  useEffect(() => {
    if (!state.playing) return;
    const timer = window.setTimeout(() => dispatch({ type: 'tick' }), stepDelay(state.speed));
    return () => window.clearTimeout(timer);
  }, [state.playing, state.index, state.speed]);
  return [state, dispatch] as const;
}
