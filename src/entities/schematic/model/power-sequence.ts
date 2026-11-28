import type { GraphContent } from '../api/schematic.queries';

type Node = GraphContent['nodes'][number];
type Step = GraphContent['sequence'][number];

/**
 * How a piece looks in one step of a simulation: idle = not reached yet; high = rail up or signal
 * at high level; low = driven low; pulse = a short pulse in this step.
 */
export type PieceState = 'idle' | 'high' | 'low' | 'pulse';
/** idle = nothing; live = both ends powered/active; flow = carrying this step's change. */
export type LinkState = 'idle' | 'live' | 'flow';

export interface SequenceFrame {
  readonly order: number;
  readonly signal: string;
  readonly event: Step['event'];
  readonly after: string | null;
  /** The node the step's signal is drawn as (null when the graph has no node for it). */
  readonly nodeId: string | null;
  /** State of every node after this step. */
  readonly states: ReadonlyMap<string, PieceState>;
}

/** "PWR_OK#", "pwr ok", "Pwr-Ok" → "pwrok". */
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** The node a sequence signal refers to: same folded label or id, else a label that contains it. */
export function matchSignalNode(signal: string, nodes: readonly Node[]): string | null {
  const key = fold(signal);
  if (!key) return null;
  const exact = nodes.find((n) => fold(n.label) === key || fold(n.id) === key);
  if (exact) return exact.id;
  if (key.length < 3) return null;
  return nodes.find((n) => fold(n.label).includes(key))?.id ?? null;
}

/** Active-low signals (PWR_BTN#, RSMRST_N): asserting drives them low. */
export const isActiveLow = (signal: string): boolean => /(#|_n)\s*$/i.test(signal.trim());

/** Electrical level after an event (null = a pulse, which returns to the previous level). */
export function levelAfter(signal: string, event: Step['event']): 'high' | 'low' | null {
  switch (event) {
    case 'RISES':
      return 'high';
    case 'FALLS':
      return 'low';
    case 'ASSERTS':
      return isActiveLow(signal) ? 'low' : 'high';
    case 'DEASSERTS':
      return isActiveLow(signal) ? 'high' : 'low';
    default:
      return null;
  }
}

/**
 * One frame per power-sequence step (in order), with every node's state after it: the step's
 * signal takes its new level (active-low aware), a pulse shows only in its own step.
 */
export function sequenceFrames(graph: Pick<GraphContent, 'nodes' | 'sequence'>): SequenceFrame[] {
  const steps = [...graph.sequence].sort((a, b) => a.order - b.order);
  const settled = new Map<string, PieceState>(graph.nodes.map((n) => [n.id, 'idle']));
  return steps.map((step) => {
    const nodeId = matchSignalNode(step.signal, graph.nodes);
    const states = new Map(settled);
    if (nodeId) {
      const level = levelAfter(step.signal, step.event);
      if (level) settled.set(nodeId, level);
      states.set(nodeId, level ?? 'pulse');
    }
    return { order: step.order, signal: step.signal, event: step.event, after: step.after, nodeId, states };
  });
}

const active = (s: PieceState | undefined) => s === 'high' || s === 'pulse';

/**
 * How an edge is drawn in a frame (`current` = the node that changed in this step): the change
 * flows out of it (whatever its new level) and into it from an active source.
 */
export function linkState(edge: { from: string; to: string }, states: ReadonlyMap<string, PieceState>, current: string | null): LinkState {
  const from = states.get(edge.from);
  const to = states.get(edge.to);
  if (current !== null && (edge.from === current || (edge.to === current && active(from)))) return 'flow';
  return active(from) && active(to) ? 'live' : 'idle';
}
