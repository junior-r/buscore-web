import { describe, expect, it } from 'vitest';
import { groundingLabel, relationLabel } from './labels';

describe('concept labels', () => {
  it('reads relations from the current concept’s side', () => {
    expect(relationLabel('POWERS', 'OUT')).toBe('alimenta a');
    expect(relationLabel('POWERS', 'IN')).toBe('es alimentado por');
  });

  it('shows the grounding threshold (0.8)', () => {
    expect(groundingLabel(1)).toBe('Cita verificada');
    expect(groundingLabel(0.79)).toBe('Cita sin verificar');
  });
});
