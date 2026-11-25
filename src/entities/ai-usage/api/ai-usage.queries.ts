import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type AiUsage = components['schemas']['AiUsage_Output'];

export const aiUsageQuery = () =>
  queryOptions({
    queryKey: ['ai-usage'] as const,
    refetchInterval: 30_000,
    queryFn: async ({ signal }): Promise<AiUsage> => {
      const { data, error, response } = await api.GET('/api/v1/admin/ai/usage', { params: { query: { days: 14 } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });
