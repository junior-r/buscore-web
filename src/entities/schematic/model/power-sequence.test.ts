import { describe, expect, it } from 'vitest';
import type { GraphContent } from '../api/schematic.queries';
import { isActiveLow, levelAfter, linkState, matchSignalNode, sequenceFrames } from './power-sequence';

const node = (id: string, label: string): GraphContent['nodes'][number] => ({ id, label, type: 'SIGNAL', symbol: null, package: null, level: 0, voltage: null, conceptName: null, evidence: null, startMs: null });
const nodes = [node('v3_alw', '3V ALW'), node('rsmrst', 'RSMRST#'), node('pwr_btn', 'PWR_BTN#'), node('slp_s3', 'SLP_S3#'), node('pch', 'PCH')];

describe('matchSignalNode', () => {
  it('matches by folded label or id, then by containment', () => {
    expect(matchSignalNode('rsmrst#', nodes)).toBe('rsmrst');
    expect(matchSignalNode('3V_ALW', nodes)).toBe('v3_alw');
    expect(matchSignalNode('SLP_S3', nodes)).toBe('slp_s3');
    expect(matchSignalNode('PWR', nodes)).toBe('pwr_btn');
    expect(matchSignalNode('VCORE', nodes)).toBeNull();
    expect(matchSignalNode('#', nodes)).toBeNull();
  });
});

describe('levelAfter', () => {
  it('knows active-low signals', () => {
    expect(isActiveLow('PWR_BTN#')).toBe(true);
    expect(isActiveLow('rsmrst_n')).toBe(true);
    expect(isActiveLow('VCORE')).toBe(false);
    expect(levelAfter('SLP_S3#', 'ASSERTS')).toBe('low');
    expect(levelAfter('SLP_S3#', 'DEASSERTS')).toBe('high');
    expect(levelAfter('PWR_OK', 'ASSERTS')).toBe('high');
    expect(levelAfter('VCORE', 'FALLS')).toBe('low');
    expect(levelAfter('PWR_BTN#', 'PULSES_LOW')).toBeNull();
  });
});

describe('sequenceFrames', () => {
  const graph = {
    nodes,
    sequence: [
      { order: 3, signal: 'PWR_BTN#', event: 'PULSES_LOW' as const, after: 'RSMRST#' },
      { order: 1, signal: '3V ALW', event: 'RISES' as const, after: null },
      { order: 2, signal: 'RSMRST#', event: 'DEASSERTS' as const, after: '3V ALW' },
      { order: 4, signal: 'SLP_S3#', event: 'ASSERTS' as const, after: 'PWR_BTN#' },
      { order: 5, signal: 'VCORE', event: 'RISES' as const, after: 'SLP_S3#' },
    ],
  };

  it('orders steps and accumulates node states', () => {
    const f = sequenceFrames(graph);
    expect(f.map((x) => x.order)).toEqual([1, 2, 3, 4, 5]);
    expect(f[0]!.states.get('v3_alw')).toBe('high');
    expect(f[0]!.states.get('pch')).toBe('idle');
    // RSMRST# is active low: releasing the reset takes it high.
    expect(f[1]!.states.get('rsmrst')).toBe('high');
    expect(f[2]!.states.get('pwr_btn')).toBe('pulse');
    // A pulse shows only in its own step.
    expect(f[3]!.states.get('pwr_btn')).toBe('idle');
    expect(f[3]!.states.get('slp_s3')).toBe('low');
    expect(f[3]!.states.get('v3_alw')).toBe('high');
  });

  it('keeps steps whose signal has no node (nothing highlighted)', () => {
    const last = sequenceFrames(graph).at(-1)!;
    expect(last.nodeId).toBeNull();
    expect(last.signal).toBe('VCORE');
  });
});

describe('linkState', () => {
  const states = new Map([
    ['a', 'high' as const],
    ['b', 'high' as const],
    ['c', 'idle' as const],
  ]);
  it('flows into the step node from an active source, is live between active nodes', () => {
    expect(linkState({ from: 'a', to: 'c' }, states, 'c')).toBe('flow');
    expect(linkState({ from: 'a', to: 'b' }, states, null)).toBe('live');
    expect(linkState({ from: 'c', to: 'a' }, states, null)).toBe('idle');
    // An active-low signal driven low still propagates its change.
    expect(linkState({ from: 'c', to: 'a' }, states, 'c')).toBe('flow');
  });
});
