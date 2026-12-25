'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import type { GraphContent, Schematic } from '../api/schematic.queries';
import { glyphOf, symbolOf } from '../model/glyph';
import { packageFor } from '../model/parts';
import { layoutGraph } from '../model/graph-layout';
import { linkState, matchSignalNode, sequenceFrames, type PieceState } from '../model/power-sequence';
import { useStepper } from '../model/use-stepper';
import { CircuitStage } from './CircuitStage';
import { PieceInspector, type PieceInfo } from './PieceInspector';
import { StepControls } from './StepControls';

type Node = GraphContent['nodes'][number];

/** Power trees read top-down; the other circuit graphs left to right. */
const direction = (kind: GraphContent['kind']) => (kind === 'POWER_TREE' ? 'TB' : 'LR');

/**
 * Interactive view of a circuit graph (BSG): tap a piece to see what it is, how it connects and
 * where the class explains it. A power sequence also plays step by step, lighting each rail or
 * signal as it comes up. Built only from the stored graph: no AI call, works for old visuals.
 */
export function BsgInteractiveView({ visual, graph, topic }: { visual: Pick<Schematic, 'sessionId' | 'title'>; graph: GraphContent; topic: string | null }) {
  const t = useTranslations('diagrams');
  const layout = useMemo(
    () => layoutGraph({ nodes: graph.nodes.map((n) => ({ id: n.id, label: n.label, detail: n.voltage, glyph: glyphOf(n) })), edges: graph.edges, direction: direction(graph.kind) }),
    [graph],
  );
  const frames = useMemo(() => (graph.kind === 'POWER_SEQUENCE' ? sequenceFrames(graph) : []), [graph]);
  const simulates = frames.length >= 2;
  const [step, dispatch] = useStepper(frames.length);
  const frame = simulates ? frames[step.index] : undefined;
  const [selected, setSelected] = useState<string | null>(null);
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const packageOf = useCallback(
    (id: string) => {
      const n = byId.get(id);
      return n ? packageFor(n) : 'MODULE';
    },
    [byId],
  );
  const labelOf = useCallback((id: string) => byId.get(id)?.label ?? id, [byId]);
  // Only pieces the sequence talks about have a simulation state worth naming.
  const sequenced = useMemo(() => new Set(frames.flatMap((f) => (f.nodeId ? [f.nodeId] : []))), [frames]);
  const stateOf = (id: string) => (frame && sequenced.has(id) ? stateLabel(frame.states.get(id) ?? 'idle') : null);

  const stateLabel = (s: PieceState) => t(`sim.state.${s}`);
  const describe = (id: string) => {
    const n = byId.get(id);
    if (!n) return id;
    const parts = [n.label, t(`interactive.nodeType.${n.type}`), n.voltage];
    parts.push(stateOf(id));
    return parts.filter(Boolean).join(', ');
  };
  const node = selected ? byId.get(selected) : undefined;

  return (
    <div className="flex flex-col gap-3">
      {topic && (
        <p className="text-xs text-muted">
          {t('sim.nowInClass')} <span className="font-medium text-ink">{topic}</span>
        </p>
      )}
      {simulates && frame && (
        <div className="flex flex-col gap-2 rounded-lg bg-surface-2 p-3">
          <StepControls state={step} dispatch={dispatch} />
          <p aria-live="polite" className="text-sm">
            <span className="font-mono font-medium text-accent-strong">{frame.signal}</span> {t(`sim.event.${frame.event}`)}
            {frame.after && <span className="text-muted"> · {t('sim.after', { signal: frame.after })}</span>}
          </p>
        </div>
      )}
      <CircuitStage
        packageOf={packageOf}
        labelOf={labelOf}
        layout={layout}
        label={visual.title ?? t(`kind.${graph.kind}`)}
        describe={describe}
        selected={selected}
        onSelect={(id) => setSelected((cur) => (cur === id ? null : id))}
        states={frame?.states}
        current={frame?.nodeId ?? null}
        links={frame ? (e) => linkState(e, frame.states, frame.nodeId) : undefined}
        speed={step.speed}
      />
      {simulates && (
        <ol className="flex flex-wrap gap-1.5" aria-label={t('sim.steps')}>
          {frames.map((f, i) => (
            <li key={`${f.order}-${i}`}>
              <button
                type="button"
                onClick={() => dispatch({ type: 'goto', index: i })}
                aria-current={i === step.index ? 'step' : undefined}
                className={`step rounded-full border px-2.5 py-1 font-mono text-[11px] ${
                  i === step.index ? 'border-accent bg-accent-soft text-accent-strong' : i < step.index ? 'border-line bg-surface text-ink' : 'border-line bg-surface text-muted'
                }`}
              >
                {i + 1}. {f.signal}
              </button>
            </li>
          ))}
        </ol>
      )}
      {node ? (
        <PieceInspector piece={bsgPiece(node, graph, stateOf(node.id), t)} sessionId={visual.sessionId} onSelect={setSelected} />
      ) : (
        <p className="text-xs text-muted">{t('interactive.hint')}</p>
      )}
    </div>
  );
}

type T = ReturnType<typeof useTranslations<'diagrams'>>;

/** What the inspector shows for a BSG node. */
function bsgPiece(node: Node, graph: GraphContent, state: string | null, t: T): PieceInfo {
  const label = new Map(graph.nodes.map((n) => [n.id, n.label]));
  // Outgoing links read "alimenta a X", incoming ones "alimentado por X".
  const link = (dir: 'edgeType' | 'edgeTypeIn', id: string, type: GraphContent['edges'][number]['type'], note: string | null) => ({
    id,
    label: label.get(id) ?? id,
    relation: t(`interactive.${dir}.${type}`),
    note,
  });
  const steps = graph.sequence.filter((s) => matchSignalNode(s.signal, graph.nodes) === node.id);
  return {
    label: node.label,
    typeLabel: t(`interactive.nodeType.${node.type}`),
    value: node.voltage,
    state,
    symbol: symbolOf(node),
    package: packageFor(node),
    role: null,
    notes: null,
    reading: null,
    extra: steps.length > 0 ? steps.map((s) => t('interactive.sequenceStep', { order: s.order, event: t(`sim.event.${s.event}`) })).join(' · ') : null,
    outgoing: graph.edges.filter((e) => e.from === node.id).map((e) => link('edgeType', e.to, e.type, e.label)),
    incoming: graph.edges.filter((e) => e.to === node.id).map((e) => link('edgeTypeIn', e.from, e.type, e.label)),
    // Newer graphs quote the class for each node (grounded on the server) with its time.
    quote: node.evidence ? { text: node.evidence.quote, startMs: node.startMs } : null,
    conceptName: node.conceptName,
  };
}
