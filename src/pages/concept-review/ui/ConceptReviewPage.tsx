'use client';

import { useQuery } from '@tanstack/react-query';
import { ConceptChip, conceptReviewQuery } from '@/entities/concept';
import { ConceptReviewActions } from '@/features/concept-review';
import { AppShell } from '@/widgets/app-shell';

/** Owner review queue: concepts whose quotes did not match the transcript, and possible duplicates. */
export function ConceptReviewPage() {
  const queue = useQuery(conceptReviewQuery());
  return (
    <AppShell>
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-lg font-semibold">Revisión de conceptos</h1>
          <p className="text-sm text-zinc-500">Los estudiantes solo ven conceptos verificados (cita encontrada en la transcripción) o aprobados aquí.</p>
        </div>
        {queue.isPending ? (
          <p className="text-sm text-zinc-500">Cargando…</p>
        ) : queue.isError ? (
          <p className="text-sm text-red-600">No tienes acceso a la revisión.</p>
        ) : queue.data.length === 0 ? (
          <p className="text-sm text-zinc-500">Nada pendiente.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {queue.data.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                <div className="flex flex-wrap items-center gap-2">
                  <ConceptChip concept={c} />
                  {c.suggestedMerge && <span className="text-xs text-zinc-500">posible duplicado de «{c.suggestedMerge.canonicalName}»</span>}
                </div>
                <p className="text-zinc-600 dark:text-zinc-300">{c.definition}</p>
                <ConceptReviewActions concept={c} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
