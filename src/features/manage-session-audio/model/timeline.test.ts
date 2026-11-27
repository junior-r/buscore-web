import { describe, expect, it } from 'vitest';
import type { SessionAsset } from '@/entities/session';
import { moveItem, relayout } from './timeline';

const asset = (id: string, durationSec: number | null): SessionAsset => ({
  id,
  position: 0,
  originalFilename: `${id}.m4a`,
  durationSec,
  offsetMs: 0,
  transcriptReady: false,
  job: null,
});

describe('class timeline (client)', () => {
  it('moves items and ignores out-of-range moves', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b']);
  });

  it('recomputes positions and offsets from durations', () => {
    const out = relayout([asset('b', 120.5), asset('a', 60), asset('c', null)]);
    expect(out.map((a) => [a.id, a.position, a.offsetMs])).toEqual([
      ['b', 0, 0],
      ['a', 1, 120_500],
      ['c', 2, 180_500],
    ]);
  });
});
