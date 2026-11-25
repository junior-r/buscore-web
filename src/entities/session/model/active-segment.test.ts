import { describe, expect, it } from 'vitest';
import { findActiveSegment } from './active-segment';

const segments = [
  { startMs: 0, endMs: 4000 },
  { startMs: 5000, endMs: 9000 },
  { startMs: 10_000, endMs: 14_000 },
];

describe('findActiveSegment', () => {
  it.each([
    [0, 0],
    [3999, 0],
    [4500, 0], // gap: previous segment stays active
    [5000, 1],
    [60_000, 2],
  ])('at %i ms → segment %i', (ms, index) => {
    expect(findActiveSegment(segments, ms)).toBe(index);
  });

  it('returns -1 before the first segment or without segments', () => {
    expect(findActiveSegment([{ startMs: 1000, endMs: 2000 }], 500)).toBe(-1);
    expect(findActiveSegment([], 0)).toBe(-1);
  });
});
