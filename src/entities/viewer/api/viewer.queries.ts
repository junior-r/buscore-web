import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type Viewer = components['schemas']['CurrentUser_Output'];

export const viewerKeys = {
  all: ['viewer'] as const,
  me: () => [...viewerKeys.all, 'me'] as const,
};

/** The signed-in user, or null when there is no session (the shell then goes to /sign-in). */
export const viewerQuery = () =>
  queryOptions({
    queryKey: viewerKeys.me(),
    queryFn: async ({ signal }): Promise<Viewer | null> => {
      const { data, error, response } = await api.GET('/api/v1/me', { signal });
      if (response.status === 401) return null;
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
