'use client';

import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Dispatch, KeyboardEvent } from 'react';
import { STEP_SPEEDS, type StepperAction, type StepperState } from '../model/stepper';

const ICON_BUTTON =
  'step flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink disabled:pointer-events-none disabled:opacity-40';

/**
 * Play/pause, step back/forward and speed of a simulation. Keyboard inside the toolbar: Space
 * plays/pauses, ←/→ move one step (the page player keeps its own k/j/l keys).
 */
export function StepControls({ state, dispatch }: { state: StepperState; dispatch: Dispatch<StepperAction> }) {
  const t = useTranslations('diagrams.sim');
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLSelectElement) return;
    if (e.key === ' ') {
      e.preventDefault();
      dispatch({ type: 'toggle' });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      dispatch({ type: 'next' });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      dispatch({ type: 'prev' });
    }
  };
  const last = state.count - 1;

  return (
    <div role="toolbar" aria-label={t('controls')} onKeyDown={onKey} className="flex flex-wrap items-center gap-1">
      <button type="button" className={ICON_BUTTON} onClick={() => dispatch({ type: 'prev' })} disabled={state.index <= 0} aria-label={t('prev')} title={t('prev')}>
        <SkipBack className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => dispatch({ type: 'toggle' })}
        disabled={state.count < 2}
        aria-label={state.playing ? t('pause') : t('play')}
        title={state.playing ? t('pause') : t('play')}
        className="step flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink hover:bg-accent-strong disabled:opacity-40"
      >
        {state.playing ? <Pause className="size-5" aria-hidden /> : <Play className="size-5 translate-x-px" aria-hidden />}
      </button>
      <button type="button" className={ICON_BUTTON} onClick={() => dispatch({ type: 'next' })} disabled={state.index >= last} aria-label={t('next')} title={t('next')}>
        <SkipForward className="size-5" aria-hidden />
      </button>
      <span className="ml-1 font-mono text-xs tabular-nums text-muted">{t('stepOf', { step: state.index + 1, total: state.count })}</span>
      <label className="ml-auto flex items-center gap-1.5 text-xs text-muted">
        {t('speed')}
        <select
          value={state.speed}
          onChange={(e) => dispatch({ type: 'speed', speed: Number(e.target.value) as StepperState['speed'] })}
          className="rounded-md border border-line bg-surface px-1.5 py-1 font-mono text-xs text-ink"
        >
          {STEP_SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
