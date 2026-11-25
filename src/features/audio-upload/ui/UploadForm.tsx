'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { categoriesQuery, categoryOptions, topicsQuery } from '@/entities/category';
import { FileAudio, Pause, Play, RotateCcw, UploadCloud } from 'lucide-react';
import { Button, Field, Input, Notice, ProgressBar, Select } from '@/shared/ui';
import { AudioUploader } from '../model/audio-uploader';

type Status = 'idle' | 'uploading' | 'paused' | 'done' | 'error';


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
  const [dragging, setDragging] = useState(false);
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
    <form onSubmit={start} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Categoría">
          <Select
            required
            disabled={busy}
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setTopicId('');
            }}
          >
            <option value="">{categories.isPending ? 'Cargando…' : 'Elige una categoría'}</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {`${'\u00a0\u00a0'.repeat(o.depth)}${o.label}`}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tema">
          <Select required disabled={busy || !categoryId} value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            <option value="">{!categoryId ? 'Primero elige una categoría' : topics.data?.length === 0 ? 'Esta categoría no tiene temas' : 'Elige un tema'}</option>
            {topics.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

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
            <span className="text-xs text-muted">{(file.size / 1024 ** 2).toFixed(1)} MB · toca para cambiarlo</span>
          </span>
        ) : (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">Arrastra el audio o video aquí</span>
            <span className="text-xs text-muted">o toca para elegirlo · mp3, m4a, opus, wav, mp4…</span>
          </span>
        )}
        <input type="file" required={!file} disabled={busy} accept="audio/*,video/*,.opus,.m4a" onChange={(e) => pickFile(e.target.files?.[0] ?? null)} className="sr-only" />
      </label>

      <Field label="Título" hint="Se toma del nombre del archivo; puedes cambiarlo.">
        <Input type="text" maxLength={200} disabled={busy} value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>

      {busy && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <ProgressBar value={pct / 100} label="Progreso de la subida" />
          <p className="flex justify-between font-mono text-xs tabular-nums text-muted">
            <span>
              {pct}% {status === 'paused' ? '· en pausa' : ''}
            </span>
            <span>
              {(progress.sent / 1024 ** 2).toFixed(1)} / {(progress.total / 1024 ** 2).toFixed(1)} MB
            </span>
          </p>
        </div>
      )}
      {error && <Notice tone="danger">{error}</Notice>}

      <div className="flex flex-wrap gap-2">
        {!busy && (
          <Button type="submit" size="lg" disabled={!file || !topicId} icon={status === 'error' ? <RotateCcw className="size-4" aria-hidden /> : <UploadCloud className="size-4" aria-hidden />}>
            {status === 'error' ? 'Reintentar' : 'Subir clase'}
          </Button>
        )}
        {status === 'uploading' && (
          <Button variant="secondary" size="lg" icon={<Pause className="size-4" aria-hidden />} onClick={() => { uploader.current?.pause(); setStatus('paused'); }}>
            Pausar
          </Button>
        )}
        {status === 'paused' && (
          <Button size="lg" icon={<Play className="size-4" aria-hidden />} onClick={() => { uploader.current?.resume(); setStatus('uploading'); }}>
            Continuar
          </Button>
        )}
      </div>
      <p className="text-xs text-muted">Si se corta la conexión, vuelve a elegir el mismo archivo: la subida continúa donde quedó.</p>
    </form>
  );
}
