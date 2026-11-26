import { api, toApiError } from '@/shared/api';

/** An empty class to add several audio files to, in order (`sessionId` tus metadata). */
export async function createSession(input: { topicId: string; title: string }, idempotencyKey: string): Promise<string> {
  const { data, error, response } = await api.POST('/api/v1/sessions', {
    body: { topicId: input.topicId, title: input.title, language: 'es' },
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  if (!data) throw toApiError(response.status, error);
  return data.id;
}
