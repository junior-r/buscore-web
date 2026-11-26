'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apkReleaseKeys, type AdminApkRelease } from '@/entities/apk-release';
import { api, toApiError } from '@/shared/api';
import { Button, controlClass, notify } from '@/shared/ui';
import { useLocale, useTranslations } from 'next-intl';
import { useDescribeError } from '@/shared/i18n';

const STATUS_KEY = { PUBLISHED: 'statusPublished', REJECTED: 'statusRejected', WITHDRAWN: 'statusWithdrawn', ARCHIVED: 'statusArchived' } as const satisfies Record<AdminApkRelease['status'], string>;

/** One upload in the admin list: status/reason, downloads, notes + minimum version, withdraw. */
export function ReleaseAdminRow({ release }: { release: AdminApkRelease }) {
  const queryClient = useQueryClient();
  const t = useTranslations('downloads');
  const locale = useLocale();
  const describe = useDescribeError();
  const tc = useTranslations('common');
  const [notes, setNotes] = useState(release.releaseNotes);
  const [minSupported, setMinSupported] = useState(String(release.minSupportedVersionCode));
  const save = useMutation({
    meta: { errorContext: 'apk' },
    mutationFn: async (body: { releaseNotes?: string; minSupportedVersionCode?: number; withdraw?: true }) => {
      const { error, response } = await api.PATCH('/api/v1/admin/apk-releases/{id}', { params: { path: { id: release.id } }, body });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSuccess: () => notify('success', t('saved')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: apkReleaseKeys.all }),
  });
  const editable = release.status === 'PUBLISHED';

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">
          {release.versionName ?? '—'} ({release.versionCode ?? '—'}) · {release.channel}
        </span>
        <span className="text-xs text-muted">
          {t(STATUS_KEY[release.status])} · {t('downloadsCount', { count: release.downloads })} · {new Date(release.createdAt).toLocaleString(locale)}
        </span>
      </div>
      {release.rejectionReason && (
        <p className="text-xs text-danger">
          {describe({ code: release.rejectionReason }, 'apk')} <span className="text-muted">({release.rejectionDetail})</span>
        </p>
      )}
      {editable && (
        <>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder={t('notesPlaceholder')} className={`${controlClass} py-2`} />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs">
              {t('minSupported')}
              <input type="number" min={0} value={minSupported} onChange={(e) => setMinSupported(e.target.value)} className={`${controlClass} h-9 w-24`} />
            </label>
            <Button size="sm" variant="secondary" loading={save.isPending} onClick={() => save.mutate({ releaseNotes: notes, minSupportedVersionCode: Number(minSupported) })}>
              {tc('save')}
            </Button>
            <Button size="sm" variant="danger" disabled={save.isPending} onClick={() => save.mutate({ withdraw: true })}>
              {t('withdraw')}
            </Button>
          </div>
        </>
      )}
    </li>
  );
}
