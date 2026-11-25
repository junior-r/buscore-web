'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Inbox } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { UploadForm } from '@/features/audio-upload';
import { audioJobQuery, hasTranscript, JobStateBadge, pollInterval } from '@/entities/audio-job';
import { useSseConnected } from '@/shared/lib';
import { Card, EmptyState, PageHeader } from '@/shared/ui';

/** Live status of one upload: SSE invalidates it; polling only while SSE is down. */
function UploadedJob({ id, title }: { id: string; title: string }) {
  const live = useSseConnected();
  const job = useQuery({ ...audioJobQuery(id), refetchInterval: (q) => pollInterval(q.state.data?.state ?? 'UPLOADED', live) });
  const state = job.data?.state ?? 'UPLOADED';
  const ready = hasTranscript(state) && job.data?.sessionId;
  return (
    <Card as="li" className="flex animate-enter flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 truncate font-medium">{title}</p>
        <JobStateBadge state={state} errorCode={job.data?.lastErrorCode} />
      </div>
      {job.data?.stateReason && <p className="text-xs text-muted">{job.data.stateReason}</p>}
      {ready && (
        <Link href={`/sessions/${job.data!.sessionId}`} className="group inline-flex items-center gap-1 self-start text-sm font-medium text-accent">
          Ver transcripción <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-[3px]" aria-hidden />
        </Link>
      )}
    </Card>
  );
}

export function UploadPanel() {
  const [uploads, setUploads] = useState<{ id: string; title: string }[]>([]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Contenido" title="Subir clase" description="La grabación se transcribe, se indexa y se analiza sola. Puedes cerrar la página: el trabajo sigue en el servidor." />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <UploadForm onUploaded={(id, title) => setUploads((list) => [{ id, title }, ...list])} />
        <section className="flex flex-col gap-3" aria-labelledby="uploads-title">
          <h2 id="uploads-title" className="text-lg font-semibold">
            Subidas de esta sesión
          </h2>
          {uploads.length === 0 ? (
            <EmptyState icon={<Inbox />} title="Nada subido todavía">
              Cuando subas una clase verás aquí cómo avanza, en vivo.
            </EmptyState>
          ) : (
            <ul className="flex flex-col gap-2">
              {uploads.map((u) => (
                <UploadedJob key={u.id} {...u} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
