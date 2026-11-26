'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { apkReleaseKeys } from '@/entities/apk-release';
import { Button, Field, notify, ProgressBar, Select } from '@/shared/ui';
import { useTranslations } from 'next-intl';
import { useDescribeError } from '@/shared/i18n';
import { publishApk } from '../model/publish-apk';


/** Admin: upload a release APK signed with the owner's key; the backend verifies and publishes it. */
export function PublishApkForm() {
  const queryClient = useQueryClient();
  const t = useTranslations('downloads');
  const describe = useDescribeError();
  const [file, setFile] = useState<File | null>(null);
  const [channel, setChannel] = useState<'STABLE' | 'BETA'>('STABLE');
  const [progress, setProgress] = useState<number | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setProgress(0);
    const result = await publishApk(file, channel, setProgress);
    setProgress(null);
    if (result.ok) notify('success', t('published'));
    else notify('error', describe({ code: result.code }, 'apk'));
    await queryClient.invalidateQueries({ queryKey: apkReleaseKeys.all });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-xl border border-dashed border-line-strong bg-surface p-5">
      <h3 className="font-semibold">{t('publishTitle')}</h3>
      <p className="text-xs text-muted">{t('publishHint')}</p>
      <Field label={t('apkFile')}>
        <input
          type="file"
          accept=".apk,application/vnd.android.package-archive"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="text-sm text-muted file:mr-3 file:h-9 file:cursor-pointer file:rounded-md file:border-0 file:bg-accent-soft file:px-3 file:text-sm file:font-medium file:text-accent-strong"
        />
      </Field>
      <Field label={t('channel')}>
        <Select value={channel} onChange={(e) => setChannel(e.target.value as 'STABLE' | 'BETA')}>
          <option value="STABLE">{t('stable')}</option>
          <option value="BETA">{t('beta')}</option>
        </Select>
      </Field>
      {progress !== null && <ProgressBar value={progress} label={t('uploading', { pct: Math.round((progress ?? 0) * 100) })} />}
      <Button type="submit" disabled={!file} loading={progress !== null} className="self-start">
        {progress !== null ? t('uploading', { pct: Math.round(progress * 100) }) : t('publish')}
      </Button>
    </form>
  );
}
