'use client';

import { useMutation } from '@tanstack/react-query';
import { Eye, PlayCircle } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { RATINGS, type RatingValue, type StudyCard } from '@/entities/study-card';
import { api, toApiError } from '@/shared/api';
import { formatClock, uuidv7 } from '@/shared/lib';
import { Badge, Button, Kbd } from '@/shared/ui';

const RATING_STYLE: Record<RatingValue, string> = {
  1: 'border-danger/30 bg-danger-soft text-danger hover:bg-danger hover:text-white',
  2: 'border-warn/30 bg-warn-soft text-warn hover:bg-warn hover:text-white',
  3: 'border-accent/30 bg-accent-soft text-accent-strong hover:bg-accent hover:text-accent-ink',
  4: 'border-info/30 bg-info-soft text-info hover:bg-info hover:text-white',
};

/**
 * One flashcard: recall first, then reveal and grade (keys 1–4, space to reveal). The review is
 * sent with a client UUIDv7, so a retried request is never counted twice.
 */
export function ReviewCard({ card, onRated }: { card: StudyCard; onRated: (rating: RatingValue) => void }) {
  const t = useTranslations('study');
  const [revealed, setRevealed] = useState(false);
  const shownAt = useRef(0);
  const review = useMutation({
    meta: { errorContext: 'study' },
    mutationFn: async (rating: RatingValue) => {
      const { error, response } = await api.POST('/api/v1/study/reviews', {
        body: { device: 'web', reviews: [{ id: uuidv7(), cardId: card.id, rating, reviewedAt: new Date().toISOString(), durationMs: Date.now() - shownAt.current }] },
      });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSuccess: (_, rating) => onRated(rating),
  });

  // The parent remounts this component per card (key), so state starts fresh for each one.
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && !review.isPending) {
        const r = RATINGS.find((x) => x.key === e.key);
        if (r) review.mutate(r.value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, review]);

  return (
    <article className="flex animate-enter flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
      <header className="flex items-center justify-between gap-2 border-b border-line bg-surface-2 px-5 py-3 text-xs">
        <span className="flex min-w-0 items-center gap-2">
          <Badge tone="accent">{t(`cardType.${card.type}`)}</Badge>
          <span className="truncate font-medium text-muted">{card.conceptName}</span>
        </span>
        <span className="shrink-0 text-muted">{card.state ? t('repetition', { n: card.state.reps + 1 }) : t('newCard')}</span>
      </header>
      <div className="flex min-h-48 flex-col justify-center gap-5 px-5 py-8 sm:px-8">
        <p className="text-xl font-medium leading-relaxed sm:text-2xl">{card.front}</p>
        {revealed && (
          <div className="flex animate-enter flex-col gap-4 border-t border-dashed border-line-strong pt-5">
            <p className="text-lg leading-relaxed">{card.back}</p>
            {card.source.quote && (
              <Link
                href={`/sessions/${card.source.sessionId}${card.source.startMs !== null ? `?t=${Math.floor(card.source.startMs / 1000)}` : ''}`}
                className="group flex items-start gap-2 rounded-lg bg-surface-2 p-3 text-sm text-muted transition-colors hover:bg-accent-soft"
              >
                <PlayCircle className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                <span>
                  «{card.source.quote}» — <span className="font-medium text-ink">{card.source.sessionTitle}</span>
                  {card.source.startMs !== null && <span className="font-mono text-accent"> {formatClock(card.source.startMs)}</span>}
                </span>
              </Link>
            )}
          </div>
        )}
      </div>
      <footer className="border-t border-line p-4 sm:p-5">
        {revealed ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {RATINGS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  disabled={review.isPending}
                  onClick={() => review.mutate(r.value)}
                  title={t(`rating.${r.value}.hint`)}
                  className={`step flex h-14 flex-col items-center justify-center gap-0.5 rounded-lg border text-sm font-semibold disabled:opacity-50 ${RATING_STYLE[r.value]}`}
                >
                  {t(`rating.${r.value}.label`)}
                  <span className="hidden text-[11px] font-normal opacity-80 sm:block">
                    {t(`rating.${r.value}.hint`)} · {r.key}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <Button size="lg" onClick={() => setRevealed(true)} icon={<Eye className="size-5" aria-hidden />} className="w-full">
            {t('reveal')}
            <span className="hidden sm:inline">
              <Kbd>{t('revealKey')}</Kbd>
            </span>
          </Button>
        )}
      </footer>
    </article>
  );
}
