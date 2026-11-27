import type { SessionAsset } from '@/entities/session';

/** Moves the item at `from` to `to` (array index), returning a new array. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/** Positions and offsets after a local reorder (what the server will answer), for optimistic UI. */
export function relayout(assets: readonly SessionAsset[]): SessionAsset[] {
  let offset = 0;
  return assets.map((a, position) => {
    const next = { ...a, position, offsetMs: Math.round(offset) };
    offset += (a.durationSec ?? 0) * 1000;
    return next;
  });
}
