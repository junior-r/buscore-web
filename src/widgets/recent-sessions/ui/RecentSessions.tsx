'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { AudioLines } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { isSettled, JobStateBadge, pollInterval } from '@/entities/audio-job';
import { SessionCard, sessionsInfiniteQuery } from '@/entities/session';
import { useSseConnected } from '@/shared/lib';
import { Button, EmptyState, FadeIn, Notice, SectionTitle, SkeletonList } from '@/shared/ui';

/** Latest sessions you can read; polls only while some job is active and SSE is down. */
export function RecentSessions({ emptyAction }: { emptyAction?: ReactNode }) {
  const live = useSseConnected();
  const t = useTranslations('sessions');
  const sessions = useInfiniteQuery({
    ...sessionsInfiniteQuery(),
    refetchInterval: (q) => {
      const active = q.state.data?.pages.flatMap((p) => p.items).find((s) => !isSettled(s.latestJob?.state));
      return active ? pollInterval(active.latestJob?.state, live) : false;
    },
  });

  const items = sessions.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <section className="flex flex-col gap-4" aria-labelledby="recent-title">
      <SectionTitle>
        <span id="recent-title">{t('recent')}</span>
      </SectionTitle>
      {sessions.isPending ? (
        <SkeletonList rows={4} label={t('loading')} />
      ) : sessions.isError ? (
        <Notice tone="danger">{t('loadFailed')}</Notice>
      ) : items.length === 0 ? (
        <EmptyState icon={<AudioLines />} title={t('emptyTitle')} action={emptyAction}>
          {t('emptyBody')}
        </EmptyState>
      ) : (
        <>
          <FadeIn>
            <ul className="grid gap-3 md:grid-cols-2">
              {items.map((s) => (
                <SessionCard key={s.id} session={s} status={s.latestJob && s.latestJob.state !== 'COMPLETED' ? <JobStateBadge state={s.latestJob.state} /> : null} />
              ))}
            </ul>
          </FadeIn>
          {sessions.hasNextPage && (
            <Button variant="secondary" loading={sessions.isFetchingNextPage} onClick={() => void sessions.fetchNextPage()} className="self-center">
              {t('loadMore')}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
