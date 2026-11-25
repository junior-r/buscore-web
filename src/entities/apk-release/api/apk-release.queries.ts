import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type ApkRelease = components['schemas']['ApkRelease_Output'];
export type AdminApkRelease = components['schemas']['AdminApkRelease_Output'];

export const apkReleaseKeys = {
  all: ['apk-release'] as const,
  published: () => [...apkReleaseKeys.all, 'published'] as const,
  admin: () => [...apkReleaseKeys.all, 'admin'] as const,
};

/** Published releases, newest first (needs `apk:download`). */
export const apkReleasesQuery = () =>
  queryOptions({
    queryKey: apkReleaseKeys.published(),
    queryFn: async ({ signal }): Promise<ApkRelease[]> => {
      const { data, error, response } = await api.GET('/api/v1/apk/releases', { signal });
      if (!data) throw toApiError(response.status, error);
      return data.items;
    },
  });

/** Every upload incl. rejected/withdrawn (needs `apk:publish`). */
export const adminApkReleasesQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: apkReleaseKeys.admin(),
    enabled,
    queryFn: async ({ signal }): Promise<AdminApkRelease[]> => {
      const { data, error, response } = await api.GET('/api/v1/admin/apk-releases', { signal });
      if (!data) throw toApiError(response.status, error);
      return data.items;
    },
  });
