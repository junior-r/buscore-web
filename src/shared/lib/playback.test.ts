import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { publishPlaybackTime, usePlaybackTime } from './playback';

describe('playback time', () => {
  it('delivers the player time to readers, rounded and never negative', () => {
    const { result } = renderHook(() => usePlaybackTime());
    act(() => publishPlaybackTime(1234.6));
    expect(result.current).toBe(1235);
    act(() => publishPlaybackTime(-5));
    expect(result.current).toBe(0);
  });
});
