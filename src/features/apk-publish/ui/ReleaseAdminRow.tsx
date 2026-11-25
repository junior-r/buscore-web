'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apkReleaseKeys, type AdminApkRelease } from '@/entities/apk-release';
import { api, toApiError } from '@/shared/api';
import { publishErrorMessage } from '../model/publish-apk';

const STATUS: Record<AdminApkRelease['status'], string> = { PUBLISHED: 'Publicada', REJECTED: 'Rechazada', WITHDRAWN: 'Retirada' };

/** One upload in the admin list: status/reason, downloads, notes + minimum version, withdraw. */
export function ReleaseAdminRow({ release }: { release: AdminApkRelease }) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(release.releaseNotes);
  const [minSupported, setMinSupported] = useState(String(release.minSupportedVersionCode));
  const save = useMutation({
    mutationFn: async (body: { releaseNotes?: string; minSupportedVersionCode?: number; withdraw?: true }) => {
      const { error, response } = await api.PATCH('/api/v1/admin/apk-releases/{id}', { params: { path: { id: release.id } }, body });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: apkReleaseKeys.all }),
  });
  const editable = release.status === 'PUBLISHED';

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">
          {release.versionName ?? '—'} ({release.versionCode ?? '—'}) · {release.channel}
        </span>
        <span className="text-xs text-zinc-500">
          {STATUS[release.status]} · {release.downloads} descargas · {new Date(release.createdAt).toLocaleString('es')}
        </span>
      </div>
      {release.rejectionReason && (
        <p className="text-xs text-red-600">
          {publishErrorMessage(release.rejectionReason)} <span className="text-zinc-500">({release.rejectionDetail})</span>
        </p>
      )}
      {editable && (
        <>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Notas de versión (texto plano)" className="rounded-md border border-zinc-300 bg-transparent p-2 dark:border-zinc-700" />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs">
              Versión mínima soportada
              <input type="number" min={0} value={minSupported} onChange={(e) => setMinSupported(e.target.value)} className="w-24 rounded-md border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
            </label>
            <button type="button" onClick={() => save.mutate({ releaseNotes: notes, minSupportedVersionCode: Number(minSupported) })} className="rounded-md border px-2 py-1 text-xs">
              Guardar
            </button>
            <button type="button" onClick={() => save.mutate({ withdraw: true })} className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700">
              Retirar
            </button>
            {save.error && <span className="text-xs text-red-600">{publishErrorMessage((save.error as { code?: string }).code)}</span>}
          </div>
        </>
      )}
    </li>
  );
}
