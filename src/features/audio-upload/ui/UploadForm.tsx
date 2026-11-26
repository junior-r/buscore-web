'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { categoriesQuery, categoryOptions, topicsQuery } from '@/entities/category';
import { FileAudio, Pause, Play, RotateCcw, UploadCloud } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useDescribeError } from '@/shared/i18n';
import { Button, Field, Input, notify, ProgressBar, Select } from '@/shared/ui';
import { AudioUploader } from '../model/audio-uploader';

type Status = 'idle' | 'uploading' | 'paused' | 'done' | 'error';


/**
 * Pick category → topic → file and upload it with tus (pause/resume, survives reloads when the
 * same file is chosen again). Calls `onUploaded` with the AudioJob id when the last byte lands.
 */
/** Slots the widget fills with catalog actions (features may not import each other). */
export interface UploadCatalogSlots {
  /** Button next to the category select; `select` picks the category it created. */
  readonly categoryAction?: (select: (categoryId: string) => void) => ReactNode;
  readonly topicAction?: (categoryId: string, select: (topicId: string) => void) => ReactNode;
  /** Shown instead of the selects when there is no category yet. */
  readonly noCategories?: (select: (categoryId: string) => void) => ReactNode;
}

export function UploadForm({ onUploaded, slots = {} }: { onUploaded: (audioJobId: string, title: string) => void; slots?: UploadCatalogSlots }) {
  const t = useTranslations('upload');
  const tc = useTranslations('common');
  const describe = useDescribeError();
  const categories = useQuery(categoriesQuery());
  const options = useMemo(() => categoryOptions(categories.data ?? []), [categories.data]);
  const [categoryId, setCategoryId] = useState('');
  const topics = useQuery(topicsQuery(categoryId || undefined));
  const [topicId, setTopicId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState({ sent: 0, total: 0 });
  const [dragging, setDragging] = useState(false);
  const uploader = useRef<AudioUploader | null>(null);

  useEffect(() => () => uploader.current?.pause(), []);

  // A category with a single topic (e.g. one just created) needs no second click.
  const onlyTopic = topics.data?.length === 1 ? topics.data[0]!.id : '';
  const chosenTopicId = topicId || onlyTopic;

  const selectCategory = (id: string) => {
    setCategoryId(id);
    setTopicId('');
  };

  const pickFile = (f: File | null) => {
    setFile(f);
    if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, ''));
  };

  const start = (e: FormEvent) => {
    e.preventDefault();
    if (!file || !chosenTopicId) return;
    setStatus('uploading');
    const finalTitle = title.trim() || file.name;
    uploader.current = new AudioUploader(file, { topicId: chosenTopicId, title: finalTitle }, {
      onProgress: (sent, total) => setProgress({ sent, total }),
      onSuccess: (id) => {
        setStatus('done');
        onUploaded(id, finalTitle);
        notify('success', t('uploaded', { title: finalTitle }));
        setFile(null);
        setTitle('');
      },
      onError: (code) => {
        setStatus('error');
        notify('error', describe(code ?? null, 'upload'));
      },
    });
    void uploader.current.start();
  };

  const pct = progress.total ? Math.floor((progress.sent / progress.total) * 100) : 0;
  const busy = status === 'uploading' || status === 'paused';

  return (
    <form onSubmit={start} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
      {categories.data?.length === 0 && slots.noCategories ? (
        slots.noCategories(selectCategory)
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Field label={t('category')}>
                <Select required disabled={busy} value={categoryId} onChange={(e) => selectCategory(e.target.value)}>
                  <option value="">{categories.isPending ? '…' : t('chooseCategory')}</option>
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {`${'\u00a0\u00a0'.repeat(o.depth)}${o.label}`}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {!busy && slots.categoryAction?.(selectCategory)}
          </div>
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Field label={t('topic')}>
                <Select required disabled={busy || !categoryId} value={chosenTopicId} onChange={(e) => setTopicId(e.target.value)}>
                  <option value="">{!categoryId ? t('chooseCategoryFirst') : topics.data?.length === 0 ? t('noTopics') : t('chooseTopic')}</option>
                  {topics.data?.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {!busy && categoryId && slots.topicAction?.(categoryId, setTopicId)}
          </div>
        </div>
      )}

      <label
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!busy) pickFile(e.dataTransfer.files?.[0] ?? null);
        }}
        className={`group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 ${
          dragging ? 'border-accent bg-accent-soft' : file ? 'border-accent/50 bg-accent-soft/50' : 'border-line-strong hover:border-accent hover:bg-surface-2'
        } ${busy ? 'pointer-events-none opacity-70' : ''}`}
      >
        <span className={`flex size-12 items-center justify-center rounded-full transition-transform duration-200 group-hover:-translate-y-0.5 ${file ? 'bg-accent text-accent-ink' : 'bg-accent-soft text-accent-strong'}`}>
          {file ? <FileAudio className="size-6" aria-hidden /> : <UploadCloud className="size-6" aria-hidden />}
        </span>
        {file ? (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">{file.name}</span>
            <span className="text-xs text-muted">{t('changeFile', { size: (file.size / 1024 ** 2).toFixed(1) })}</span>
          </span>
        ) : (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">{t('dropTitle')}</span>
            <span className="text-xs text-muted">{t('dropHint')}</span>
          </span>
        )}
        <input type="file" required={!file} disabled={busy} accept="audio/*,video/*,.opus,.m4a" onChange={(e) => pickFile(e.target.files?.[0] ?? null)} className="sr-only" />
      </label>

      <Field label={t('fileTitle')} hint={t('fileTitleHint')}>
        <Input type="text" maxLength={200} disabled={busy} value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>

      {busy && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <ProgressBar value={pct / 100} label={t('progress')} />
          <p className="flex justify-between font-mono text-xs tabular-nums text-muted">
            <span>
              {pct}% {status === 'paused' ? t('paused') : ''}
            </span>
            <span>
              {(progress.sent / 1024 ** 2).toFixed(1)} / {(progress.total / 1024 ** 2).toFixed(1)} MB
            </span>
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {!busy && (
          <Button type="submit" size="lg" disabled={!file || !chosenTopicId} icon={status === 'error' ? <RotateCcw className="size-4" aria-hidden /> : <UploadCloud className="size-4" aria-hidden />}>
            {status === 'error' ? tc('retry') : t('submit')}
          </Button>
        )}
        {status === 'uploading' && (
          <Button variant="secondary" size="lg" icon={<Pause className="size-4" aria-hidden />} onClick={() => { uploader.current?.pause(); setStatus('paused'); }}>
            {t('pause')}
          </Button>
        )}
        {status === 'paused' && (
          <Button size="lg" icon={<Play className="size-4" aria-hidden />} onClick={() => { uploader.current?.resume(); setStatus('uploading'); }}>
            {t('resume')}
          </Button>
        )}
      </div>
      <p className="text-xs text-muted">{t('resumeHint')}</p>
    </form>
  );
}
