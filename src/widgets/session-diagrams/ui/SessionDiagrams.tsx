'use client';

import { useQuery } from '@tanstack/react-query';
import { Expand, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  ClassTimelineView,
  DiagramViewer,
  isMermaidKind,
  KeyComponentsView,
  MermaidDiagram,
  sessionSchematicsQuery,
  TimingDiagram,
  VisualKindIcon,
  type Schematic,
} from '@/entities/schematic';
import { viewerQuery } from '@/entities/viewer';
import { VisualPicker, VisualSuggestions } from '@/features/schematic-request';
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
          <VisualCard key={s.id} visual={s} />
        ))}
      </div>
    </section>
  );
}

function VisualCard({ visual: s }: { visual: Schematic }) {
  const t = useTranslations('diagrams');
  const [expanded, setExpanded] = useState(false);
  const title = s.title ?? t(`kind.${s.kind}`);
  const zoomable = s.status === 'READY' && !!s.mermaid && isMermaidKind(s.kind);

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
      {s.status === 'FAILED' && s.statusReason && <p className="text-xs text-danger">{s.statusReason}</p>}
      {s.status === 'READY' && <VisualBody visual={s} title={title} onExpand={() => setExpanded(true)} />}
      {zoomable && <DiagramViewer open={expanded} onClose={() => setExpanded(false)} source={s.mermaid!} title={title} />}
    </Card>
  );
}

function VisualBody({ visual: s, title, onExpand }: { visual: Schematic; title: string; onExpand: () => void }) {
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
