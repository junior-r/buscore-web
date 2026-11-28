'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { audioJobKeys } from '@/entities/audio-job';
import { sessionKeys } from '@/entities/session';
import { viewerQuery } from '@/entities/viewer';
import { refreshSession } from '@/shared/api';
import { setSseConnected } from '@/shared/lib';

interface AudioJobUpdated {
  audioJobId: string;
  sessionId: string;
  state: string;
  previousState: string;
  transcriptReady: boolean;
  progress?: number | null;
}

/**
 * Listens to /api/v1/events while signed in and turns events into query invalidations
 * (contracts/events). The server ends the stream when the access token expires; on a failed
 * reconnect we refresh the session cookies and open a new stream with backoff. While
 * disconnected, entity queries fall back to smart polling.
 */
export function SseBridge() {
  const queryClient = useQueryClient();
  const viewer = useQuery(viewerQuery());
  const signedIn = Boolean(viewer.data);

  useEffect(() => {
    if (!signedIn || typeof EventSource === 'undefined') return;
    let source: EventSource | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    let stopped = false;

    const open = () => {
      source = new EventSource('/api/v1/events');
      source.addEventListener('ready', () => {
        attempt = 0;
        setSseConnected(true);
        // Anything may have changed while we were offline: refetch what is on screen.
        void queryClient.invalidateQueries({ queryKey: sessionKeys.all });
      });
      source.addEventListener('audio-job.updated', (e) => {
        const data = JSON.parse((e as MessageEvent<string>).data) as AudioJobUpdated;
        // Same state on both sides = a progress-only update (percent while transcribing).
        const changed = data.state !== data.previousState;
        void queryClient.invalidateQueries({ queryKey: audioJobKeys.detail(data.audioJobId) });
        void queryClient.invalidateQueries({ queryKey: sessionKeys.detail(data.sessionId) });
        void queryClient.invalidateQueries({ queryKey: sessionKeys.lists() });
        // Any job leaving the upload queue moves everyone else's place in line.
        if (changed) void queryClient.invalidateQueries({ queryKey: sessionKeys.details() });
        if (changed && data.transcriptReady) void queryClient.invalidateQueries({ queryKey: sessionKeys.transcript(data.sessionId) });
      });
      source.addEventListener('session.timeline.updated', (e) => {
        const data = JSON.parse((e as MessageEvent<string>).data) as { sessionId: string; reason: 'order' | 'media' };
        // Detail (incl. peaks and the class-audio version) and the merged transcript.
        void queryClient.invalidateQueries({ queryKey: sessionKeys.detail(data.sessionId) });
        void queryClient.invalidateQueries({ queryKey: sessionKeys.transcript(data.sessionId) });
      });
      source.onerror = () => {
        setSseConnected(false);
        if (source?.readyState !== EventSource.CLOSED) return; // the browser retries by itself
        source.close();
        if (stopped) return;
        attempt += 1;
        retry = setTimeout(async () => {
          await refreshSession();
          if (!stopped) open();
        }, Math.min(30_000, 1000 * 2 ** attempt));
      };
    };

    open();
    return () => {
      stopped = true;
      clearTimeout(retry);
      source?.close();
      setSseConnected(false);
    };
  }, [signedIn, queryClient]);

  return null;
}
