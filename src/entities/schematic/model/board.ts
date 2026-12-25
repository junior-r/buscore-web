import type { EdgeType, GraphLayout } from './graph-layout';
import { PARTS, type PackageId } from './parts';

/** Millimetres of board per pixel of the schematic layout. */
const MM_PER_PX = 0.16;
/** Clear board around the parts. */
const BORDER = 8;

export interface BoardPart {
  readonly id: string;
  readonly pkg: PackageId;
  /** Centre on the board (x right, z towards the viewer), mm. */
  readonly x: number;
  readonly z: number;
  /** Magnification so small parts stay readable (≥ 1). */
  readonly scale: number;
  /** Quarter turns about the vertical axis (0–3), as the student rotated it. */
  readonly rot: number;
  /** Top of the part (for its floating label). */
  readonly top: number;
  /** Pad centres on the board, mm. */
  readonly pads: readonly (readonly [number, number])[];
}

export interface BoardTrace {
  readonly index: number;
  readonly from: string;
  readonly to: string;
  readonly type: EdgeType | null;
  /** Copper path on the board (x, z) points, orthogonal. */
  readonly points: readonly (readonly [number, number])[];
  /** Trace width, mm: power traces are wider, like on a real board. */
  readonly width: number;
}

/** Where the student moved or turned a piece (board mm; overrides the schematic place). */
export interface Placement {
  readonly x: number;
  readonly z: number;
  readonly rot: number;
}

export interface Board {
  readonly width: number;
  readonly depth: number;
  readonly parts: readonly BoardPart[];
  readonly traces: readonly BoardTrace[];
}

const dist2 = (a: readonly [number, number], b: readonly [number, number]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const nearest = (pads: readonly (readonly [number, number])[], to: readonly [number, number]) => pads.reduce((best, p) => (dist2(p, to) < dist2(best, to) ? p : best));

/** Scale that keeps tiny parts readable (a 2 mm chip drawn ≥ 7 mm wide), never above 4×. */
export function magnify(pkg: PackageId, min = 7): number {
  const [w, , d] = PARTS.packages[pkg].bounds;
  return Math.min(4, Math.max(1, min / Math.max(w, d)));
}

/** A local (x, z) offset turned by `rot` quarter turns, as three.js `rotation.y` turns it. */
export function turn(x: number, z: number, rot: number): readonly [number, number] {
  const a = (rot * Math.PI) / 2;
  const c = Math.round(Math.cos(a));
  const s = Math.round(Math.sin(a));
  // `+ 0` turns -0 into 0 (stable keys and equality).
  return [x * c + z * s + 0, -x * s + z * c + 0];
}

/** Keeps a moved piece on the board (its centre at least 3 mm from the edge). */
export function clampToBoard(board: Pick<Board, 'width' | 'depth'>, x: number, z: number): readonly [number, number] {
  const hx = board.width / 2 - 3;
  const hz = board.depth / 2 - 3;
  return [Math.min(hx, Math.max(-hx, x)), Math.min(hz, Math.max(-hz, z))];
}

/**
 * The circuit as a board: every piece of the schematic layout becomes its physical package at
 * the same place (scaled to mm, centred), and every wire a copper trace between the nearest pads,
 * routed in two straight runs like the schematic. `placement` holds the pieces the student moved
 * or turned; their pads and traces follow.
 */
export function buildBoard(layout: GraphLayout, packageOf: (id: string) => PackageId, placement: ReadonlyMap<string, Placement> = new Map()): Board {
  const width = layout.width * MM_PER_PX + 2 * BORDER;
  const depth = layout.height * MM_PER_PX + 2 * BORDER;
  const parts: BoardPart[] = layout.boxes.map((b) => {
    const pkg = packageOf(b.id);
    const scale = magnify(pkg);
    const moved = placement.get(b.id);
    const x = moved?.x ?? (b.art.x + b.art.w / 2) * MM_PER_PX - layout.width * MM_PER_PX * 0.5;
    const z = moved?.z ?? (b.art.y + b.art.h / 2) * MM_PER_PX - layout.height * MM_PER_PX * 0.5;
    const rot = moved?.rot ?? 0;
    const recipe = PARTS.packages[pkg];
    return {
      id: b.id,
      pkg,
      x,
      z,
      rot,
      scale,
      top: recipe.bounds[1] * scale,
      pads: recipe.pads.map(([px, pz]) => {
        const [dx, dz] = turn(px * scale, pz * scale, rot);
        return [x + dx, z + dz] as const;
      }),
    };
  });
  const byId = new Map(parts.map((p) => [p.id, p]));
  const traces: BoardTrace[] = [];
  for (const e of layout.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    const start = nearest(a.pads, [b.x, b.z]);
    const end = nearest(b.pads, [a.x, a.z]);
    const type = e.type;
    // Two straight runs with one bend halfway, as the schematic wire does.
    const horizontal = layout.direction === 'LR';
    const mid = horizontal ? (start[0] + end[0]) / 2 : (start[1] + end[1]) / 2;
    const points: (readonly [number, number])[] = horizontal ? [start, [mid, start[1]], [mid, end[1]], end] : [start, [start[0], mid], [end[0], mid], end];
    traces.push({
      index: e.index,
      from: e.from,
      to: e.to,
      type,
      points: points.filter((p, i) => i === 0 || dist2(p, points[i - 1]!) > 1e-6),
      width: type === 'POWERS' ? 1.4 : 0.6,
    });
  }
  return { width, depth, parts, traces };
}

/** Point at distance `d` along a polyline (clamped), for charges travelling on a trace. */
export function pointAlong(points: readonly (readonly [number, number])[], d: number): readonly [number, number] {
  let left = Math.max(0, d);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= len && len > 0) return [a[0] + ((b[0] - a[0]) * left) / len, a[1] + ((b[1] - a[1]) * left) / len];
    left -= len;
  }
  return points[points.length - 1]!;
}

export const polylineLength = (points: readonly (readonly [number, number])[]): number => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]), 0);
