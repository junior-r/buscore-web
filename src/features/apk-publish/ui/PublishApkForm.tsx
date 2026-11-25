'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { apkReleaseKeys } from '@/entities/apk-release';
import { Button, Field, Notice, ProgressBar, Select } from '@/shared/ui';
import { publishApk, publishErrorMessage } from '../model/publish-apk';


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
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-xl border border-dashed border-line-strong bg-surface p-5">
      <h3 className="font-semibold">Publicar nueva versión</h3>
      <p className="text-xs text-muted">El servidor verifica la firma, el paquete y que el versionCode sea mayor antes de publicar.</p>
      <Field label="APK firmado (release)">
        <input
          type="file"
          accept=".apk,application/vnd.android.package-archive"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="text-sm text-muted file:mr-3 file:h-9 file:cursor-pointer file:rounded-md file:border-0 file:bg-accent-soft file:px-3 file:text-sm file:font-medium file:text-accent-strong"
        />
      </Field>
      <Field label="Canal">
        <Select value={channel} onChange={(e) => setChannel(e.target.value as 'STABLE' | 'BETA')}>
          <option value="STABLE">Estable</option>
          <option value="BETA">Beta</option>
        </Select>
      </Field>
      {progress !== null && <ProgressBar value={progress} label="Progreso de la subida" />}
      {message && (
        <Notice tone={message.ok ? 'success' : 'danger'}>{message.text}</Notice>
      )}
      <Button type="submit" disabled={!file} loading={progress !== null} className="self-start">
        {progress !== null ? `Subiendo ${Math.round(progress * 100)}%…` : 'Subir y publicar'}
      </Button>
    </form>
  );
}
