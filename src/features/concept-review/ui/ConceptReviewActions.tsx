'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { conceptKeys, type ConceptSummary } from '@/entities/concept';
import { api, toApiError } from '@/shared/api';

type Action = { action: 'APPROVE' | 'REJECT' } | { action: 'MERGE'; intoId: string };

/** Owner decision on one concept: approve (visible to students), reject, or merge into the suggestion. */
export function ConceptReviewActions({ concept }: { concept: ConceptSummary }) {
  const queryClient = useQueryClient();
  const review = useMutation({
    mutationFn: async (body: Action) => {
      const { error, response } = await api.POST('/api/v1/admin/concepts/{id}/review', { params: { path: { id: concept.id } }, body });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: conceptKeys.all }),
  });
  const button = 'rounded-md border px-2.5 py-1 text-xs disabled:opacity-50';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={review.isPending} onClick={() => review.mutate({ action: 'APPROVE' })} className={`${button} border-emerald-400 text-emerald-800 dark:text-emerald-300`}>
        Aprobar
      </button>
      {concept.suggestedMerge && (
        <button type="button" disabled={review.isPending} onClick={() => review.mutate({ action: 'MERGE', intoId: concept.suggestedMerge!.id })} className={button}>
          Fusionar con «{concept.suggestedMerge.canonicalName}»
        </button>
      )}
      <button type="button" disabled={review.isPending} onClick={() => review.mutate({ action: 'REJECT' })} className={`${button} border-red-300 text-red-700 dark:text-red-400`}>
        Rechazar
      </button>
      {review.error && <span className="text-xs text-red-600">No se pudo guardar la decisión.</span>}
    </div>
  );
}
