import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type Category = components['schemas']['Category_Output'];
export type Topic = components['schemas']['Topic_Output'];

export const categoryKeys = {
  all: ['category'] as const,
  tree: () => [...categoryKeys.all, 'tree'] as const,
  topics: (categoryId: string) => [...categoryKeys.all, 'topics', categoryId] as const,
};

/** Categories you may read (flat, ordered by depth). */
export const categoriesQuery = () =>
  queryOptions({
    queryKey: categoryKeys.tree(),
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }): Promise<Category[]> => {
      const { data, error, response } = await api.GET('/api/v1/categories', { signal });
      if (!data) throw toApiError(response.status, error);
      return data.items;
    },
  });

export const topicsQuery = (categoryId: string | undefined) =>
  queryOptions({
    queryKey: categoryKeys.topics(categoryId ?? ''),
    enabled: Boolean(categoryId),
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }): Promise<Topic[]> => {
      const { data, error, response } = await api.GET('/api/v1/categories/{id}/topics', { params: { path: { id: categoryId! } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data.items;
    },
  });
