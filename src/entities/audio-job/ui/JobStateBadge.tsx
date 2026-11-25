import { Badge, type Tone } from '@/shared/ui';
import { AI_QUOTA_WAIT, isSettled, JOB_STATE_LABELS, type AudioJobState } from '../model/job-state';

const TONE: Partial<Record<AudioJobState, Tone>> = {
  TRANSCRIPT_RECEIVED: 'success',
  COMPLETED: 'success',
  COMPLETED_PARTIAL: 'success',
  WAITING_TRANSCRIPTION_API: 'warn',
  FAILED_PERMANENT: 'danger',
  CANCELLED: 'neutral',
};

/**
 * Job state chip. Waiting for the transcription service or for AI quota is shown as normal
 * waiting ("resumes automatically"), never as an error. Active states pulse.
 */
export function JobStateBadge({ state, errorCode }: { state: string; errorCode?: string | null }) {
  const quotaWait = state === 'ENRICHING' && errorCode === AI_QUOTA_WAIT;
  const label = quotaWait ? 'Esperando cuota de IA' : (JOB_STATE_LABELS[state as AudioJobState] ?? state);
  const tone: Tone = quotaWait ? 'warn' : (TONE[state as AudioJobState] ?? 'info');
  const hint = state === 'WAITING_TRANSCRIPTION_API' || quotaWait ? 'Se reanudará automáticamente' : undefined;
  return (
    <Badge tone={tone} dot pulse={!isSettled(state)} title={hint}>
      {label}
    </Badge>
  );
}
