import type { SimulationContent } from '../api/schematic.queries';
import { glyphOf } from './glyph';
import type { LayoutInput } from './graph-layout';
import type { LinkState, PieceState } from './power-sequence';

type Step = SimulationContent['steps'][number];

/** Pieces and links as the interactive graph draws them (value as the second line). */
export function simulationLayoutInput(sim: SimulationContent): LayoutInput {
  return {
    nodes: sim.pieces.map((p) => ({ id: p.id, label: p.label, detail: p.value, glyph: glyphOf(p) })),
    edges: sim.links.map((l) => ({ from: l.from, to: l.to, type: l.type })),
    direction: 'LR',
  };
}

export interface SimulationFrame {
  readonly states: ReadonlyMap<string, PieceState>;
  /** Link state by index in `sim.links`. */
  readonly links: readonly LinkState[];
  /** The piece the step is about: the first active one (pulse target first). */
  readonly current: string | null;
  readonly readings: ReadonlyMap<string, string>;
}

/**
 * One step as drawn: active pieces are on, the target of a PULSE flow pulses, links that change
 * (ON/PULSE) carry the flow, OFF links and the rest stay idle, links between two active pieces are
 * live.
 */
export function simulationFrame(sim: SimulationContent, step: Step): SimulationFrame {
  const active = new Set(step.active);
  const flows = new Map(step.flows.map((f) => [f.link, f.state]));
  const states = new Map<string, PieceState>(sim.pieces.map((p) => [p.id, active.has(p.id) ? 'high' : 'idle']));
  let pulsed: string | null = null;
  for (const l of sim.links) {
    if (flows.get(l.id) === 'PULSE') {
      states.set(l.to, 'pulse');
      pulsed ??= l.to;
    }
  }
  const links = sim.links.map((l): LinkState => {
    const f = flows.get(l.id);
    if (f === 'ON' || f === 'PULSE') return 'flow';
    if (f === 'OFF') return 'idle';
    return active.has(l.from) && active.has(l.to) ? 'live' : 'idle';
  });
  return { states, links, current: pulsed ?? step.active[0] ?? null, readings: new Map(step.readings.map((r) => [r.piece, r.text])) };
}

/**
 * The step the class is on at `ms`: the last one that has started (steps never start before the
 * previous one), so a gap keeps the previous step on screen. -1 before the first step.
 */
export function stepAt(steps: readonly Pick<Step, 'startMs'>[], ms: number): number {
  let found = -1;
  steps.forEach((s, i) => {
    if (s.startMs <= ms) found = i;
  });
  return found;
}
