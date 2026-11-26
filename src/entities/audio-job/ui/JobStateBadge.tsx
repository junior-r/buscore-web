'use client';

import { useTranslations } from 'next-intl';
import { Badge, type Tone } from '@/shared/ui';
import { AI_QUOTA_WAIT, isAudioJobState, isSettled, type AudioJobState } from '../model/job-state';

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
  const t = useTranslations('jobState');
  const quotaWait = state === 'ENRICHING' && errorCode === AI_QUOTA_WAIT;
  const known = isAudioJobState(state);
  const label = quotaWait ? t('quotaWait') : known ? t(state) : state;
  const tone: Tone = quotaWait ? 'warn' : ((known && TONE[state]) || 'info');
  const hint = state === 'WAITING_TRANSCRIPTION_API' || quotaWait ? t('resumesHint') : undefined;
  return (
    <Badge tone={tone} dot pulse={!isSettled(state)} title={hint}>
      {label}
    </Badge>
  );
}
