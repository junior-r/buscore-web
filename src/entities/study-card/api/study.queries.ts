import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type StudyQueue = components['schemas']['StudyQueue_Output'];
export type StudyCard = StudyQueue['items'][number];

export const studyKeys = {
  all: ['study'] as const,
  queue: () => [...studyKeys.all, 'queue'] as const,
};

/** Cards due now (FSRS) plus a few new ones, from lectures the viewer may study. */
export const studyQueueQuery = () =>
  queryOptions({
    queryKey: studyKeys.queue(),
    staleTime: 30_000,
    queryFn: async ({ signal }): Promise<StudyQueue> => {
      const { data, error, response } = await api.GET('/api/v1/study/queue', { params: { query: { limit: 50 } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });
