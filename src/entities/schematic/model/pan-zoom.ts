/** Pan/zoom state of the diagram viewer: content is drawn at `translate(x, y) scale(scale)`. */
export interface View {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export const MIN_SCALE = 0.2;
export const MAX_SCALE = 8;

const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

/** Zooms by `factor` keeping the point (px, py) of the viewport fixed under the cursor/fingers. */
export function zoomAt(view: View, factor: number, px: number, py: number): View {
  const scale = clampScale(view.scale * factor);
  const k = scale / view.scale;
  return { scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
}

/** Centers content of size (w, h) in a box (bw, bh) with a margin, never above 100 % for small diagrams. */
export function fitView(w: number, h: number, bw: number, bh: number, margin = 24): View {
  if (w <= 0 || h <= 0 || bw <= 0 || bh <= 0) return { x: 0, y: 0, scale: 1 };
  const scale = clampScale(Math.min((bw - margin * 2) / w, (bh - margin * 2) / h, 1.5));
  return { scale, x: (bw - w * scale) / 2, y: (bh - h * scale) / 2 };
}

/** Distance and midpoint of two pointers (pinch). */
export function pinch(a: { x: number; y: number }, b: { x: number; y: number }): { distance: number; cx: number; cy: number } {
  return { distance: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
}
