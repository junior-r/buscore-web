import { describe, expect, it } from 'vitest';
import { initialStepper, stepDelay, stepper } from './stepper';

describe('stepper', () => {
  it('plays to the last step and stops there', () => {
    let s = stepper(initialStepper(3), { type: 'toggle' });
    expect(s.playing).toBe(true);
    s = stepper(s, { type: 'tick' });
    expect(s).toMatchObject({ index: 1, playing: true });
    s = stepper(s, { type: 'tick' });
    expect(s).toMatchObject({ index: 2, playing: false });
    expect(stepper(s, { type: 'tick' })).toBe(s);
  });

  it('restarts from the first step when played at the end', () => {
    const s = stepper({ ...initialStepper(3), index: 2 }, { type: 'toggle' });
    expect(s).toMatchObject({ index: 0, playing: true });
  });

  it('manual moves pause and stay in range', () => {
    const playing = { ...initialStepper(3), playing: true, index: 1 };
    expect(stepper(playing, { type: 'next' })).toMatchObject({ index: 2, playing: false });
    expect(stepper(playing, { type: 'prev' })).toMatchObject({ index: 0, playing: false });
    expect(stepper(playing, { type: 'goto', index: 9 })).toMatchObject({ index: 2 });
    expect(stepper(initialStepper(3), { type: 'prev' }).index).toBe(0);
  });

  it('does not play a single step, and clamps when steps go away', () => {
    expect(stepper(initialStepper(1), { type: 'toggle' }).playing).toBe(false);
    expect(stepper({ ...initialStepper(5), index: 4, playing: true }, { type: 'count', count: 2 })).toMatchObject({ index: 1, count: 2, playing: true });
    expect(stepper({ ...initialStepper(5), playing: true }, { type: 'count', count: 1 }).playing).toBe(false);
  });

  it('runs faster at higher speeds', () => {
    expect(stepDelay(2)).toBeLessThan(stepDelay(1));
    expect(stepDelay(0.5)).toBe(2 * stepDelay(1));
  });
});
