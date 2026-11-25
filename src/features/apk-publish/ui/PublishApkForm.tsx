'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { apkReleaseKeys } from '@/entities/apk-release';
import { publishApk, publishErrorMessage } from '../model/publish-apk';

const field = 'rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700';

/** Admin: upload a release APK signed with the owner's key; the backend verifies and publishes it. */
export function PublishApkForm() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [channel, setChannel] = useState<'STABLE' | 'BETA'>('STABLE');
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setMessage(null);
    setProgress(0);
    const result = await publishApk(file, channel, setProgress);
    setProgress(null);
    setMessage(result.ok ? { ok: true, text: 'Versión verificada y publicada.' } : { ok: false, text: publishErrorMessage(result.code) });
    await queryClient.invalidateQueries({ queryKey: apkReleaseKeys.all });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
      <h3 className="font-semibold">Publicar nueva versión</h3>
      <p className="text-xs text-zinc-500">El servidor verifica la firma, el paquete y que el versionCode sea mayor antes de publicar.</p>
      <label className="flex flex-col gap-1 text-sm">
        APK firmado (release)
        <input type="file" accept=".apk,application/vnd.android.package-archive" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Canal
        <select value={channel} onChange={(e) => setChannel(e.target.value as 'STABLE' | 'BETA')} className={field}>
          <option value="STABLE">Estable</option>
          <option value="BETA">Beta</option>
        </select>
      </label>
      {progress !== null && <progress max={1} value={progress} className="w-full" />}
      {message && (
        <p role={message.ok ? 'status' : 'alert'} className={`text-sm ${message.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
          {message.text}
        </p>
      )}
      <button type="submit" disabled={!file || progress !== null} className="self-start rounded-md border px-3 py-2 text-sm disabled:opacity-50">
        {progress !== null ? `Subiendo ${Math.round(progress * 100)}%…` : 'Subir y publicar'}
      </button>
    </form>
  );
}
