'use client';

import { useMutation } from '@tanstack/react-query';
import { api, toApiError, type ApiError } from '@/shared/api';

/**
 * Asks for a short-lived signed link, then lets the browser download it (the link works without
 * the session cookie, so it can also be opened on the phone).
 */
export function DownloadApkButton({ releaseId, label = 'Descargar APK' }: { releaseId: string; label?: string }) {
  const link = useMutation<string, ApiError>({
    mutationFn: async () => {
      const { data, error, response } = await api.POST('/api/v1/apk/releases/{id}/download-link', { params: { path: { id: releaseId } } });
      if (!data) throw toApiError(response.status, error);
      return data.url;
    },
    onSuccess: (url) => window.location.assign(url),
  });
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => link.mutate()}
        disabled={link.isPending}
        className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {link.isPending ? 'Preparando…' : label}
      </button>
      {link.error && <p className="text-xs text-red-600">No se pudo preparar la descarga.</p>}
    </div>
  );
}
