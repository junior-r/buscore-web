'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CARD_TYPE_LABELS, RATINGS, type RatingValue, type StudyCard } from '@/entities/study-card';
import { api, toApiError } from '@/shared/api';
import { formatClock, uuidv7 } from '@/shared/lib';

/**
 * One flashcard: recall first, then reveal and grade (keys 1–4, space to reveal). The review is
 * sent with a client UUIDv7, so a retried request is never counted twice.
 */
export function ReviewCard({ card, onRated }: { card: StudyCard; onRated: (rating: RatingValue) => void }) {
  const [revealed, setRevealed] = useState(false);
  const shownAt = useRef(0);
  const review = useMutation({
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
    <article className="flex flex-col gap-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
      <header className="flex justify-between text-xs text-zinc-500">
        <span>
          {CARD_TYPE_LABELS[card.type]} · {card.conceptName}
        </span>
        <span>{card.state ? `Repaso ${card.state.reps + 1}` : 'Nueva'}</span>
      </header>
      <p className="text-lg font-medium">{card.front}</p>
      {revealed ? (
        <>
          <p className="border-t border-zinc-200 pt-4 dark:border-zinc-800">{card.back}</p>
          {card.source.quote && (
            <Link href={`/sessions/${card.source.sessionId}${card.source.startMs !== null ? `?t=${Math.floor(card.source.startMs / 1000)}` : ''}`} className="text-sm text-zinc-500 hover:underline">
              «{card.source.quote}» — {card.source.sessionTitle}
              {card.source.startMs !== null && ` · ${formatClock(card.source.startMs)}`}
            </Link>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {RATINGS.map((r) => (
              <button key={r.value} type="button" disabled={review.isPending} onClick={() => review.mutate(r.value)} title={`${r.hint} (tecla ${r.key})`} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">
                {r.label}
              </button>
            ))}
          </div>
          {review.error && <p className="text-xs text-red-600">No se pudo guardar el repaso; inténtalo otra vez.</p>}
        </>
      ) : (
        <button type="button" onClick={() => setRevealed(true)} className="self-start rounded-md border px-3 py-2 text-sm">
          Mostrar respuesta (espacio)
        </button>
      )}
    </article>
  );
}
