'use client';

import { useTranslations } from 'next-intl';
import { ProgressBar } from '@/shared/ui';
import { progressDetail, progressPercent, type JobProgressInfo } from '../model/job-progress';
import { JobStateBadge } from './JobStateBadge';

/**
 * Job state with what the user is waiting for: overall percent, place in the upload queue or the
 * GPU queue, and a plain explanation of the current step. `compact` fits lists and cards.
 */
export function JobProgress({ job, errorCode, compact = false }: { job: JobProgressInfo; errorCode?: string | null; compact?: boolean }) {
  const t = useTranslations('jobState');
  const pct = progressPercent(job);
  const detail = progressDetail(job);
  const text =
    detail?.key === 'queueAhead'
      ? t('queueAhead', { count: detail.count })
      : detail?.key === 'hint'
        ? t(`hint.${detail.state}` as 'hint.PREPARING')
        : detail
          ? t(detail.key)
          : null;

  if (compact)
    return (
      <span className="inline-flex min-w-0 items-center gap-2">
        <JobStateBadge state={job.state} errorCode={errorCode} />
        {pct !== null && <span className="font-mono text-xs tabular-nums text-muted">{t('percent', { pct })}</span>}
      </span>
    );

  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-72">
      <div className="flex items-center justify-between gap-2">
        <JobStateBadge state={job.state} errorCode={errorCode} />
        {pct !== null && <span className="font-mono text-sm font-medium tabular-nums">{t('percent', { pct })}</span>}
      </div>
      {pct !== null && <ProgressBar value={pct / 100} label={t('progressLabel')} />}
      {text && <p className="text-xs text-muted">{text}</p>}
    </div>
  );
}
