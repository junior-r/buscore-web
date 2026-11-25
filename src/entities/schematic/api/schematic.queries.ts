import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type Schematic = components['schemas']['Schematic_Output'];
export type SchematicKind = Schematic['kind'];

export const schematicKeys = {
  all: ['schematic'] as const,
  bySession: (sessionId: string) => [...schematicKeys.all, 'session', sessionId] as const,
};

/** Still being generated (or waiting for AI quota): keep polling slowly. */
export const isGenerating = (s: Pick<Schematic, 'status'>): boolean => s.status === 'PENDING' || s.status === 'WAITING_QUOTA';

export const sessionSchematicsQuery = (sessionId: string) =>
  queryOptions({
    queryKey: schematicKeys.bySession(sessionId),
    refetchInterval: (q: { state: { data?: Schematic[] } }) => (q.state.data?.some(isGenerating) ? 5_000 : false),
    queryFn: async ({ signal }): Promise<Schematic[]> => {
      const { data, error, response } = await api.GET('/api/v1/sessions/{id}/schematics', { params: { path: { id: sessionId } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data.items;
    },
  });
