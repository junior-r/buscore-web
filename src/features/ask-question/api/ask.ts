import { api, toApiError, type ApiError, type components } from '@/shared/api';

export type QaResult = components['schemas']['QaResult_Output'];
export type VoiceAnswer = components['schemas']['VoiceAnswer_Output'];

export async function askText(question: string): Promise<QaResult> {
  const { data, error, response } = await api.POST('/api/v1/qa/ask', { body: { question } });
  if (!data) throw toApiError(response.status, error);
  return data;
}

/** Push-to-talk clip (raw body) → transcript + answer + spoken audio URL. */
export async function askVoice(clip: Blob): Promise<VoiceAnswer> {
  const type = (clip.type || 'audio/webm').split(';')[0]!;
  const { data, error, response } = await api.POST('/api/v1/voice/ask', {
    params: { query: {} },
    body: clip as never,
    bodySerializer: (b: unknown) => b as Blob,
    headers: { 'content-type': type },
  });
  if (!data) throw toApiError(response.status, error);
  return data;
}

/** The speech engine is off: the browser should fall back to typing (or on-device recognition). */
export const isSttUnavailable = (e: unknown): boolean => (e as ApiError | undefined)?.code === 'LIVE_ENGINE_UNAVAILABLE';
