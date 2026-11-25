import { describe, expect, it } from 'vitest';
import { nextQueue } from './ratings';

describe('nextQueue', () => {
  const q = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('drops the reviewed card', () => {
    expect(nextQueue(q, q[0]!, 3).map((c) => c.id)).toEqual(['b', 'c']);
  });

  it('"Otra vez" sends it to the end of the session', () => {
    expect(nextQueue(q, q[0]!, 1).map((c) => c.id)).toEqual(['b', 'c', 'a']);
  });
});
