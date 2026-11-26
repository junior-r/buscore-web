'use client';

import { useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { api, toApiError, type ApiError } from '@/shared/api';
import { Button } from '@/shared/ui';

/**
 * Asks for a short-lived signed link, then lets the browser download it (the link works without
 * the session cookie, so it can also be opened on the phone).
 */
export function DownloadApkButton({ releaseId, label }: { releaseId: string; label?: string }) {
  const t = useTranslations('downloads');
  const link = useMutation<string, ApiError>({
    meta: { errorContext: 'download' },
    mutationFn: async () => {
      const { data, error, response } = await api.POST('/api/v1/apk/releases/{id}/download-link', { params: { path: { id: releaseId } } });
      if (!data) throw toApiError(response.status, error);
      return data.url;
    },
    onSuccess: (url) => window.location.assign(url),
  });
  return (
    <div className="flex flex-col gap-1">
      <Button size="lg" onClick={() => link.mutate()} loading={link.isPending} icon={<Download className="size-5" aria-hidden />}>
        {link.isPending ? t('preparing') : (label ?? t('download'))}
      </Button>
    </div>
  );
}
