import type { TranscriptSegment } from '../api/session.queries';

/**
 * Index of the segment playing at `ms` (binary search on start times; segments are sorted).
 * Between two segments the previous one stays active; before the first, -1.
 */
export function findActiveSegment(segments: readonly Pick<TranscriptSegment, 'startMs' | 'endMs'>[], ms: number): number {
  let lo = 0;
  let hi = segments.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (segments[mid]!.startMs <= ms) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}
