import { queryOptions } from '@tanstack/react-query';
import { api, toApiError, type components } from '@/shared/api';

export type Schematic = components['schemas']['Schematic_Output'];
export type SchematicKind = Schematic['kind'];
export type GraphContent = NonNullable<Schematic['graph']>;
export type TimelineContent = NonNullable<Schematic['timeline']>;
export type ComponentsContent = NonNullable<Schematic['components']>;
export type SimulationContent = NonNullable<Schematic['simulation']>;
export type SuggestionRun = components['schemas']['VisualSuggestionRun_Output'];
export type SuggestedVisual = NonNullable<SuggestionRun['items']>[number];
export type ConceptMap = components['schemas']['ConceptMap_Output'];

export const schematicKeys = {
  all: ['schematic'] as const,
  bySession: (sessionId: string) => [...schematicKeys.all, 'session', sessionId] as const,
  suggestions: (sessionId: string) => [...schematicKeys.all, 'suggestions', sessionId] as const,
  conceptMap: (sessionId: string) => [...schematicKeys.all, 'concept-map', sessionId] as const,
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

/** Newest AI suggestion run (null when nobody asked yet); polls while it is being generated. */
export const visualSuggestionsQuery = (sessionId: string) =>
  queryOptions({
    queryKey: schematicKeys.suggestions(sessionId),
    refetchInterval: (q: { state: { data?: SuggestionRun | null } }) => (q.state.data && isGenerating(q.state.data) ? 4_000 : false),
    queryFn: async ({ signal }): Promise<SuggestionRun | null> => {
      const { data, error, response } = await api.GET('/api/v1/sessions/{id}/visual-suggestions', { params: { path: { id: sessionId } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data.run;
    },
  });

export const conceptMapQuery = (sessionId: string) =>
  queryOptions({
    queryKey: schematicKeys.conceptMap(sessionId),
    staleTime: 60_000,
    queryFn: async ({ signal }): Promise<ConceptMap> => {
      const { data, error, response } = await api.GET('/api/v1/sessions/{id}/concept-map', { params: { path: { id: sessionId } }, signal });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
  });
