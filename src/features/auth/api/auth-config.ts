import { queryOptions } from '@tanstack/react-query';
import { api, toApiError } from '@/shared/api';

/** Public auth settings: the Turnstile site key (null = no CAPTCHA, e.g. local development). */
export const authConfigQuery = () =>
  queryOptions({
    queryKey: ['auth', 'config'] as const,
    staleTime: 10 * 60_000,
    queryFn: async ({ signal }) => {
      const { data, error, response } = await api.GET('/api/v1/auth/config', { signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });
