import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type SessionSummary = components['schemas']['SessionSummary_Output'];
export type SessionDetail = components['schemas']['SessionDetail_Output'];
export type Transcript = components['schemas']['Transcript_Output'];
export type TranscriptSegment = Transcript['segments'][number];

export const sessionKeys = {
  all: ['session'] as const,
  lists: () => [...sessionKeys.all, 'list'] as const,
  list: (topicId?: string) => [...sessionKeys.lists(), { topicId: topicId ?? null }] as const,
  detail: (id: string) => [...sessionKeys.all, 'detail', id] as const,
  transcript: (id: string) => [...sessionKeys.all, 'transcript', id] as const,
};

export const sessionsInfiniteQuery = (topicId?: string) =>
  infiniteQueryOptions({
    queryKey: sessionKeys.list(topicId),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => {
      const { data, error, response } = await api.GET('/api/v1/sessions', {
        params: { query: { limit: 20, topicId, cursor: pageParam } },
        signal,
      });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

export const sessionQuery = (id: string) =>
  queryOptions({
    queryKey: sessionKeys.detail(id),
    queryFn: async ({ signal }): Promise<SessionDetail> => {
      const { data, error, response } = await api.GET('/api/v1/sessions/{id}', { params: { path: { id } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });

/** Disabled until the session reports a transcript (409 TRANSCRIPT_NOT_READY before). */
export const transcriptQuery = (id: string, ready: boolean) =>
  queryOptions({
    queryKey: sessionKeys.transcript(id),
    enabled: ready,
    staleTime: 10 * 60_000,
    queryFn: async ({ signal }): Promise<Transcript> => {
      const { data, error, response } = await api.GET('/api/v1/sessions/{id}/transcript', { params: { path: { id } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });

/** Same-origin URL: the browser sends the session cookie; the backend checks access and serves Range. */
export const sessionAudioUrl = (id: string) => `/api/v1/sessions/${encodeURIComponent(id)}/audio`;

export interface SessionPeaks {
  readonly sampleRate: number;
  readonly samplesPerPixel: number;
  /** min/max pairs, 8-bit */
  readonly data: number[];
}

export const peaksQuery = (id: string, enabled: boolean) =>
  queryOptions({
    queryKey: [...sessionKeys.detail(id), 'peaks'] as const,
    enabled,
    staleTime: Infinity,
    queryFn: async ({ signal }): Promise<SessionPeaks> => {
      const { data, error, response } = await api.GET('/api/v1/sessions/{id}/peaks', { params: { path: { id } }, signal });
      if (!data) throw toApiError(response.status, error);
      const raw = data as { sample_rate?: number; samples_per_pixel?: number; data?: unknown };
      return {
        sampleRate: raw.sample_rate ?? 8000,
        samplesPerPixel: raw.samples_per_pixel ?? 800,
        data: Array.isArray(raw.data) ? raw.data.filter((v): v is number => typeof v === 'number') : [],
      };
    },
  });
