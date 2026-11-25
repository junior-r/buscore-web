'use client';

import { useQuery } from '@tanstack/react-query';
import { Network } from 'lucide-react';
import { MermaidDiagram, SCHEMATIC_KIND_LABELS, sessionSchematicsQuery, TimingDiagram } from '@/entities/schematic';
import { viewerQuery } from '@/entities/viewer';
import { RequestSchematic } from '@/features/schematic-request';
import { Badge, Card, EmptyState } from '@/shared/ui';

const STATUS = { PENDING: 'Generando…', WAITING_QUOTA: 'Esperando cuota de IA', FAILED: 'No se pudo generar', READY: '' } as const;
const STATUS_TONE = { PENDING: 'info', WAITING_QUOTA: 'warn', FAILED: 'danger', READY: 'success' } as const;

/** Diagrams of a session: power trees, sequences, topologies (rendered from the stored BSG). */
export function SessionDiagrams({ sessionId }: { sessionId: string }) {
  const viewer = useQuery(viewerQuery());
  const schematics = useQuery(sessionSchematicsQuery(sessionId));
  const canRequest = viewer.data?.permissions.includes('system:read') ?? false;
  const items = schematics.data ?? [];
  if (!canRequest && items.length === 0) return null;

  return (
    <section className="mt-10 flex flex-col gap-4" aria-labelledby="diagrams-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="diagrams-title" className="text-lg font-semibold">
          Diagramas
        </h2>
        {canRequest && <RequestSchematic sessionId={sessionId} />}
      </div>
      {items.length === 0 && (
        <EmptyState icon={<Network />} title="Sin diagramas todavía">
          Genera un árbol de alimentación, una secuencia de encendido o una topología a partir de esta clase.
        </EmptyState>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {items.map((s) => (
          <Card as="article" key={s.id} className="flex flex-col gap-3 p-4">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{s.title ?? SCHEMATIC_KIND_LABELS[s.kind]}</span>
              <Badge tone={s.status === 'READY' ? 'neutral' : STATUS_TONE[s.status]} dot={s.status !== 'READY'} pulse={s.status === 'PENDING' || s.status === 'WAITING_QUOTA'}>
                {s.status === 'READY' ? SCHEMATIC_KIND_LABELS[s.kind] : STATUS[s.status]}
              </Badge>
            </header>
            {s.status === 'FAILED' && s.statusReason && <p className="text-xs text-danger">{s.statusReason}</p>}
            {s.status === 'READY' && s.mermaid && <MermaidDiagram source={s.mermaid} title={s.title ?? 'Diagrama'} />}
            {s.status === 'READY' && s.wavedrom && <TimingDiagram wavedrom={s.wavedrom} />}
          </Card>
        ))}
      </div>
    </section>
  );
}
