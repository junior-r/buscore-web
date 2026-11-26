'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { sessionKeys } from '@/entities/session';
import { useDescribeError } from '@/shared/i18n';
import { Button, notify } from '@/shared/ui';
import { uploadFile } from '../model/upload-file';

/** Adds one or more files to an existing class, at the end and in the order picked. */
export function AddAudioButton({ sessionId }: { sessionId: string }) {
  const t = useTranslations('sessionAudio');
  const describe = useDescribeError();
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const upload = async (files: File[]) => {
    let added = 0;
    for (const [i, file] of files.entries()) {
      try {
        setProgress(0);
        await uploadFile(file, { sessionId, title: file.name.replace(/\.[^.]+$/, '') }, (sent, total) => setProgress(total ? (i + sent / total) / files.length : 0));
        await queryClient.invalidateQueries({ queryKey: sessionKeys.detail(sessionId) });
        added += 1;
      } catch (error) {
        notify('error', describe(error, 'upload'));
        break;
      }
    }
    setProgress(null);
    if (added) notify('success', t('added', { count: added }));
  };

  return (
    <>
      <Button variant="soft" size="sm" loading={progress !== null} icon={<Plus className="size-4" aria-hidden />} onClick={() => input.current?.click()}>
        {progress === null ? t('add') : t('uploading', { pct: Math.round(progress * 100) })}
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        accept="audio/*,video/*,.opus,.m4a"
        className="sr-only"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) void upload(files);
        }}
      />
    </>
  );
}
