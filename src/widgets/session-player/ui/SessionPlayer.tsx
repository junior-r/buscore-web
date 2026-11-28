'use client';

import { useQuery } from '@tanstack/react-query';
import { Clock, Hourglass, LocateFixed, Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AddAudioButton } from '@/features/audio-upload';
import { SessionAudioList } from '@/features/manage-session-audio';
import { JobProgress, pollInterval } from '@/entities/audio-job';
import { canWriteIn, viewerQuery } from '@/entities/viewer';
import { findActiveSegment, peaksQuery, sessionAudioUrl, sessionQuery, transcriptQuery } from '@/entities/session';
import { useDescribeError } from '@/shared/i18n';
import { formatClock, publishPlaybackTime, useSeekRequests, useSseConnected } from '@/shared/lib';
import { Card, Notice, Skeleton, SkeletonList, Waveform } from '@/shared/ui';

const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 0.75] as const;

function IconButton({ label, onClick, children, big }: { label: string; onClick: () => void; children: ReactNode; big?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`step flex shrink-0 items-center justify-center rounded-full ${
        big ? 'size-14 bg-accent text-accent-ink shadow-lift hover:bg-accent-strong' : 'size-11 text-muted hover:bg-surface-2 hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Session view: audio player + speaker-labelled transcript. Click a segment to play from there;
 * `startSec` (from ?t=) seeks on load. Live job updates come from SSE, with polling as fallback.
 */
export function SessionPlayer({
  sessionId,
  startSec,
  aside,
  tabBar,
  showTranscript = true,
}: {
  sessionId: string;
  startSec?: number;
  /** Desktop: right column next to the player and transcript (sticky). Phones: shown when the transcript is not. */
  aside?: ReactNode;
  /** Phones only: tabs between the player and the content. */
  tabBar?: ReactNode;
  /** Phones: whether the transcript tab is the active one (desktop always shows it). */
  showTranscript?: boolean;
}) {
  const live = useSseConnected();
  const viewer = useQuery(viewerQuery());
  const t = useTranslations('session');
  const describe = useDescribeError();
  const session = useQuery({
    ...sessionQuery(sessionId),
    refetchInterval: (q) => (q.state.data?.transcriptReady ? false : pollInterval(q.state.data?.latestJob?.state, live)),
  });
  const ready = session.data?.transcriptReady ?? false;
  const transcript = useQuery(transcriptQuery(sessionId, ready));
  const segments = useMemo(() => transcript.data?.segments ?? [], [transcript.data]);
  const peaks = useQuery(peaksQuery(sessionId, session.data?.hasAudio ?? false, session.data?.mediaVersion ?? 0));

  const audio = useRef<HTMLAudioElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [nowMs, setNowMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [follow, setFollow] = useState(true);
  const active = findActiveSegment(segments, nowMs);

  useEffect(() => {
    if (!follow || active < 0 || !playing) return;
    list.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [active, follow, playing]);

  const seek = (ms: number) => {
    const el = audio.current;
    if (!el) return;
    el.currentTime = Math.max(0, ms / 1000);
    void el.play().catch(() => undefined);
  };
  // Visuals elsewhere on the page (timeline, component cards, concept map) jump here.
  useSeekRequests(seek);
  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => undefined);
    else el.pause();
  };
  const skip = (deltaSec: number) => {
    const el = audio.current;
    if (el) el.currentTime = Math.min(el.duration || Infinity, Math.max(0, el.currentTime + deltaSec));
  };
  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!;
    setSpeed(next);
    if (audio.current) audio.current.playbackRate = next;
  };

  // "k" plays/pauses, "j"/"l" skip 10 s (video-player habits), unless typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.metaKey || e.ctrlKey) return;
      if (e.key === 'k') toggle();
      else if (e.key === 'j') skip(-10);
      else if (e.key === 'l') skip(10);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (session.isPending)
    return (
      <div className="flex flex-col gap-4" role="status">
        <span className="sr-only">{t('loading')}</span>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    );
  if (session.isError) {
    const missing = (session.error as { code?: string }).code === 'SESSION_NOT_FOUND';
    return <Notice tone="danger">{missing ? t('notFound') : describe(session.error)}</Notice>;
  }
  const s = session.data;

  return (
    <div className={aside ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-8' : undefined}>
      <article className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-accent">{s.topic.name}</p>
          <h1 className="text-2xl font-semibold sm:text-3xl">{s.title}</h1>
          {s.durationSec ? (
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <Clock className="size-4" aria-hidden /> {formatClock(s.durationSec * 1000)}
            </p>
          ) : null}
        </div>
        {s.latestJob && s.latestJob.state !== 'COMPLETED' && <JobProgress job={s.latestJob} />}
      </header>

      {s.hasAudio ? (
        <Card className="sticky top-[4.5rem] z-10 flex flex-col gap-3 p-4 sm:p-5">
          {peaks.data && peaks.data.data.length > 0 ? (
            <Waveform label={t('waveform')} peaks={peaks.data.data} progress={durationMs ? nowMs / durationMs : 0} onSeek={(fraction) => durationMs && seek(fraction * durationMs)} />
          ) : (
            <div className="h-2 overflow-hidden rounded-full bg-surface-3">
              <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${durationMs ? (nowMs / durationMs) * 100 : 0}%` }} />
            </div>
          )}
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="w-20 font-mono text-xs tabular-nums text-muted">
              {formatClock(nowMs)}
              <span className="hidden sm:inline"> / {formatClock(durationMs)}</span>
            </span>
            <div className="flex flex-1 items-center justify-center gap-1 sm:gap-3">
              <IconButton label={t('back10')} onClick={() => skip(-10)}>
                <RotateCcw className="size-5" aria-hidden />
              </IconButton>
              <IconButton big label={playing ? t('pause') : t('play')} onClick={toggle}>
                {playing ? <Pause className="size-6" aria-hidden /> : <Play className="ml-0.5 size-6" aria-hidden />}
              </IconButton>
              <IconButton label={t('forward10')} onClick={() => skip(10)}>
                <RotateCw className="size-5" aria-hidden />
              </IconButton>
            </div>
            <button type="button" onClick={cycleSpeed} aria-label={t('speed', { speed })} className="step flex h-9 w-14 items-center justify-center rounded-full border border-line font-mono text-xs font-medium hover:border-accent">
              {speed}×
            </button>
          </div>
          <audio
            ref={audio}
            preload="metadata"
            src={sessionAudioUrl(sessionId, s.mediaVersion)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onTimeUpdate={(e) => {
              setNowMs(e.currentTarget.currentTime * 1000);
              // Visuals that follow the class (current topic, simulation step) read it.
              publishPlaybackTime(e.currentTarget.currentTime * 1000);
            }}
            onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDurationMs(e.currentTarget.duration * 1000)}
            onLoadedMetadata={(e) => {
              if (Number.isFinite(e.currentTarget.duration)) setDurationMs(e.currentTarget.duration * 1000);
              else if (s.durationSec) setDurationMs(s.durationSec * 1000);
              e.currentTarget.playbackRate = speed;
              if (startSec && startSec > 0) e.currentTarget.currentTime = startSec;
            }}
            className="hidden"
          />
        </Card>
      ) : (
        <Notice tone="info">{t('audioProcessing')}</Notice>
      )}

      {(() => {
        // Owners and writers manage the parts; readers see them only when there are several.
        const v = viewer.data;
        const editable = !!v && (canWriteIn(v, s.categoryAncestorIds) || v.permissions.includes('audio:upload'));
        if (!editable && s.assets.length < 2) return null;
        return <SessionAudioList session={s} editable={editable} onSeek={seek} addAction={editable ? <AddAudioButton sessionId={s.id} /> : undefined} />;
      })()}

      {tabBar && <div className="lg:hidden">{tabBar}</div>}
      <div className={showTranscript ? undefined : 'hidden lg:block'}>
      {!ready ? (
        <Card className="flex items-center gap-4 p-6">
          <span className="flex size-11 shrink-0 animate-pulse items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Hourglass className="size-5" aria-hidden />
          </span>
          <p className="text-sm text-muted">
            {s.latestJob?.state === 'WAITING_TRANSCRIPTION_API' ? t('waitingTranscription') : t('transcriptSoon')}
          </p>
        </Card>
      ) : transcript.isPending ? (
        <SkeletonList rows={6} className="h-12" label={t('transcriptLoading')} />
      ) : (
        <section aria-labelledby="transcript-title" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="transcript-title" className="text-lg font-semibold">
              {t('transcript')}
            </h2>
            <button
              type="button"
              role="switch"
              aria-checked={follow}
              onClick={() => setFollow((f) => !f)}
              className={`step inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium ${follow ? 'border-accent/40 bg-accent-soft text-accent-strong' : 'border-line text-muted'}`}
            >
              <LocateFixed className="size-4" aria-hidden /> {t('follow')}
            </button>
          </div>
          <ol ref={list} className="flex flex-col gap-0.5">
            {segments.map((seg) => {
              const current = seg.idx === segments[active]?.idx;
              return (
                <li key={seg.idx} data-idx={seg.idx}>
                  <button
                    type="button"
                    onClick={() => seek(seg.startMs)}
                    aria-current={current ? 'true' : undefined}
                    className={`group relative flex w-full gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-150 sm:gap-4 ${current ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}
                  >
                    <span aria-hidden className={`absolute inset-y-2 left-0 w-1 rounded-full bg-accent transition-transform duration-200 ${current ? 'scale-y-100' : 'scale-y-0'}`} />
                    <span className={`w-14 shrink-0 pt-0.5 font-mono text-xs tabular-nums ${current ? 'text-accent-strong' : 'text-muted group-hover:text-accent'}`}>{formatClock(seg.startMs)}</span>
                    <span className="leading-relaxed">
                      {seg.speaker && <span className="mr-2 rounded bg-surface-3 px-1.5 py-0.5 text-[11px] font-medium text-muted">{seg.speaker}</span>}
                      {seg.text}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      </div>
      </article>
      {aside && (
        <aside className={`${showTranscript ? 'hidden lg:block' : 'mt-6 lg:mt-0'} min-w-0 lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100dvh-5.5rem)] lg:overflow-y-auto lg:pb-6`}>{aside}</aside>
      )}
    </div>
  );
}
