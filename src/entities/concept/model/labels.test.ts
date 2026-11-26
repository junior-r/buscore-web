import { describe, expect, it } from 'vitest';
import { isGrounded, relationKey } from './labels';

describe('concept labels', () => {
  it('reads relations from the current concept’s side', () => {
    expect(relationKey('POWERS', 'OUT')).toBe('relation.POWERS.out');
    expect(relationKey('POWERS', 'IN')).toBe('relation.POWERS.in');
  });

  it('applies the grounding threshold (0.8)', () => {
    expect(isGrounded(1)).toBe(true);
    expect(isGrounded(0.79)).toBe(false);
  });
});
