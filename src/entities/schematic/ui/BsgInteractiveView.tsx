'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { formatClock, requestSeek } from '@/shared/lib';
import { conceptMapQuery, type GraphContent, type Schematic } from '../api/schematic.queries';
import { layoutGraph } from '../model/graph-layout';
import { linkState, matchSignalNode, sequenceFrames, type PieceState } from '../model/power-sequence';
import { useStepper } from '../model/use-stepper';
import { InteractiveGraph } from './InteractiveGraph';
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
    () => layoutGraph({ nodes: graph.nodes.map((n) => ({ id: n.id, label: n.label, detail: n.voltage })), edges: graph.edges, direction: direction(graph.kind) }),
    [graph],
  );
  const frames = useMemo(() => (graph.kind === 'POWER_SEQUENCE' ? sequenceFrames(graph) : []), [graph]);
  const simulates = frames.length >= 2;
  const [step, dispatch] = useStepper(frames.length);
  const frame = simulates ? frames[step.index] : undefined;
  const [selected, setSelected] = useState<string | null>(null);
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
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
      <InteractiveGraph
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
        <PieceInspector node={node} graph={graph} sessionId={visual.sessionId} state={stateOf(node.id)} onSelect={setSelected} />
      ) : (
        <p className="text-xs text-muted">{t('interactive.hint')}</p>
      )}
    </div>
  );
}

function PieceInspector({
  node,
  graph,
  sessionId,
  state,
  onSelect,
}: {
  node: Node;
  graph: GraphContent;
  sessionId: string;
  state: string | null;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations('diagrams');
  const label = new Map(graph.nodes.map((n) => [n.id, n.label]));
  const outgoing = graph.edges.filter((e) => e.from === node.id);
  const incoming = graph.edges.filter((e) => e.to === node.id);
  const steps = graph.sequence.filter((s) => matchSignalNode(s.signal, graph.nodes) === node.id);
  // The concept behind the piece (from the class's knowledge graph): definition and first mention.
  const concepts = useQuery({ ...conceptMapQuery(sessionId), enabled: node.conceptName !== null });
  const concept = node.conceptName ? concepts.data?.nodes.find((c) => c.name.toLowerCase() === node.conceptName!.toLowerCase()) : undefined;

  return (
    <section aria-label={t('interactive.inspector', { piece: node.label })} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 animate-enter">
      <header className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h4 className="font-semibold">{node.label}</h4>
        <span className="text-xs text-muted">{t(`interactive.nodeType.${node.type}`)}</span>
        {node.voltage && <span className="font-mono text-xs text-accent-strong">{node.voltage}</span>}
        {state && <span className="ml-auto rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-muted">{state}</span>}
      </header>
      {concept && <p className="text-sm">{concept.definition}</p>}
      {(outgoing.length > 0 || incoming.length > 0) && (
        <dl className="grid gap-2 text-sm">
          {outgoing.length > 0 && <Links title={t('interactive.outgoing')} icon="out" edges={outgoing.map((e) => ({ id: e.to, type: e.type, note: e.label }))} label={label} onSelect={onSelect} />}
          {incoming.length > 0 && <Links title={t('interactive.incoming')} icon="in" edges={incoming.map((e) => ({ id: e.from, type: e.type, note: e.label }))} label={label} onSelect={onSelect} />}
        </dl>
      )}
      {steps.length > 0 && (
        <p className="text-xs text-muted">{steps.map((s) => t('interactive.sequenceStep', { order: s.order, event: t(`sim.event.${s.event}`) })).join(' · ')}</p>
      )}
      {concept && (
        <div className="flex flex-wrap gap-2">
          {concept.firstMs !== null && (
            <button
              type="button"
              onClick={() => requestSeek(concept.firstMs!)}
              className="step inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent-strong hover:bg-accent hover:text-accent-ink"
            >
              <Play className="size-3.5" aria-hidden />
              {t('jumpTo', { time: formatClock(concept.firstMs) })}
            </button>
          )}
          <Link href={`/concepts/${concept.id}`} className="draw self-center text-xs text-muted hover:text-ink">
            {t('interactive.openConcept')}
          </Link>
        </div>
      )}
    </section>
  );
}

function Links({
  title,
  icon,
  edges,
  label,
  onSelect,
}: {
  title: string;
  icon: 'in' | 'out';
  edges: { id: string; type: GraphContent['edges'][number]['type']; note: string | null }[];
  label: Map<string, string>;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations('diagrams.interactive');
  const Icon = icon === 'out' ? ArrowRight : ArrowLeft;
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">{title}</dt>
      <dd>
        <ul className="flex flex-col gap-1">
          {edges.map((e, i) => (
            <li key={`${e.id}-${i}`}>
              <button type="button" onClick={() => onSelect(e.id)} className="group inline-flex items-center gap-1.5 text-left hover:text-accent-strong">
                <Icon className="size-3.5 shrink-0 text-muted group-hover:text-accent" aria-hidden />
                <span className="text-muted">{t(`edgeType.${e.type}`)}</span>
                <span className="font-medium">{label.get(e.id) ?? e.id}</span>
                {e.note && <span className="text-xs text-muted">({e.note})</span>}
              </button>
            </li>
          ))}
        </ul>
      </dd>
    </div>
  );
}
