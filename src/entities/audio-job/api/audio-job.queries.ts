import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type AudioJobDetail = components['schemas']['AudioJobDetail_Output'];

export const audioJobKeys = {
  all: ['audio-job'] as const,
  detail: (id: string) => [...audioJobKeys.all, 'detail', id] as const,
};

/** Job status + timeline. Callers add `refetchInterval` from `pollInterval` (SSE fallback). */
export const audioJobQuery = (id: string) =>
  queryOptions({
    queryKey: audioJobKeys.detail(id),
    queryFn: async ({ signal }): Promise<AudioJobDetail> => {
      const { data, error, response } = await api.GET('/api/v1/audio-jobs/{id}', { params: { path: { id } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });
