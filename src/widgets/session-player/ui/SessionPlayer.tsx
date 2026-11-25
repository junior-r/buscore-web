'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { JobStateBadge, pollInterval } from '@/entities/audio-job';
import { findActiveSegment, peaksQuery, sessionAudioUrl, sessionQuery, transcriptQuery } from '@/entities/session';
import { formatClock, useSseConnected } from '@/shared/lib';
import { Waveform } from '@/shared/ui';

/**
 * Session view: audio player + speaker-labelled transcript. Click a segment to play from there;
 * `startSec` (from ?t=) seeks on load. Live job updates come from SSE, with polling as fallback.
 */
export function SessionPlayer({ sessionId, startSec }: { sessionId: string; startSec?: number }) {
  const live = useSseConnected();
  const session = useQuery({
    ...sessionQuery(sessionId),
    refetchInterval: (q) => (q.state.data?.transcriptReady ? false : pollInterval(q.state.data?.latestJob?.state, live)),
  });
  const ready = session.data?.transcriptReady ?? false;
  const transcript = useQuery(transcriptQuery(sessionId, ready));
  const segments = useMemo(() => transcript.data?.segments ?? [], [transcript.data]);
  const peaks = useQuery(peaksQuery(sessionId, session.data?.hasAudio ?? false));

  const audio = useRef<HTMLAudioElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [nowMs, setNowMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [follow, setFollow] = useState(true);
  const active = findActiveSegment(segments, nowMs);

  useEffect(() => {
    if (!follow || active < 0) return;
    list.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [active, follow]);

  const seek = (ms: number) => {
    const el = audio.current;
    if (!el) return;
    el.currentTime = ms / 1000;
    void el.play().catch(() => undefined);
  };

  if (session.isPending) return <p className="text-sm text-zinc-500">Cargando clase…</p>;
  if (session.isError) {
    const missing = (session.error as { code?: string }).code === 'SESSION_NOT_FOUND';
    return <p className="text-sm text-red-600">{missing ? 'Esta clase no existe o no tienes acceso.' : 'No se pudo cargar la clase.'}</p>;
  }
  const s = session.data;

  return (
    <article className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-zinc-500">{s.topic.name}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{s.title}</h1>
          {s.durationSec ? <p className="text-sm text-zinc-500">Duración {formatClock(s.durationSec * 1000)}</p> : null}
        </div>
        {s.latestJob && <JobStateBadge state={s.latestJob.state} />}
      </header>

      {s.hasAudio ? (
        <div className="sticky top-16 z-[5] flex flex-col gap-2 rounded-lg bg-white/95 py-2 dark:bg-zinc-950/95">
        {peaks.data && peaks.data.data.length > 0 && (
          <Waveform
            peaks={peaks.data.data}
            progress={durationMs ? nowMs / durationMs : 0}
            onSeek={(fraction) => durationMs && seek(fraction * durationMs)}
          />
        )}
        <audio
          ref={audio}
          controls
          preload="metadata"
          src={sessionAudioUrl(sessionId)}
          onTimeUpdate={(e) => setNowMs(e.currentTarget.currentTime * 1000)}
          onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDurationMs(e.currentTarget.duration * 1000)}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration)) setDurationMs(e.currentTarget.duration * 1000);
            else if (s.durationSec) setDurationMs(s.durationSec * 1000);
            if (startSec && startSec > 0) e.currentTarget.currentTime = startSec;
          }}
          className="w-full"
        />
        </div>
      ) : (
        <p className="text-sm text-zinc-500">El audio todavía se está procesando.</p>
      )}

      {!ready ? (
        <p className="rounded-md bg-zinc-100 p-4 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
          {s.latestJob?.state === 'WAITING_TRANSCRIPTION_API'
            ? 'Esperando al servicio de transcripción. Se reanudará automáticamente.'
            : 'La transcripción aparecerá aquí cuando esté lista.'}
        </p>
      ) : transcript.isPending ? (
        <p className="text-sm text-zinc-500">Cargando transcripción…</p>
      ) : (
        <>
          <label className="flex items-center gap-2 self-end text-sm text-zinc-500">
            <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> Seguir el audio
          </label>
          <ol ref={list} className="flex flex-col gap-1">
            {segments.map((seg) => (
              <li key={seg.idx} data-idx={seg.idx}>
                <button
                  type="button"
                  onClick={() => seek(seg.startMs)}
                  aria-current={seg.idx === segments[active]?.idx ? 'true' : undefined}
                  className="flex w-full gap-3 rounded-md px-2 py-1.5 text-left hover:bg-zinc-100 aria-[current=true]:bg-amber-100 dark:hover:bg-zinc-900 dark:aria-[current=true]:bg-amber-950"
                >
                  <span className="w-14 shrink-0 pt-0.5 font-mono text-xs text-zinc-500">{formatClock(seg.startMs)}</span>
                  <span>
                    {seg.speaker && <span className="mr-2 text-xs font-medium text-zinc-500">{seg.speaker}</span>}
                    {seg.text}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </article>
  );
}
