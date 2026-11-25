import { describe, expect, it } from 'vitest';
import { uuidv7 } from './uuidv7';

describe('uuidv7', () => {
  it('has version 7, the RFC variant and the timestamp prefix', () => {
    expect(uuidv7(0x0193_6b2a_1234)).toMatch(/^01936b2a-1234-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(uuidv7(1000) < uuidv7(2000)).toBe(true);
  });
});
