'use client';

import { useTranslations } from 'next-intl';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { m, usePrefersReducedMotion } from '@/shared/ui';
import type { EdgeType, GraphLayout, PlacedBox, PlacedEdge } from '../model/graph-layout';
import type { LinkState, PieceState } from '../model/power-sequence';
import { SchematicGlyph } from './SchematicGlyph';

/** Wire colour by what it carries: power warm, logic blue, enables green, feedback teal. */
const WIRE: Record<EdgeType | 'none', { color: string; dash?: string; width: number }> = {
  POWERS: { color: 'var(--warn)', width: 2 },
  SIGNAL: { color: 'var(--info)', width: 1.6 },
  ENABLES: { color: 'var(--success)', dash: '6 4', width: 1.6 },
  FEEDS: { color: 'var(--fresh)', dash: '2 4', width: 1.6 },
  PART_OF: { color: 'var(--line-strong)', dash: '1 4', width: 1.2 },
  none: { color: 'var(--line-strong)', width: 1.5 },
};

const GLYPH_CLASS: Record<PieceState, string> = {
  idle: 'text-ink',
  high: 'text-accent',
  low: 'text-accent',
  pulse: 'text-warn',
};

export interface InteractiveGraphProps {
  readonly layout: GraphLayout;
  /** Accessible name of the whole figure. */
  readonly label: string;
  /** Accessible name of one piece (label + state), for screen readers. */
  readonly describe: (id: string) => string;
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
  /** Simulation state; without it every piece and wire is drawn neutral. */
  readonly states?: ReadonlyMap<string, PieceState>;
  readonly current?: string | null;
  readonly links?: (edge: PlacedEdge) => LinkState;
  /** Simulation speed (charges run faster at 2×). */
  readonly speed?: number;
  /** Hover card for a piece (e.g. what it looks like on a real board). */
  readonly preview?: (id: string) => ReactNode;
}

/**
 * The circuit as a schematic: every piece is drawn as its symbol (parts), a chip (ICs) or a net
 * tag (rails, signals) and is a keyboard button that opens the side panel. Wires are orthogonal
 * and coloured by what they carry. During a simulation active pieces glow and charges travel
 * along the wires that change in the step; with reduced motion everything is drawn still.
 */
export function InteractiveGraph({ layout, label, describe, selected, onSelect, states, current = null, links, speed = 1, preview }: InteractiveGraphProps) {
  const t = useTranslations('diagrams.schematic');
  const reduced = usePrefersReducedMotion();
  const uid = useId().replace(/:/g, '');
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<{ id: string; left: number; top: number } | null>(null);
  const onKey = (id: string) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(id);
    }
  };
  const showPreview = (b: PlacedBox) => {
    if (!preview || !svg.current || !wrap.current) return;
    // SVG units → pixels of the scrolled container (the drawing is scaled to fit).
    const r = svg.current.getBoundingClientRect();
    const w = wrap.current.getBoundingClientRect();
    const k = r.width / layout.width;
    const left = r.left - w.left + wrap.current.scrollLeft + (b.art.x + b.art.w / 2) * k;
    // Keep the 11rem card inside the panel (it is centred on the piece).
    const half = 92;
    setHover({ id: b.id, left: Math.min(Math.max(left, half), wrap.current.scrollWidth - half), top: r.top - w.top + wrap.current.scrollTop + (b.art.y + b.art.h) * k + 8 });
  };
  const usedTypes = [...new Set(layout.edges.map((e) => e.type ?? 'none'))];

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={wrap}
        className="relative overflow-auto rounded-lg border border-line bg-bg [background-image:radial-gradient(var(--line)_1px,transparent_1px)] [background-size:16px_16px]"
      >
        <svg
          ref={svg}
          role="group"
          aria-label={label}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          // Fit the panel, but never shrink below 70 % (labels stay readable); wider drawings scroll.
          style={{ width: '100%', minWidth: Math.round(layout.width * 0.7), maxWidth: layout.width * 1.4 }}
          className="mx-auto block h-auto select-none"
        >
          <defs>
            <filter id={`${uid}-glow`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g aria-hidden>
            {layout.edges.map((e) => {
              const state = links?.(e) ?? 'idle';
              const style = WIRE[e.type ?? 'none'];
              const touches = selected !== null && (e.from === selected || e.to === selected);
              const strong = state !== 'idle' || touches;
              return (
                <g key={e.index} style={{ color: style.color }}>
                  <path
                    id={`${uid}-w${e.index}`}
                    d={e.path}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={strong ? style.width + 1.2 : style.width}
                    strokeDasharray={style.dash}
                    strokeLinejoin="round"
                    opacity={states && state === 'idle' && !touches ? 0.45 : 1}
                    filter={state === 'flow' ? `url(#${uid}-glow)` : undefined}
                  />
                  {/* Moving charges show which way the step's change travels. */}
                  {state === 'flow' &&
                    !reduced &&
                    [0, 1, 2].map((k) => (
                      <circle key={k} r={3} fill="currentColor">
                        <animateMotion dur={`${1.6 / speed}s`} begin={`${(k * 0.53) / speed}s`} repeatCount="indefinite" rotate="auto">
                          <mpath href={`#${uid}-w${e.index}`} />
                        </animateMotion>
                      </circle>
                    ))}
                  <circle cx={e.end[0]} cy={e.end[1]} r={2.2} fill="currentColor" />
                </g>
              );
            })}
            {layout.junctions.map(([x, y]) => (
              <circle key={`${x},${y}`} cx={x} cy={y} r={3.4} className="fill-ink" />
            ))}
          </g>

          {layout.boxes.map((b) => {
            const state = states?.get(b.id) ?? 'idle';
            const isCurrent = current === b.id;
            const isSelected = selected === b.id;
            const ring = { x: b.art.x - 6, y: b.art.y - 6, width: b.art.w + 12, height: b.art.h + 12, rx: 10 };
            return (
              <g
                key={b.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={describe(b.id)}
                onClick={() => onSelect(b.id)}
                onKeyDown={onKey(b.id)}
                onPointerEnter={() => showPreview(b)}
                onPointerLeave={() => setHover((h) => (h?.id === b.id ? null : h))}
                onFocus={() => showPreview(b)}
                onBlur={() => setHover(null)}
                className={`cursor-pointer outline-none transition-colors duration-300 motion-reduce:transition-none [&:focus-visible>.ring]:opacity-100 ${GLYPH_CLASS[state]}`}
              >
                <rect {...ring} className="ring stroke-accent opacity-0" fill="none" strokeWidth={2} />
                {isSelected && <rect {...ring} className="fill-accent-soft stroke-accent" strokeWidth={1.5} opacity={0.6} />}
                {isCurrent && (
                  <m.rect
                    {...ring}
                    fill="none"
                    className={state === 'pulse' ? 'stroke-warn' : 'stroke-accent'}
                    strokeWidth={2}
                    initial={false}
                    animate={reduced ? { opacity: 0.9 } : { opacity: [0.25, 0.95, 0.25] }}
                    transition={reduced ? { duration: 0 } : { duration: 1.4 / speed, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
                <g filter={state === 'high' || state === 'pulse' ? `url(#${uid}-glow)` : undefined}>
                  <SchematicGlyph box={b} direction={layout.direction} dashed={state === 'low'} />
                </g>
              </g>
            );
          })}
        </svg>
        {hover && preview && (
          <div role="presentation" className="pointer-events-none absolute z-10 w-44 -translate-x-1/2 rounded-lg border border-line bg-surface p-2 shadow-pop" style={{ left: hover.left, top: hover.top }}>
            {preview(hover.id)}
          </div>
        )}
      </div>
      {usedTypes.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted" aria-label={t('legend')}>
          {usedTypes.map((type) => (
            <li key={type} className="inline-flex items-center gap-1.5">
              <svg width="22" height="8" aria-hidden style={{ color: WIRE[type].color }}>
                <path d="M1 4H21" stroke="currentColor" strokeWidth={WIRE[type].width + 0.4} strokeDasharray={WIRE[type].dash} />
              </svg>
              {t(`wire.${type}`)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
