'use client';

import { useId, type KeyboardEvent } from 'react';
import { m, usePrefersReducedMotion } from '@/shared/ui';
import type { GraphLayout } from '../model/graph-layout';
import type { LinkState, PieceState } from '../model/power-sequence';

const LINK_CLASS: Record<LinkState, string> = {
  idle: 'stroke-line-strong',
  live: 'stroke-accent',
  flow: 'stroke-accent',
};

const BOX_CLASS: Record<PieceState, string> = {
  idle: 'fill-surface stroke-line-strong',
  high: 'fill-accent-soft stroke-accent',
  low: 'fill-surface-2 stroke-accent',
  pulse: 'fill-warn-soft stroke-warn',
};

export interface InteractiveGraphProps {
  readonly layout: GraphLayout;
  /** Accessible name of the whole figure. */
  readonly label: string;
  /** Accessible name of one piece (label + state), for screen readers. */
  readonly describe: (id: string) => string;
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
  /** Simulation state; without it every piece and link is drawn neutral. */
  readonly states?: ReadonlyMap<string, PieceState>;
  readonly current?: string | null;
  readonly links?: (edge: { from: string; to: string }) => LinkState;
  /** Simulation speed (signal flow runs faster at 2×). */
  readonly speed?: number;
}

/**
 * The diagram as inspectable pieces: every box is a button (click, Enter or Space selects it), so
 * the side panel can explain it. During a simulation the active path glows and the step's links
 * show the signal flowing; with reduced motion they are drawn highlighted but still.
 */
export function InteractiveGraph({ layout, label, describe, selected, onSelect, states, current = null, links, speed = 1 }: InteractiveGraphProps) {
  const reduced = usePrefersReducedMotion();
  const uid = useId().replace(/:/g, '');
  const onKey = (id: string) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(id);
    }
  };

  return (
    <div className="overflow-auto rounded-lg border border-line bg-bg">
      <svg
        role="group"
        aria-label={label}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        // Fit the panel, but never shrink below 70 % (labels stay readable); wider graphs scroll.
        style={{ width: '100%', minWidth: Math.round(layout.width * 0.7), maxWidth: layout.width }}
        className="mx-auto block h-auto select-none text-[12px]"
      >
        <defs>
          <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" style={{ fill: 'var(--line-strong)' }} />
          </marker>
          <marker id={`${uid}-b`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" style={{ fill: 'var(--accent)' }} />
          </marker>
        </defs>

        <g aria-hidden>
          {layout.edges.map((e) => {
            const state = links?.(e) ?? 'idle';
            const touchesSelection = selected !== null && (e.from === selected || e.to === selected);
            const marker = state === 'idle' && !touchesSelection ? `url(#${uid}-a)` : `url(#${uid}-b)`;
            const base = `${touchesSelection && state === 'idle' ? 'stroke-accent' : LINK_CLASS[state]} fill-none`;
            if (state === 'flow') {
              return (
                <m.path
                  key={e.index}
                  d={e.path}
                  className={base}
                  strokeWidth={2.6}
                  strokeDasharray="7 6"
                  markerEnd={marker}
                  initial={false}
                  animate={reduced ? { strokeDashoffset: 0 } : { strokeDashoffset: [26, 0] }}
                  transition={reduced ? { duration: 0 } : { duration: 0.9 / speed, ease: 'linear', repeat: Infinity }}
                />
              );
            }
            return <path key={e.index} d={e.path} className={base} strokeWidth={state === 'live' || touchesSelection ? 2.2 : 1.4} markerEnd={marker} />;
          })}
        </g>

        {layout.boxes.map((b) => {
          const state = states?.get(b.id) ?? 'idle';
          const isCurrent = current === b.id;
          const isSelected = selected === b.id;
          return (
            <g
              key={b.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={describe(b.id)}
              onClick={() => onSelect(b.id)}
              onKeyDown={onKey(b.id)}
              className="cursor-pointer outline-none [&:focus-visible>.ring]:opacity-100"
            >
              {/* Focus ring (keyboard) and the pulse of the step's piece. */}
              <rect className="ring stroke-accent opacity-0" x={b.x - 4} y={b.y - 4} width={b.w + 8} height={b.h + 8} rx={12} fill="none" strokeWidth={2} />
              {isCurrent && (
                <m.rect
                  x={b.x - 6}
                  y={b.y - 6}
                  width={b.w + 12}
                  height={b.h + 12}
                  rx={14}
                  fill="none"
                  className={state === 'pulse' ? 'stroke-warn' : 'stroke-accent'}
                  strokeWidth={2}
                  initial={false}
                  animate={reduced ? { opacity: 0.9 } : { opacity: [0.25, 0.95, 0.25] }}
                  transition={reduced ? { duration: 0 } : { duration: 1.4 / speed, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={9}
                className={`${BOX_CLASS[state]} transition-colors duration-300 motion-reduce:transition-none`}
                strokeWidth={isSelected ? 2.6 : 1.4}
                strokeDasharray={state === 'low' ? '4 3' : undefined}
              />
              <text x={b.x + b.w / 2} y={b.y + 10 + 12} textAnchor="middle" className="fill-ink font-medium">
                {b.lines.map((line, i) => (
                  <tspan key={i} x={b.x + b.w / 2} dy={i === 0 ? 0 : 15}>
                    {line}
                  </tspan>
                ))}
              </text>
              {b.detail && (
                <text x={b.x + b.w / 2} y={b.y + 10 + 12 + b.lines.length * 15} textAnchor="middle" className="fill-muted font-mono text-[11px]">
                  {b.detail}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
