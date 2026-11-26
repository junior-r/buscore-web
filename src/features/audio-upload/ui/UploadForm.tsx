'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { categoriesQuery, categoryOptions, topicsQuery } from '@/entities/category';
import { ArrowDown, ArrowUp, FileAudio, Pause, Play, RotateCcw, UploadCloud, X } from 'lucide-react';
import { uuidv7 } from '@/shared/lib';
import { createSession } from '../api/create-session';
import { uploadFile } from '../model/upload-file';
import { useTranslations } from 'next-intl';
import { useDescribeError } from '@/shared/i18n';
import { Button, Field, Input, m, notify, ProgressBar, Select } from '@/shared/ui';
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
  // One file = one class; several = one class with these parts, in this order.
  const [files, setFiles] = useState<File[]>([]);
  const file = files[0] ?? null;
  const [classKey, setClassKey] = useState(uuidv7);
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

  const pickFiles = (picked: File[]) => {
    setFiles(picked);
    if (picked[0] && !title) setTitle(picked[0].name.replace(/\.[^.]+$/, ''));
  };

  const moveFile = (from: number, to: number) => setFiles((list) => moveItemLocal(list, from, to));

  /** Several files: create the class, then upload each part in order (sequential, resumable). */
  const startMany = async (finalTitle: string) => {
    const total = files.reduce((n, f) => n + f.size, 0);
    let before = 0;
    try {
      const sessionId = await createSession({ topicId: chosenTopicId, title: finalTitle }, classKey);
      let lastJob = '';
      for (const part of files) {
        lastJob = await uploadFile(part, { sessionId, title: part.name.replace(/\.[^.]+$/, '') }, (sent) => setProgress({ sent: before + sent, total }), (u) => {
          uploader.current = u;
        });
        before += part.size;
      }
      setStatus('done');
      onUploaded(lastJob, finalTitle);
      notify('success', t('multiUploaded', { title: finalTitle, count: files.length }));
      setFiles([]);
      setTitle('');
      setClassKey(uuidv7());
    } catch (error) {
      setStatus('error');
      notify('error', describe(error, 'upload'));
    }
  };

  const start = (e: FormEvent) => {
    e.preventDefault();
    if (!file || !chosenTopicId) return;
    setStatus('uploading');
    const finalTitle = title.trim() || file.name;
    if (files.length > 1) return void startMany(finalTitle);
    uploader.current = new AudioUploader(file, { topicId: chosenTopicId, title: finalTitle }, {
      onProgress: (sent, total) => setProgress({ sent, total }),
      onSuccess: (id) => {
        setStatus('done');
        onUploaded(id, finalTitle);
        notify('success', t('uploaded', { title: finalTitle }));
        setFiles([]);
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
          if (!busy) pickFiles([...(e.dataTransfer.files ?? [])]);
        }}
        className={`group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 ${
          dragging ? 'border-accent bg-accent-soft' : file ? 'border-accent/50 bg-accent-soft/50' : 'border-line-strong hover:border-accent hover:bg-surface-2'
        } ${busy ? 'pointer-events-none opacity-70' : ''}`}
      >
        <span className={`flex size-12 items-center justify-center rounded-full transition-transform duration-200 group-hover:-translate-y-0.5 ${file ? 'bg-accent text-accent-ink' : 'bg-accent-soft text-accent-strong'}`}>
          {file ? <FileAudio className="size-6" aria-hidden /> : <UploadCloud className="size-6" aria-hidden />}
        </span>
        {files.length === 1 && file ? (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">{file.name}</span>
            <span className="text-xs text-muted">{t('changeFile', { size: (file.size / 1024 ** 2).toFixed(1) })}</span>
          </span>
        ) : files.length > 1 ? (
          <span className="text-sm font-medium">{t('files', { count: files.length })}</span>
        ) : (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">{t('dropTitle')}</span>
            <span className="text-xs text-muted">{t('dropHint')}</span>
            <span className="text-xs text-muted">{t('dropHintMulti')}</span>
          </span>
        )}
        <input
          type="file"
          multiple
          required={!file}
          disabled={busy}
          accept="audio/*,video/*,.opus,.m4a"
          onChange={(e) => pickFiles([...(e.target.files ?? [])])}
          className="sr-only"
        />
      </label>

      {files.length > 1 && (
        <ol className="flex flex-col gap-1.5">
          {files.map((f, i) => (
            <m.li layout key={`${f.name}-${f.size}-${f.lastModified}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 py-1 pl-3 pr-1 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-xs font-semibold text-accent-strong">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="shrink-0 font-mono text-xs text-muted">{(f.size / 1024 ** 2).toFixed(1)} MB</span>
              {!busy && (
                <>
                  <Button variant="ghost" size="sm" disabled={i === 0} aria-label={t('moveUp')} icon={<ArrowUp className="size-4" aria-hidden />} onClick={() => moveFile(i, i - 1)} />
                  <Button variant="ghost" size="sm" disabled={i === files.length - 1} aria-label={t('moveDown')} icon={<ArrowDown className="size-4" aria-hidden />} onClick={() => moveFile(i, i + 1)} />
                  <Button variant="ghost" size="sm" aria-label={t('removeFile')} icon={<X className="size-4" aria-hidden />} onClick={() => setFiles((list) => list.filter((_, j) => j !== i))} />
                </>
              )}
            </m.li>
          ))}
        </ol>
      )}

      <Field label={files.length > 1 ? t('classTitle') : t('fileTitle')} hint={t('fileTitleHint')}>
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

function moveItemLocal<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}
