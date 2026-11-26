'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { conceptKeys, type ConceptSummary } from '@/entities/concept';
import { Check, Merge, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { api, toApiError } from '@/shared/api';
import { Button, notify } from '@/shared/ui';

type Action = { action: 'APPROVE' | 'REJECT' } | { action: 'MERGE'; intoId: string };

/** Owner decision on one concept: approve (visible to students), reject, or merge into the suggestion. */
export function ConceptReviewActions({ concept }: { concept: ConceptSummary }) {
  const queryClient = useQueryClient();
  const t = useTranslations('review');
  const review = useMutation({
    meta: { errorContext: 'review' },
    mutationFn: async (body: Action) => {
      const { error, response } = await api.POST('/api/v1/admin/concepts/{id}/review', { params: { path: { id: concept.id } }, body });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSuccess: (_, body) => notify('success', t(body.action === 'APPROVE' ? 'approved' : body.action === 'MERGE' ? 'merged' : 'rejected')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: conceptKeys.all }),
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="soft" disabled={review.isPending} icon={<Check className="size-4" aria-hidden />} onClick={() => review.mutate({ action: 'APPROVE' })}>
        {t('approve')}
      </Button>
      {concept.suggestedMerge && (
        <Button size="sm" variant="secondary" disabled={review.isPending} icon={<Merge className="size-4" aria-hidden />} onClick={() => review.mutate({ action: 'MERGE', intoId: concept.suggestedMerge!.id })}>
          {t('mergeInto', { name: concept.suggestedMerge.canonicalName })}
        </Button>
      )}
      <Button size="sm" variant="danger" disabled={review.isPending} icon={<X className="size-4" aria-hidden />} onClick={() => review.mutate({ action: 'REJECT' })}>
        {t('reject')}
      </Button>
    </div>
  );
}
