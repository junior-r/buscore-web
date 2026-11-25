/** AudioJob states as the backend sends them (contracts: AudioJob.state). */
export type AudioJobState =
  | 'UPLOADING'
  | 'UPLOADED'
  | 'PREPARING'
  | 'READY_FOR_TRANSCRIPTION'
  | 'SUBMITTING'
  | 'WAITING_TRANSCRIPTION_API'
  | 'TRANSCRIBING_REMOTE'
  | 'TRANSCRIPT_RECEIVED'
  | 'INDEXING'
  | 'ENRICHING'
  | 'COMPLETED'
  | 'COMPLETED_PARTIAL'
  | 'FAILED_PERMANENT'
  | 'CANCELLED';

/** Nothing more happens on its own (after the transcript, indexing and enrichment follow). */
const SETTLED = new Set<string>(['COMPLETED', 'COMPLETED_PARTIAL', 'FAILED_PERMANENT', 'CANCELLED']);

/** The transcript exists from TRANSCRIPT_RECEIVED on: the session can be opened and searched. */
const TRANSCRIPT_AVAILABLE = new Set<string>(['TRANSCRIPT_RECEIVED', 'INDEXING', 'ENRICHING', 'COMPLETED', 'COMPLETED_PARTIAL']);
export const hasTranscript = (state: string | undefined | null): boolean => !!state && TRANSCRIPT_AVAILABLE.has(state);

/** ENRICHING with this error code = waiting for AI quota: normal, resumes by itself. */
export const AI_QUOTA_WAIT = 'AI_QUOTA_WAIT';

export const isSettled = (state: string | undefined | null): boolean => !state || SETTLED.has(state);

/**
 * Smart polling (web CLAUDE.md §4), only while SSE is down: settled → never; waiting for the
 * transcription service → 30 s; transcribing remotely → 10 s; other active states → 3 s.
 * TanStack Query never polls hidden tabs (refetchIntervalInBackground: false).
 */
export function pollInterval(state: string | undefined | null, sseConnected: boolean): number | false {
  if (sseConnected || isSettled(state)) return false;
  if (state === 'WAITING_TRANSCRIPTION_API') return 30_000;
  if (state === 'TRANSCRIBING_REMOTE' || state === 'ENRICHING') return 10_000;
  return 3_000;
}

export const JOB_STATE_LABELS: Record<AudioJobState, string> = {
  UPLOADING: 'Subiendo',
  UPLOADED: 'Subido',
  PREPARING: 'Preparando audio',
  READY_FOR_TRANSCRIPTION: 'En cola',
  SUBMITTING: 'Enviando a transcripción',
  WAITING_TRANSCRIPTION_API: 'Esperando al servicio de transcripción',
  TRANSCRIBING_REMOTE: 'Transcribiendo',
  TRANSCRIPT_RECEIVED: 'Transcripción lista',
  INDEXING: 'Indexando',
  ENRICHING: 'Analizando conceptos',
  COMPLETED: 'Completada',
  COMPLETED_PARTIAL: 'Completada (parcial)',
  FAILED_PERMANENT: 'Falló',
  CANCELLED: 'Cancelada',
};
