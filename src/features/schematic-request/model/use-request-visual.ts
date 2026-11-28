'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { schematicKeys, type VisualKind } from '@/entities/schematic';
import { api, toApiError } from '@/shared/api';

/** POST a visual request (idempotent per kind while one is pending); refreshes the session's list. */
export function useRequestVisual(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { errorContext: 'schematic' },
    mutationFn: async ({ kind, focus }: { kind: VisualKind; focus?: string | null }) => {
      const { data, error, response } = await api.POST('/api/v1/sessions/{id}/schematics', { params: { path: { id: sessionId } }, body: { kind, focus: focus?.trim() || null } });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: schematicKeys.bySession(sessionId) }),
  });
}

/** Ask the AI which visuals fit the class (background run; the query polls it). */
export function useSuggestVisuals(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { errorContext: 'schematic' },
    mutationFn: async () => {
      const { data, error, response } = await api.POST('/api/v1/sessions/{id}/visual-suggestions', { params: { path: { id: sessionId } } });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    onSuccess: (run) => queryClient.setQueryData(schematicKeys.suggestions(sessionId), run),
  });
}
