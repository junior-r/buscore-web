'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { nextQueue, studyKeys, studyQueueQuery, type StudyCard } from '@/entities/study-card';
import { ReviewCard } from '@/features/review-card';
import { AppShell } from '@/widgets/app-shell';

/** Review deck: due cards first (FSRS), then new ones; "Otra vez" repeats at the end. */
export function StudyPage() {
  const queryClient = useQueryClient();
  const queue = useQuery(studyQueueQuery());
  const [session, setSession] = useState<StudyCard[] | null>(null);
  const [done, setDone] = useState(0);

  // The session starts as the server queue; ratings then reorder/shrink it locally.
  const cards = session ?? queue.data?.items ?? [];
  const current = cards[0];
  return (
    <AppShell>
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div className="flex items-baseline justify-between">
          <h1 className="text-lg font-semibold">Repasar</h1>
          {queue.data && (
            <span className="text-sm text-zinc-500">
              {queue.data.dueCount} pendientes · {queue.data.newCount} nuevas · {queue.data.reviewedToday + done} hoy
            </span>
          )}
        </div>
        {queue.isPending ? (
          <p className="text-sm text-zinc-500">Cargando…</p>
        ) : queue.isError ? (
          <p className="text-sm text-red-600">No se pudo cargar el repaso.</p>
        ) : current ? (
          <>
            <p className="text-xs text-zinc-500">Quedan {cards.length} en esta sesión</p>
            <ReviewCard
              key={`${current.id}-${done}`}
              card={current}
              onRated={(rating) => {
                setDone((n) => n + 1);
                setSession(nextQueue(cards, current, rating));
              }}
            />
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-zinc-500">No hay tarjetas para repasar ahora. Las tarjetas aparecen cuando una clase termina de analizarse.</p>
            <button
              type="button"
              onClick={() => {
                setSession(null);
                void queryClient.invalidateQueries({ queryKey: studyKeys.all });
              }}
              className="self-start rounded-md border px-3 py-1.5 text-sm"
            >
              Buscar más
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
