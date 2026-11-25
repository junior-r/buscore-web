'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { isSettled, JobStateBadge, pollInterval } from '@/entities/audio-job';
import { SessionCard, sessionsInfiniteQuery } from '@/entities/session';
import { useSseConnected } from '@/shared/lib';

/** Latest sessions you can read; polls only while some job is active and SSE is down. */
export function RecentSessions() {
  const live = useSseConnected();
  const sessions = useInfiniteQuery({
    ...sessionsInfiniteQuery(),
    refetchInterval: (q) => {
      const active = q.state.data?.pages.flatMap((p) => p.items).find((s) => !isSettled(s.latestJob?.state));
      return active ? pollInterval(active.latestJob?.state, live) : false;
    },
  });

  if (sessions.isPending) return <p className="text-sm text-zinc-500">Cargando clases…</p>;
  if (sessions.isError) return <p className="text-sm text-red-600">No se pudieron cargar las clases.</p>;
  const items = sessions.data.pages.flatMap((p) => p.items);
  if (items.length === 0) return <p className="text-sm text-zinc-500">Todavía no hay clases que puedas ver.</p>;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Clases recientes</h2>
      <ul className="flex flex-col gap-2">
        {items.map((s) => (
          <SessionCard key={s.id} session={s} status={s.latestJob ? <JobStateBadge state={s.latestJob.state} /> : null} />
        ))}
      </ul>
      {sessions.hasNextPage && (
        <button type="button" onClick={() => void sessions.fetchNextPage()} className="self-start text-sm text-zinc-500 hover:underline">
          {sessions.isFetchingNextPage ? 'Cargando…' : 'Ver más'}
        </button>
      )}
    </section>
  );
}
