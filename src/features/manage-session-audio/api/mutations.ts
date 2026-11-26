import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionKeys, type SessionDetail } from '@/entities/session';
import { api, toApiError } from '@/shared/api';
import { relayout } from '../model/timeline';

/**
 * New order of the class audio. Optimistic: the list moves at once; a stale version (409
 * TIMELINE_CONFLICT) or any error rolls back, shows the toast and reloads the class.
 */
export function useReorderAssets(sessionId: string) {
  const queryClient = useQueryClient();
  const key = sessionKeys.detail(sessionId);
  return useMutation({
    mutationFn: async ({ assetIds, version }: { assetIds: string[]; version: number }): Promise<SessionDetail> => {
      const { data, error, response } = await api.PUT('/api/v1/sessions/{id}/assets/order', { params: { path: { id: sessionId } }, body: { assetIds, version } });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    onMutate: async ({ assetIds }) => {
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      const previous = queryClient.getQueryData<SessionDetail>(key);
      if (previous) {
        const byId = new Map(previous.assets.map((a) => [a.id, a]));
        queryClient.setQueryData<SessionDetail>(key, { ...previous, assets: relayout(assetIds.map((id) => byId.get(id)!).filter(Boolean)) });
      }
      return { previous };
    },
    onError: (_e, _v, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (detail) => queryClient.setQueryData(key, detail),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: sessionKeys.transcript(sessionId) });
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

/** Removes one audio from the class (409 ASSET_BUSY while it is still processing). */
export function useRemoveAsset(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (assetId: string) => {
      const { error, response } = await api.DELETE('/api/v1/sessions/{id}/assets/{assetId}', { params: { path: { id: sessionId, assetId } } });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: sessionKeys.detail(sessionId) });
      void queryClient.invalidateQueries({ queryKey: sessionKeys.transcript(sessionId) });
      void queryClient.invalidateQueries({ queryKey: sessionKeys.lists() });
    },
  });
}
