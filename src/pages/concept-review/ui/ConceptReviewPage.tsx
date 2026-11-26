'use client';

import { useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ConceptChip, conceptReviewQuery } from '@/entities/concept';
import { ConceptReviewActions } from '@/features/concept-review';
import { Card, EmptyState, Notice, PageHeader, SkeletonList } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** Owner review queue: concepts whose quotes did not match the transcript, and possible duplicates. */
export function ConceptReviewPage() {
  const t = useTranslations('review');
  const queue = useQuery(conceptReviewQuery());
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
        {queue.isPending ? (
          <SkeletonList rows={4} className="h-32" />
        ) : queue.isError ? (
          <Notice tone="danger">{t('forbidden')}</Notice>
        ) : queue.data.length === 0 ? (
          <EmptyState icon={<ShieldCheck />} title={t('emptyTitle')}>
            {t('emptyBody')}
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {queue.data.map((c) => (
              <Card as="li" key={c.id} className="flex animate-enter flex-col gap-3 p-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <ConceptChip concept={c} />
                  {c.suggestedMerge && <span className="text-xs text-muted">{t('duplicateOf', { name: c.suggestedMerge.canonicalName })}</span>}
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
