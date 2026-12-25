import { describe, expect, it } from 'vitest';
import type { SimulationContent } from '../api/schematic.queries';
import { simulationFrame, simulationLayoutInput, stepAt } from './simulation';

const piece = (id: string, value: string | null = null): SimulationContent['pieces'][number] => ({
  id,
  label: id.toUpperCase(),
  type: 'SIGNAL',
  symbol: null,
  package: null,
  role: 'r',
  notes: null,
  value,
  conceptName: null,
  evidence: null,
  startMs: null,
});
const step = (over: Partial<SimulationContent['steps'][number]>): SimulationContent['steps'][number] => ({
  id: 's',
  title: 't',
  narration: 'n',
  phase: null,
  active: [],
  flows: [],
  readings: [],
  segmentFrom: 0,
  segmentTo: 0,
  startMs: 0,
  endMs: 0,
  ...over,
});
const sim: SimulationContent = {
  schema: 'sim.v1',
  title: 'Encendido',
  topic: 'Secuencia',
  pieces: [piece('b_plus', '19 V'), piece('kbc'), piece('pwr_btn'), piece('vcore')],
  links: [
    { id: 'l1', from: 'b_plus', to: 'kbc', type: 'POWERS', label: null },
    { id: 'l2', from: 'pwr_btn', to: 'kbc', type: 'SIGNAL', label: null },
    { id: 'l3', from: 'kbc', to: 'vcore', type: 'ENABLES', label: null },
  ],
  steps: [],
};

describe('simulation model', () => {
  it('lays out pieces with their value as the second line', () => {
    const input = simulationLayoutInput(sim);
    expect(input.nodes[0]).toEqual({ id: 'b_plus', label: 'B_PLUS', detail: '19 V', glyph: { kind: 'signal' } });
    expect(input.edges).toHaveLength(3);
  });

  it('draws a step: active pieces, pulses, flows and live links', () => {
    const f = simulationFrame(
      sim,
      step({ active: ['b_plus', 'kbc'], flows: [{ link: 'l2', state: 'PULSE' }, { link: 'l3', state: 'OFF' }], readings: [{ piece: 'b_plus', text: '19 V' }] }),
    );
    expect(f.states.get('b_plus')).toBe('high');
    expect(f.states.get('kbc')).toBe('pulse');
    expect(f.states.get('vcore')).toBe('idle');
    expect(f.links).toEqual(['live', 'flow', 'idle']);
    expect(f.current).toBe('kbc');
    expect(f.readings.get('b_plus')).toBe('19 V');
  });

  it('the current piece is the first active one without a pulse', () => {
    expect(simulationFrame(sim, step({ active: ['vcore'] })).current).toBe('vcore');
    expect(simulationFrame(sim, step({})).current).toBeNull();
  });

  it('finds the step the class is on', () => {
    const steps = [{ startMs: 1000 }, { startMs: 5000 }, { startMs: 5000 }, { startMs: 9000 }];
    expect(stepAt(steps, 0)).toBe(-1);
    expect(stepAt(steps, 1000)).toBe(0);
    expect(stepAt(steps, 7000)).toBe(2);
    expect(stepAt(steps, 99_000)).toBe(3);
  });
});
