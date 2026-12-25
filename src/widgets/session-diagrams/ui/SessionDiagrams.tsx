'use client';

import { useQuery } from '@tanstack/react-query';
import { Expand, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import {
  BsgInteractiveView,
  ClassTimelineView,
  DiagramViewer,
  isMermaidKind,
  KeyComponentsView,
  MermaidDiagram,
  sectionAt,
  sessionSchematicsQuery,
  SimulationView,
  TimingDiagram,
  VisualKindIcon,
  type Schematic,
  type TimelineContent,
} from '@/entities/schematic';
import { viewerQuery } from '@/entities/viewer';
import { VisualPicker, VisualSuggestions } from '@/features/schematic-request';
import { usePlaybackTime } from '@/shared/lib';
import { Badge, Card, EmptyState } from '@/shared/ui';

const STATUS_TONE = { PENDING: 'info', WAITING_QUOTA: 'warn', FAILED: 'danger', READY: 'success' } as const;

/**
 * Visuals of a session: study visuals (mind map, key components, diagnostic flow, timeline) and
 * circuit diagrams. Reviewers get AI suggestions and the picker; everyone can open a diagram
 * full screen and zoom it.
 */
export function SessionDiagrams({ sessionId }: { sessionId: string }) {
  const t = useTranslations('diagrams');
  const viewer = useQuery(viewerQuery());
  const schematics = useQuery(sessionSchematicsQuery(sessionId));
  const canRequest = viewer.data?.permissions.includes('system:read') ?? false;
  const items = schematics.data ?? [];
  // A ready class timeline tells interactive visuals which topic the audio is on.
  const timeline = useMemo(() => schematics.data?.find((s) => s.status === 'READY' && s.timeline)?.timeline ?? null, [schematics.data]);

  return (
    <section className="flex flex-col gap-4" aria-labelledby="diagrams-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="diagrams-title" className="text-lg font-semibold">
          {t('title')}
        </h2>
        {canRequest && <VisualPicker sessionId={sessionId} />}
      </div>
      {canRequest && <VisualSuggestions sessionId={sessionId} existing={items} />}
      {items.length === 0 && (
        <EmptyState icon={<Sparkles />} title={t('emptyTitle')}>
          {t('emptyBody')}
        </EmptyState>
      )}
      <div className="flex flex-col gap-4">
        {items.map((s) => (
          <VisualCard key={s.id} visual={s} timeline={timeline} />
        ))}
      </div>
    </section>
  );
}

type View = 'diagram' | 'interactive';

function VisualCard({ visual: s, timeline }: { visual: Schematic; timeline: TimelineContent | null }) {
  const t = useTranslations('diagrams');
  const [expanded, setExpanded] = useState(false);
  // Circuit graphs open as the interactive schematic (symbols, 3D board); the Mermaid drawing is one tap away.
  const [view, setView] = useState<View>('interactive');
  const title = s.title ?? t(`kind.${s.kind}`);
  const interactive = s.status === 'READY' && s.graph !== null && s.graph.nodes.length > 0;
  const showing: View = interactive ? view : 'diagram';
  const zoomable = s.status === 'READY' && !!s.mermaid && isMermaidKind(s.kind) && showing === 'diagram';

  return (
    <Card as="article" className="flex flex-col gap-3 p-4">
      <header className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong">
          <VisualKindIcon kind={s.kind} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="font-semibold leading-snug">{title}</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={s.status === 'READY' ? 'neutral' : STATUS_TONE[s.status]} dot={s.status !== 'READY'} pulse={s.status === 'PENDING' || s.status === 'WAITING_QUOTA'}>
              {s.status === 'READY' ? t(`kind.${s.kind}`) : t(`status.${s.status}`)}
            </Badge>
            {s.focus && <span className="truncate text-xs text-muted">{t('focusBadge', { focus: s.focus })}</span>}
          </div>
        </div>
        {zoomable && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={`${t('expand')}: ${title}`}
            title={t('expand')}
            className="step flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Expand className="size-5" aria-hidden />
          </button>
        )}
      </header>
      {s.status === 'FAILED' && (s.statusCode || s.statusReason) && (
        <p className="text-xs text-danger">{s.statusCode ? t(`statusCode.${s.statusCode}`) : s.statusReason}</p>
      )}
      {interactive && <ViewSwitch view={showing} onChange={setView} />}
      {s.status === 'READY' &&
        (showing === 'interactive' && s.graph ? (
          <InteractiveBody visual={s} graph={s.graph} timeline={timeline} />
        ) : (
          <VisualBody visual={s} title={title} onExpand={() => setExpanded(true)} />
        ))}
      {zoomable && <DiagramViewer open={expanded} onClose={() => setExpanded(false)} source={s.mermaid!} title={title} />}
    </Card>
  );
}

function ViewSwitch({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const t = useTranslations('diagrams.view');
  return (
    <div role="group" aria-label={t('label')} className="inline-flex self-start rounded-full border border-line bg-surface-2 p-0.5 text-xs font-medium">
      {(['interactive', 'diagram'] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
          className={`rounded-full px-3 py-1.5 transition-colors motion-reduce:transition-none ${view === v ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'}`}
        >
          {t(v)}
        </button>
      ))}
    </div>
  );
}

/** Reads the player time only while the interactive view is open (no re-render otherwise). */
function InteractiveBody({ visual, graph, timeline }: { visual: Schematic; graph: NonNullable<Schematic['graph']>; timeline: TimelineContent | null }) {
  const nowMs = usePlaybackTime();
  const topic = timeline ? (sectionAt(timeline.sections, nowMs)?.title ?? null) : null;
  return <BsgInteractiveView visual={visual} graph={graph} topic={topic} />;
}

function VisualBody({ visual: s, title, onExpand }: { visual: Schematic; title: string; onExpand: () => void }) {
  if (s.simulation) return <SimulationView visual={s} sim={s.simulation} />;
  if (s.timeline) return <ClassTimelineView content={s.timeline} />;
  if (s.components) return <KeyComponentsView content={s.components} />;
  return (
    <>
      {s.mermaid && (
        // Tap the diagram itself to open it full screen (the inline view is scaled to fit).
        <button type="button" onClick={onExpand} className="block w-full cursor-zoom-in rounded-lg focus-visible:ring-2 focus-visible:ring-accent" aria-label={title}>
          <MermaidDiagram source={s.mermaid} title={title} />
        </button>
      )}
      {s.wavedrom && <TimingDiagram wavedrom={s.wavedrom} />}
    </>
  );
}
