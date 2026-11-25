import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type SearchResult = components['schemas']['SearchResult_Output'];
export type SearchHit = SearchResult['hits'][number];

export const searchKeys = {
  all: ['search'] as const,
  query: (q: string) => [...searchKeys.all, q] as const,
};

export const searchQuery = (q: string) =>
  queryOptions({
    queryKey: searchKeys.query(q),
    enabled: q.trim().length >= 2,
    staleTime: 60_000,
    queryFn: async ({ signal }): Promise<SearchResult> => {
      const { data, error, response } = await api.GET('/api/v1/search', { params: { query: { q, limit: 30 } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });
