import { describe, expect, it } from 'vitest';
import { formatClock } from './time';

describe('formatClock', () => {
  it('formats minutes and hours', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(75_500)).toBe('1:15');
    expect(formatClock(3_725_000)).toBe('1:02:05');
  });
});
