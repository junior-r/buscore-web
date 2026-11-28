/** The progress fields the backend sends with every job (SessionJob, SSE). */
export interface JobProgressInfo {
  readonly state: string;
  readonly progress?: number | null;
  readonly stageProgress?: number | null;
  readonly queueAhead?: number | null;
  readonly remoteStatus?: string | null;
}

/** What the progress line says next to the bar (message keys under `jobState`). */
export type ProgressDetail =
  | { readonly key: 'queueAhead'; readonly count: number }
  | { readonly key: 'nextInLine' }
  | { readonly key: 'gpuQueued' }
  | { readonly key: 'hint'; readonly state: string }
  | null;

/** 0..100 for the bar, or null when there is no bar (failed, cancelled, done). */
export function progressPercent(job: JobProgressInfo): number | null {
  if (job.progress === null || job.progress === undefined) return null;
  if (job.state === 'COMPLETED' || job.state === 'COMPLETED_PARTIAL') return null;
  return Math.round(Math.min(1, Math.max(0, job.progress)) * 100);
}

/** The most useful thing to tell a waiting user: their place in line, the GPU queue, or the step. */
export function progressDetail(job: JobProgressInfo): ProgressDetail {
  if (job.queueAhead !== null && job.queueAhead !== undefined && job.state !== 'SUBMITTING' && job.state !== 'WAITING_TRANSCRIPTION_API') {
    return job.queueAhead > 0 ? { key: 'queueAhead', count: job.queueAhead } : job.state === 'READY_FOR_TRANSCRIPTION' ? { key: 'nextInLine' } : { key: 'hint', state: job.state };
  }
  if (job.state === 'TRANSCRIBING_REMOTE' && job.remoteStatus === 'QUEUED') return { key: 'gpuQueued' };
  return HINTED.has(job.state) ? { key: 'hint', state: job.state } : null;
}

const HINTED = new Set([
  'UPLOADING',
  'UPLOADED',
  'PREPARING',
  'READY_FOR_TRANSCRIPTION',
  'SUBMITTING',
  'WAITING_TRANSCRIPTION_API',
  'TRANSCRIBING_REMOTE',
  'TRANSCRIPT_RECEIVED',
  'INDEXING',
  'ENRICHING',
]);
