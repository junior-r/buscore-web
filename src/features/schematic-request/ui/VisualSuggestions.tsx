'use client';

import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { isGenerating, visualSuggestionsQuery, VisualKindIcon, type Schematic } from '@/entities/schematic';
import { Button, Notice, Skeleton } from '@/shared/ui';
import { useRequestVisual, useSuggestVisuals } from '../model/use-request-visual';

/**
 * AI suggestions of which visuals fit this class, each with its reason; one tap generates it with
 * the suggested focus. Kinds that already exist are marked instead of offered again.
 */
export function VisualSuggestions({ sessionId, existing }: { sessionId: string; existing: readonly Schematic[] }) {
  const t = useTranslations('diagrams');
  const run = useQuery(visualSuggestionsQuery(sessionId));
  const suggest = useSuggestVisuals(sessionId);
  const request = useRequestVisual(sessionId);
  const data = run.data;
  const busy = suggest.isPending || (data ? isGenerating(data) : false);

  if (!data && !busy)
    return (
      <Button variant="ghost" icon={<Wand2 className="size-4" aria-hidden />} loading={suggest.isPending} onClick={() => suggest.mutate()}>
        {t('suggest')}
      </Button>
    );

  return (
    <section aria-labelledby="suggestions-title" className="flex flex-col gap-2 rounded-xl border border-accent/30 bg-accent-soft/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 id="suggestions-title" className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4 text-accent" aria-hidden /> {t('suggestionsTitle')}
        </h3>
        {data && !busy && (
          <Button size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" aria-hidden />} onClick={() => suggest.mutate()}>
            {t('suggestAgain')}
          </Button>
        )}
      </div>
      {busy && (
        <div role="status" className="flex flex-col gap-2">
          <p className="text-sm text-muted">{data?.status === 'WAITING_QUOTA' ? t('suggestionsWaiting') : t('suggestionsPending')}</p>
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      )}
      {data?.status === 'FAILED' && <Notice tone="danger">{data.statusCode ? t(`statusCode.${data.statusCode}`) : (data.statusReason ?? t('suggestionsFailed'))}</Notice>}
      {data?.status === 'READY' && (
        <ul className="flex flex-col gap-2">
          {(data.items ?? []).map((s) => {
            const done = existing.some((e) => e.kind === s.kind && e.status !== 'FAILED');
            return (
              <li key={s.kind} className="flex items-start gap-3 rounded-lg bg-surface p-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-accent-strong">
                  <VisualKindIcon kind={s.kind} className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium leading-snug">{s.title}</span>
                  <span className="text-xs text-muted">
                    {t(`kind.${s.kind}`)} · {s.reason}
                  </span>
                </span>
                <Button size="sm" variant={done ? 'ghost' : 'soft'} disabled={done} loading={request.isPending && request.variables?.kind === s.kind} onClick={() => request.mutate({ kind: s.kind, focus: s.focus })}>
                  {t('useSuggestion')}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
