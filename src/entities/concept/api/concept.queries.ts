import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type ConceptSummary = components['schemas']['ConceptList_Output']['items'][number];
export type ConceptDetail = components['schemas']['ConceptDetail_Output'];
export type ConceptKind = ConceptSummary['kind'];

export const conceptKeys = {
  all: ['concept'] as const,
  list: (q: string, kind: string) => [...conceptKeys.all, 'list', q, kind] as const,
  detail: (id: string) => [...conceptKeys.all, 'detail', id] as const,
  review: () => [...conceptKeys.all, 'review'] as const,
};

/** Concepts mentioned in lectures the viewer may read (students: grounded/approved only). */
export const conceptListQuery = (q: string, kind?: ConceptKind) =>
  queryOptions({
    queryKey: conceptKeys.list(q, kind ?? ''),
    staleTime: 60_000,
    queryFn: async ({ signal }): Promise<ConceptSummary[]> => {
      const { data, error, response } = await api.GET('/api/v1/concepts', { params: { query: { q: q || undefined, kind, limit: 100 } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data.items;
    },
  });

export const conceptQuery = (id: string) =>
  queryOptions({
    queryKey: conceptKeys.detail(id),
    queryFn: async ({ signal }): Promise<ConceptDetail> => {
      const { data, error, response } = await api.GET('/api/v1/concepts/{id}', { params: { path: { id } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });

/** Owner review queue: ungrounded concepts and possible duplicates. */
export const conceptReviewQuery = () =>
  queryOptions({
    queryKey: conceptKeys.review(),
    queryFn: async ({ signal }): Promise<ConceptSummary[]> => {
      const { data, error, response } = await api.GET('/api/v1/admin/concepts/review', { params: { query: { limit: 100 } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data.items;
    },
  });
