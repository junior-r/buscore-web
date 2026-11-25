'use client';

import { useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { ConceptChip, conceptReviewQuery } from '@/entities/concept';
import { ConceptReviewActions } from '@/features/concept-review';
import { Card, EmptyState, Notice, PageHeader, SkeletonList } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** Owner review queue: concepts whose quotes did not match the transcript, and possible duplicates. */
export function ConceptReviewPage() {
  const queue = useQuery(conceptReviewQuery());
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Administración" title="Revisión de conceptos" description="Los estudiantes solo ven conceptos verificados (cita encontrada en la transcripción) o aprobados aquí." />
        {queue.isPending ? (
          <SkeletonList rows={4} className="h-32" />
        ) : queue.isError ? (
          <Notice tone="danger">No tienes acceso a la revisión.</Notice>
        ) : queue.data.length === 0 ? (
          <EmptyState icon={<ShieldCheck />} title="Nada pendiente">
            Todos los conceptos están verificados o revisados.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {queue.data.map((c) => (
              <Card as="li" key={c.id} className="flex animate-enter flex-col gap-3 p-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <ConceptChip concept={c} />
                  {c.suggestedMerge && <span className="text-xs text-muted">posible duplicado de «{c.suggestedMerge.canonicalName}»</span>}
                </div>
                <p className="leading-relaxed text-muted">{c.definition}</p>
                <ConceptReviewActions concept={c} />
              </Card>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
