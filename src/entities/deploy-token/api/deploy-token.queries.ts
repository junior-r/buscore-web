import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type DeployToken = components['schemas']['DeployToken_Output'];
export type CreatedDeployToken = components['schemas']['CreatedDeployToken_Output'];

export const deployTokenKeys = { all: ['deploy-token'] as const };

/** CI machine credentials (owner only). Never includes the secret itself. */
export const deployTokensQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: deployTokenKeys.all,
    enabled,
    queryFn: async ({ signal }): Promise<DeployToken[]> => {
      const { data, error, response } = await api.GET('/api/v1/admin/deploy-tokens', { signal });
      if (!data) throw toApiError(response.status, error);
      return data.items;
    },
  });
