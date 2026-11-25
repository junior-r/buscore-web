'use client';

import { useQuery } from '@tanstack/react-query';
import { MermaidDiagram, SCHEMATIC_KIND_LABELS, sessionSchematicsQuery, TimingDiagram } from '@/entities/schematic';
import { viewerQuery } from '@/entities/viewer';
import { RequestSchematic } from '@/features/schematic-request';

const STATUS = { PENDING: 'Generando…', WAITING_QUOTA: 'Esperando cuota de IA (se reanuda sola)', FAILED: 'No se pudo generar', READY: '' } as const;

/** Diagrams of a session: power trees, sequences, topologies (rendered from the stored BSG). */
export function SessionDiagrams({ sessionId }: { sessionId: string }) {
  const viewer = useQuery(viewerQuery());
  const schematics = useQuery(sessionSchematicsQuery(sessionId));
  const canRequest = viewer.data?.permissions.includes('system:read') ?? false;
  const items = schematics.data ?? [];
  if (!canRequest && items.length === 0) return null;

  return (
    <section className="mt-8 flex flex-col gap-4" aria-label="Diagramas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Diagramas</h2>
        {canRequest && <RequestSchematic sessionId={sessionId} />}
      </div>
      {items.length === 0 && <p className="text-sm text-zinc-500">Todavía no hay diagramas de esta clase.</p>}
      {items.map((s) => (
        <article key={s.id} className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
          <header className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">{s.title ?? SCHEMATIC_KIND_LABELS[s.kind]}</span>
            <span className="text-xs text-zinc-500">
              {SCHEMATIC_KIND_LABELS[s.kind]}
              {s.status !== 'READY' && ` · ${STATUS[s.status]}`}
            </span>
          </header>
          {s.status === 'FAILED' && s.statusReason && <p className="text-xs text-red-600">{s.statusReason}</p>}
          {s.status === 'READY' && s.mermaid && <MermaidDiagram source={s.mermaid} title={s.title ?? 'Diagrama'} />}
          {s.status === 'READY' && s.wavedrom && <TimingDiagram wavedrom={s.wavedrom} />}
        </article>
      ))}
    </section>
  );
}
