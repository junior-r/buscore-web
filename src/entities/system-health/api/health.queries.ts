import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type Health = components['schemas']['Health_Output'];

/** Query keys are owned by the entity. */
export const healthKeys = {
  all: ['system-health'] as const,
  liveness: () => [...healthKeys.all, 'liveness'] as const,
};

export const healthQuery = () =>
  queryOptions({
    queryKey: healthKeys.liveness(),
    queryFn: async ({ signal }): Promise<Health> => {
      const { data, error, response } = await api.GET('/api/health', { signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    refetchInterval: 60_000,
  });
