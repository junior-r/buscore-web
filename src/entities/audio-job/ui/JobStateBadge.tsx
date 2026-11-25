import { AI_QUOTA_WAIT, JOB_STATE_LABELS, type AudioJobState } from '../model/job-state';

const TONE: Partial<Record<AudioJobState, string>> = {
  TRANSCRIPT_RECEIVED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  COMPLETED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  COMPLETED_PARTIAL: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  WAITING_TRANSCRIPTION_API: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  FAILED_PERMANENT: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  CANCELLED: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

/**
 * Job state chip. Waiting for the transcription service or for AI quota is shown as normal
 * waiting ("resumes automatically"), never as an error.
 */
export function JobStateBadge({ state, errorCode }: { state: string; errorCode?: string | null }) {
  const quotaWait = state === 'ENRICHING' && errorCode === AI_QUOTA_WAIT;
  const label = quotaWait ? 'Esperando cuota de IA' : (JOB_STATE_LABELS[state as AudioJobState] ?? state);
  const tone = quotaWait ? TONE.WAITING_TRANSCRIPTION_API! : (TONE[state as AudioJobState] ?? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300');
  const hint = state === 'WAITING_TRANSCRIPTION_API' || quotaWait ? 'Se reanudará automáticamente' : undefined;
  return (
    <span title={hint} className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>
      {label}
    </span>
  );
}
