import type { PlacedBox } from '../model/graph-layout';
import { SYMBOL_PATHS } from '../model/symbols';

/** Rail tags read as power, signal tags as logic, like coloured net labels in a schematic. */
const BOLT = 'M2 -6 L-3 1 H0.5 L-1 7 L4 -1 H0.5 Z';

/**
 * One piece drawn as it appears in a schematic: its symbol (stroke = currentColor, so the
 * simulation state colours it), a chip with pins, a net tag or a block. Text is part of the
 * drawing; the caller wraps it in the interactive group.
 */
export function SchematicGlyph({ box: b, direction, dashed = false }: { box: PlacedBox; direction: 'LR' | 'TB'; dashed?: boolean }) {
  const { art } = b;
  const cx = art.x + art.w / 2;
  const cy = art.y + art.h / 2;
  const dash = dashed ? '4 3' : undefined;
  const caption = <Caption box={b} />;

  switch (b.glyph.kind) {
    case 'part': {
      // viewBox 64×40 scaled ×1.25 into 80×50; standing up (rotated) in top-to-bottom drawings.
      const d = SYMBOL_PATHS[b.glyph.symbol] ?? SYMBOL_PATHS.OTHER;
      const transform = direction === 'LR' ? `translate(${art.x} ${art.y}) scale(1.25)` : `translate(${art.x + art.w} ${art.y}) rotate(90) scale(1.25)`;
      return (
        <>
          <rect x={art.x} y={art.y} width={art.w} height={art.h} fill="transparent" />
          <g transform={transform}>
            <path d={`M0 20h4M60 20h4 ${d}`} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} />
          </g>
          {caption}
        </>
      );
    }
    case 'connector': {
      const pins = [0.2, 0.4, 0.6, 0.8];
      return (
        <>
          <rect x={art.x + 4} y={art.y + 2} width={22} height={art.h - 4} rx={3} className="fill-surface" stroke="currentColor" strokeWidth={1.6} strokeDasharray={dash} />
          {pins.map((p) => (
            <g key={p}>
              <circle cx={art.x + 15} cy={art.y + art.h * p} r={3} fill="none" stroke="currentColor" strokeWidth={1.4} />
              <path d={`M${art.x + 18} ${art.y + art.h * p} H${art.x + art.w}`} stroke="currentColor" strokeWidth={1.4} />
            </g>
          ))}
          {caption}
        </>
      );
    }
    case 'rail':
    case 'signal': {
      const h = art.h;
      const x0 = art.x;
      const x1 = art.x + art.w;
      const y0 = art.y;
      // Rail: double-pointed power tag. Signal: pentagon pointing the way it flows.
      const points =
        b.glyph.kind === 'rail'
          ? `${x0},${y0 + h / 2} ${x0 + 10},${y0} ${x1 - 10},${y0} ${x1},${y0 + h / 2} ${x1 - 10},${y0 + h} ${x0 + 10},${y0 + h}`
          : `${x0},${y0} ${x1 - 12},${y0} ${x1},${y0 + h / 2} ${x1 - 12},${y0 + h} ${x0},${y0 + h}`;
      const rail = b.glyph.kind === 'rail';
      return (
        <>
          <polygon points={points} className={rail ? 'fill-warn-soft' : 'fill-info-soft'} stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" strokeDasharray={dash} />
          {rail && <path d={BOLT} transform={`translate(${x0 + 18} ${y0 + h / 2})`} className="fill-warn" />}
          <text x={rail ? x0 + 28 : x0 + 10} y={y0 + h / 2 + 4} className="fill-ink font-mono text-[12px] font-semibold">
            {b.lines[0]}
          </text>
          {b.detail && (
            <text x={cx} y={y0 + h + 12} textAnchor="middle" className="fill-muted font-mono text-[11px]">
              {b.detail}
            </text>
          )}
        </>
      );
    }
    case 'ic': {
      const body = { x: art.x + 8, y: art.y, w: art.w - 16, h: art.h };
      const pins = Math.max(2, Math.min(5, Math.floor(art.h / 14)));
      const ys = Array.from({ length: pins }, (_, i) => body.y + ((i + 1) * body.h) / (pins + 1));
      return (
        <>
          {ys.map((y) => (
            <path key={y} d={`M${art.x} ${y} H${body.x} M${body.x + body.w} ${y} H${art.x + art.w}`} stroke="currentColor" strokeWidth={1.4} />
          ))}
          <rect x={body.x} y={body.y} width={body.w} height={body.h} rx={4} className="fill-surface" stroke="currentColor" strokeWidth={1.8} strokeDasharray={dash} />
          {/* Pin-1 notch, as printed on real chips. */}
          <path d={`M${body.x + 10} ${body.y} a5 5 0 0 0 10 0`} fill="none" stroke="currentColor" strokeWidth={1.4} />
          <Lines box={b} x={cx} y={body.y + 22} />
        </>
      );
    }
    case 'block':
      return (
        <>
          <rect x={art.x} y={art.y} width={art.w} height={art.h} rx={10} className="fill-surface-2" stroke="currentColor" strokeWidth={1.4} strokeDasharray={dash ?? '6 4'} />
          <Lines box={b} x={cx} y={cy - ((b.lines.length - 1) * 15 + (b.detail ? 14 : 0)) / 2 + 4} />
        </>
      );
  }
}

/** Label lines centred at x, value under them. */
function Lines({ box: b, x, y }: { box: PlacedBox; x: number; y: number }) {
  return (
    <>
      <text x={x} y={y} textAnchor="middle" className="fill-ink text-[12px] font-medium">
        {b.lines.map((line, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : 15}>
            {line}
          </tspan>
        ))}
      </text>
      {b.detail && (
        <text x={x} y={y + b.lines.length * 15} textAnchor="middle" className="fill-muted font-mono text-[11px]">
          {b.detail}
        </text>
      )}
    </>
  );
}

/** Caption of a symbol: under it (left to right) or beside it (top to bottom). */
function Caption({ box: b }: { box: PlacedBox }) {
  if (b.caption === 'below') return <Lines box={b} x={b.art.x + b.art.w / 2} y={b.art.y + b.art.h + 15} />;
  const x = b.art.x + b.art.w + 8;
  const top = b.y + Math.max(12, (b.h - (b.lines.length * 15 + (b.detail ? 14 : 0))) / 2 + 11);
  return (
    <>
      <text x={x} y={top} className="fill-ink text-[12px] font-medium">
        {b.lines.map((line, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : 15}>
            {line}
          </tspan>
        ))}
      </text>
      {b.detail && (
        <text x={x} y={top + b.lines.length * 15} className="fill-muted font-mono text-[11px]">
          {b.detail}
        </text>
      )}
    </>
  );
}
