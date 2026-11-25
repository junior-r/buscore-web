'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { categoriesQuery, categoryOptions, topicsQuery } from '@/entities/category';
import { AudioUploader } from '../model/audio-uploader';

type Status = 'idle' | 'uploading' | 'paused' | 'done' | 'error';

const field = 'rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700';

/**
 * Pick category → topic → file and upload it with tus (pause/resume, survives reloads when the
 * same file is chosen again). Calls `onUploaded` with the AudioJob id when the last byte lands.
 */
export function UploadForm({ onUploaded }: { onUploaded: (audioJobId: string, title: string) => void }) {
  const categories = useQuery(categoriesQuery());
  const options = useMemo(() => categoryOptions(categories.data ?? []), [categories.data]);
  const [categoryId, setCategoryId] = useState('');
  const topics = useQuery(topicsQuery(categoryId || undefined));
  const [topicId, setTopicId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState({ sent: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const uploader = useRef<AudioUploader | null>(null);

  useEffect(() => () => uploader.current?.pause(), []);

  const pickFile = (f: File | null) => {
    setFile(f);
    if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, ''));
  };

  const start = (e: FormEvent) => {
    e.preventDefault();
    if (!file || !topicId) return;
    setError(null);
    setStatus('uploading');
    const finalTitle = title.trim() || file.name;
    uploader.current = new AudioUploader(file, { topicId, title: finalTitle }, {
      onProgress: (sent, total) => setProgress({ sent, total }),
      onSuccess: (id) => {
        setStatus('done');
        onUploaded(id, finalTitle);
        setFile(null);
        setTitle('');
      },
      onError: (message) => {
        setStatus('error');
        setError(message);
      },
    });
    void uploader.current.start();
  };

  const pct = progress.total ? Math.floor((progress.sent / progress.total) * 100) : 0;
  const busy = status === 'uploading' || status === 'paused';

  return (
    <form onSubmit={start} className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="text-lg font-semibold">Subir clase</h2>
      <label className="flex flex-col gap-1 text-sm">
        Categoría
        <select
          required
          disabled={busy}
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setTopicId('');
          }}
          className={field}
        >
          <option value="">{categories.isPending ? 'Cargando…' : 'Elige una categoría'}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {`${'  '.repeat(o.depth)}${o.label}`}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Tema
        <select required disabled={busy || !categoryId} value={topicId} onChange={(e) => setTopicId(e.target.value)} className={field}>
          <option value="">{!categoryId ? 'Primero elige una categoría' : topics.data?.length === 0 ? 'Esta categoría no tiene temas' : 'Elige un tema'}</option>
          {topics.data?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Archivo de audio o video
        <input type="file" required disabled={busy} accept="audio/*,video/*,.opus,.m4a" onChange={(e) => pickFile(e.target.files?.[0] ?? null)} className="text-sm" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Título
        <input type="text" maxLength={200} disabled={busy} value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
      </label>

      {busy && (
        <div className="flex flex-col gap-1" aria-live="polite">
          <progress max={100} value={pct} className="w-full" />
          <p className="text-xs text-zinc-500">
            {pct}% · {(progress.sent / 1024 ** 2).toFixed(1)} / {(progress.total / 1024 ** 2).toFixed(1)} MB {status === 'paused' ? '· en pausa' : ''}
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        {!busy && (
          <button type="submit" disabled={!file || !topicId} className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900">
            {status === 'error' ? 'Reintentar' : 'Subir'}
          </button>
        )}
        {status === 'uploading' && (
          <button type="button" onClick={() => { uploader.current?.pause(); setStatus('paused'); }} className="rounded-md border px-3 py-2 text-sm">
            Pausar
          </button>
        )}
        {status === 'paused' && (
          <button type="button" onClick={() => { uploader.current?.resume(); setStatus('uploading'); }} className="rounded-md border px-3 py-2 text-sm">
            Continuar
          </button>
        )}
      </div>
      <p className="text-xs text-zinc-500">Si se corta la conexión, vuelve a elegir el mismo archivo: la subida continúa donde quedó.</p>
    </form>
  );
}
