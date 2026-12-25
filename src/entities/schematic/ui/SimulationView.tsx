'use client';

import { Play, Radio } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatClock, requestSeek, usePlaybackTime } from '@/shared/lib';
import type { Schematic, SimulationContent } from '../api/schematic.queries';
import { layoutGraph } from '../model/graph-layout';
import { symbolOf } from '../model/glyph';
import { packageFor } from '../model/parts';
import { simulationFrame, simulationLayoutInput, stepAt } from '../model/simulation';
import { useStepper } from '../model/use-stepper';
import { CircuitStage } from './CircuitStage';
import { PieceInspector, type PieceInfo } from './PieceInspector';
import { StepControls } from './StepControls';

type Piece = SimulationContent['pieces'][number];

/**
 * A topic of the class played like a circuit simulator: each step lights its active pieces and
 * the links whose signal changes, with the narration and the values of that step. "Seguir la
 * clase" moves the steps with the audio; any manual control stops following. Every step and piece
 * jumps the player to the moment the class explains it.
 */
export function SimulationView({ visual, sim }: { visual: Pick<Schematic, 'sessionId' | 'title'>; sim: SimulationContent }) {
  const t = useTranslations('diagrams');
  const layout = useMemo(() => layoutGraph(simulationLayoutInput(sim)), [sim]);
  const frames = useMemo(() => sim.steps.map((s) => simulationFrame(sim, s)), [sim]);
  const [step, dispatch] = useStepper(sim.steps.length);
  const [follow, setFollow] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const current = sim.steps[step.index]!;
  const frame = frames[step.index]!;
  const byId = useMemo(() => new Map(sim.pieces.map((p) => [p.id, p])), [sim]);
  const packageOf = useCallback(
    (id: string) => {
      const p = byId.get(id);
      return p ? packageFor(p) : 'MODULE';
    },
    [byId],
  );
  const labelOf = useCallback((id: string) => byId.get(id)?.label ?? id, [byId]);

  const control: typeof dispatch = (action) => {
    // Driving the simulation by hand stops following the audio (speed changes don't).
    if (action.type !== 'speed') setFollow(false);
    dispatch(action);
  };

  const stateLabel = (id: string) => t(`sim.state.${frame.states.get(id) ?? 'idle'}`);
  const describe = (id: string) => {
    const p = byId.get(id);
    if (!p) return id;
    return [p.label, t(`interactive.nodeType.${p.type}`), frame.readings.get(id) ?? p.value, stateLabel(id)].filter(Boolean).join(', ');
  };
  const piece = selected ? byId.get(selected) : undefined;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted">{t('sim.topic')}:</span>
        <span className="font-medium">{sim.topic}</span>
        {current.phase && <span className="rounded-full bg-accent-soft px-2 py-0.5 font-medium text-accent-strong">{current.phase}</span>}
      </div>

      <div className="flex flex-col gap-2 rounded-lg bg-surface-2 p-3">
        <StepControls state={step} dispatch={control} />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={follow}
            onClick={() => setFollow((f) => !f)}
            title={t('sim.followHint')}
            className={`step inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
              follow ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line bg-surface text-muted hover:text-ink'
            }`}
          >
            <Radio className="size-3.5" aria-hidden />
            {t('sim.follow')}
          </button>
          <button type="button" onClick={() => requestSeek(current.startMs)} className="step inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted hover:text-ink">
            <Play className="size-3.5 text-accent" aria-hidden />
            {t('sim.goToMoment')} <span className="font-mono tabular-nums">{formatClock(current.startMs)}</span>
          </button>
        </div>
        <div aria-live="polite" className="flex flex-col gap-1">
          <p className="text-sm font-medium">{t('sim.stepTitle', { step: step.index + 1, title: current.title })}</p>
          <p className="text-sm text-muted">{current.narration}</p>
          {current.readings.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {current.readings.map((r, i) => (
                <li key={`${r.piece}-${i}`} className="rounded-md bg-surface px-2 py-0.5 text-xs">
                  {byId.get(r.piece)?.label ?? r.piece} <span className="font-mono font-medium text-accent-strong">{r.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {follow && <FollowClass steps={sim.steps} index={step.index} onStep={(i) => dispatch({ type: 'goto', index: i })} />}

      <CircuitStage
        packageOf={packageOf}
        labelOf={labelOf}
        layout={layout}
        label={visual.title ?? sim.title}
        describe={describe}
        selected={selected}
        onSelect={(id) => setSelected((cur) => (cur === id ? null : id))}
        states={frame.states}
        current={frame.current}
        links={(e) => frame.links[e.index] ?? 'idle'}
        speed={step.speed}
      />

      <ol className="flex flex-col gap-1" aria-label={t('sim.steps')}>
        {sim.steps.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => control({ type: 'goto', index: i })}
              aria-current={i === step.index ? 'step' : undefined}
              className={`flex w-full items-baseline gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${
                i === step.index ? 'bg-accent-soft text-accent-strong' : 'text-muted hover:bg-surface-2 hover:text-ink'
              }`}
            >
              <span className="font-mono tabular-nums">{formatClock(s.startMs)}</span>
              <span className={i === step.index ? 'font-medium' : undefined}>
                {i + 1}. {s.title}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {piece ? (
        <PieceInspector piece={simPiece(piece, sim, frame.readings.get(piece.id) ?? null, stateLabel(piece.id), t)} sessionId={visual.sessionId} onSelect={setSelected} />
      ) : (
        <p className="text-xs text-muted">{t('interactive.hint')}</p>
      )}
    </div>
  );
}

/** Reads the player time only while following (no re-render otherwise). */
function FollowClass({ steps, index, onStep }: { steps: SimulationContent['steps']; index: number; onStep: (i: number) => void }) {
  const t = useTranslations('diagrams.sim');
  const at = stepAt(steps, usePlaybackTime());
  useEffect(() => {
    if (at >= 0 && at !== index) onStep(at);
  }, [at, index, onStep]);
  return at < 0 ? <p className="text-xs text-muted">{t('noStep')}</p> : null;
}

type T = ReturnType<typeof useTranslations<'diagrams'>>;

/** What the inspector shows for a simulation piece. */
function simPiece(p: Piece, sim: SimulationContent, reading: string | null, state: string, t: T): PieceInfo {
  const label = new Map(sim.pieces.map((x) => [x.id, x.label]));
  // Outgoing links read "alimenta a X", incoming ones "alimentado por X".
  const link = (dir: 'edgeType' | 'edgeTypeIn', id: string, type: SimulationContent['links'][number]['type'], note: string | null) => ({
    id,
    label: label.get(id) ?? id,
    relation: t(`interactive.${dir}.${type}`),
    note,
  });
  return {
    label: p.label,
    typeLabel: t(`interactive.nodeType.${p.type}`),
    value: p.value,
    state,
    symbol: symbolOf(p),
    package: packageFor(p),
    role: p.role,
    notes: p.notes,
    reading,
    extra: null,
    outgoing: sim.links.filter((l) => l.from === p.id).map((l) => link('edgeType', l.to, l.type, l.label)),
    incoming: sim.links.filter((l) => l.to === p.id).map((l) => link('edgeTypeIn', l.from, l.type, l.label)),
    quote: p.evidence ? { text: p.evidence.quote, startMs: p.startMs } : null,
    conceptName: p.conceptName,
  };
}
