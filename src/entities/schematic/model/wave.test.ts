import { describe, expect, it } from 'vitest';
import { waveLevels, wavePoints } from './wave';

describe('waveLevels', () => {
  it('expands repeats and reads levels', () => {
    expect(waveLevels('01..0.')).toEqual([0, 1, 1, 1, 0, 0]);
    expect(waveLevels('1..01.')).toEqual([1, 1, 1, 0, 1, 1]);
  });
});

describe('wavePoints', () => {
  it('draws vertical edges on level changes', () => {
    expect(wavePoints([0, 1], 10, 20)).toBe('0,18 10,18 10,18 10,2 20,2');
  });
});
