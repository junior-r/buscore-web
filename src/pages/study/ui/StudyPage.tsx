'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PartyPopper, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { nextQueue, studyKeys, studyQueueQuery, type StudyCard } from '@/entities/study-card';
import { ReviewCard } from '@/features/review-card';
import { Button, EmptyState, Notice, PageHeader, ProgressBar, Skeleton } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

function Stat({ value, label, tone }: { value: number; label: string; tone: string }) {
  return (
    <span className="flex flex-col items-center rounded-lg bg-surface-2 px-3 py-2">
      <span className={`text-lg font-semibold tabular-nums ${tone}`}>{value}</span>
      <span className="text-[11px] text-muted">{label}</span>
    </span>
  );
}

/** Review deck: due cards first (FSRS), then new ones; "Otra vez" repeats at the end. */
export function StudyPage() {
  const queryClient = useQueryClient();
  const queue = useQuery(studyQueueQuery());
  const [session, setSession] = useState<StudyCard[] | null>(null);
  const [done, setDone] = useState(0);

  // The session starts as the server queue; ratings then reorder/shrink it locally.
  const cards = session ?? queue.data?.items ?? [];
  const current = cards[0];
  const total = done + cards.length;
  return (
    <AppShell>
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <PageHeader
          eyebrow="Repaso espaciado"
          title="Repasar"
          actions={
            queue.data && (
              <div className="flex gap-2">
                <Stat value={queue.data.dueCount} label="pendientes" tone="text-warn" />
                <Stat value={queue.data.newCount} label="nuevas" tone="text-info" />
                <Stat value={queue.data.reviewedToday + done} label="hoy" tone="text-success" />
              </div>
            )
          }
        />
        {queue.isPending ? (
          <Skeleton className="h-80 w-full rounded-2xl" />
        ) : queue.isError ? (
          <Notice tone="danger">No se pudo cargar el repaso.</Notice>
        ) : current ? (
          <>
            <div className="flex items-center gap-3">
              <ProgressBar value={total ? done / total : 0} label="Progreso de la sesión" />
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                {done}/{total}
              </span>
            </div>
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
          <EmptyState
            icon={<PartyPopper />}
            title={done > 0 ? `¡Listo! Repasaste ${done} tarjeta${done === 1 ? '' : 's'}` : 'Nada que repasar ahora'}
            action={
              <Button
                variant="secondary"
                icon={<RefreshCw className="size-4" aria-hidden />}
                onClick={() => {
                  setSession(null);
                  void queryClient.invalidateQueries({ queryKey: studyKeys.all });
                }}
              >
                Buscar más tarjetas
              </Button>
            }
          >
            Las tarjetas aparecen cuando una clase termina de analizarse y vuelven justo antes de que las olvides.
          </EmptyState>
        )}
      </div>
    </AppShell>
  );
}
