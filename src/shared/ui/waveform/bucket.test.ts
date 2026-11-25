import { describe, expect, it } from 'vitest';
import { bucketPeaks } from './bucket';

describe('bucketPeaks', () => {
  it('keeps the loudest value per bucket, scaled to 0..1', () => {
    // 4 bins: |peak| = 10, 64, 128, 0
    expect(bucketPeaks([-10, 5, -2, 64, -128, 3, 0, 0], 2)).toEqual([0.5, 1]);
    expect(bucketPeaks([-10, 5, -2, 64, -128, 3, 0, 0], 4)).toEqual([10 / 128, 0.5, 1, 0]);
  });

  it('handles more buckets than bins and empty input', () => {
    expect(bucketPeaks([0, 64], 3)).toEqual([0.5, 0.5, 0.5]);
    expect(bucketPeaks([], 10)).toEqual([]);
  });
});
