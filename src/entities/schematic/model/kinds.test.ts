import { describe, expect, it } from 'vitest';
import { CIRCUIT_KINDS, isMermaidKind, STUDY_KINDS, VISUAL_KINDS } from './kinds';

describe('visual kinds', () => {
  it('lists every kind once, study visuals first', () => {
    expect(new Set(VISUAL_KINDS).size).toBe(VISUAL_KINDS.length);
    expect(VISUAL_KINDS.slice(0, STUDY_KINDS.length)).toEqual([...STUDY_KINDS]);
    expect(VISUAL_KINDS).toHaveLength(STUDY_KINDS.length + CIRCUIT_KINDS.length);
  });

  it('knows which kinds render as Mermaid', () => {
    expect(isMermaidKind('MIND_MAP')).toBe(true);
    expect(isMermaidKind('POWER_TREE')).toBe(true);
    expect(isMermaidKind('CLASS_TIMELINE')).toBe(false);
    expect(isMermaidKind('KEY_COMPONENTS')).toBe(false);
    expect(isMermaidKind('SIMULATION')).toBe(false);
  });
});
