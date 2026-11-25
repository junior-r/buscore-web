'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { UploadForm } from '@/features/audio-upload';
import { audioJobQuery, hasTranscript, JobStateBadge, pollInterval } from '@/entities/audio-job';
import { useSseConnected } from '@/shared/lib';

/** Live status of one upload: SSE invalidates it; polling only while SSE is down. */
function UploadedJob({ id, title }: { id: string; title: string }) {
  const live = useSseConnected();
  const job = useQuery({ ...audioJobQuery(id), refetchInterval: (q) => pollInterval(q.state.data?.state ?? 'UPLOADED', live) });
  const state = job.data?.state ?? 'UPLOADED';
  const ready = hasTranscript(state) && job.data?.sessionId;
  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="min-w-0">
        <p className="truncate font-medium">{title}</p>
        {job.data?.stateReason && <p className="text-xs text-zinc-500">{job.data.stateReason}</p>}
        {ready && (
          <Link href={`/sessions/${job.data!.sessionId}`} className="text-sm text-amber-700 hover:underline dark:text-amber-400">
            Ver transcripción
          </Link>
        )}
      </div>
      <JobStateBadge state={state} errorCode={job.data?.lastErrorCode} />
    </li>
  );
}

export function UploadPanel() {
  const [uploads, setUploads] = useState<{ id: string; title: string }[]>([]);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <UploadForm onUploaded={(id, title) => setUploads((list) => [{ id, title }, ...list])} />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Subidas de esta sesión</h2>
        {uploads.length === 0 ? (
          <p className="text-sm text-zinc-500">Cuando subas una clase verás aquí cómo avanza, en vivo.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {uploads.map((u) => (
              <UploadedJob key={u.id} {...u} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
