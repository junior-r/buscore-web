'use client';

import { useTranslations } from 'next-intl';
import { formatClock, requestSeek } from '@/shared/lib';
import type { TimelineContent } from '../api/schematic.queries';

/** The class's topics in order; each one plays the recording from where it starts. */
export function ClassTimelineView({ content }: { content: TimelineContent }) {
  const t = useTranslations('diagrams');
  return (
    <ol className="relative flex flex-col gap-1 before:absolute before:inset-y-3 before:left-[1.65rem] before:w-px before:bg-line">
      {content.sections.map((s, i) => (
        <li key={`${s.segmentFrom}-${i}`}>
          <button
            type="button"
            onClick={() => requestSeek(s.startMs)}
            aria-label={`${s.title} · ${t('jumpTo', { time: formatClock(s.startMs) })}`}
            className="step group relative flex w-full gap-3 rounded-lg p-2 text-left hover:bg-surface-2"
          >
            <span className="relative z-10 mt-0.5 flex h-6 w-[3.3rem] shrink-0 items-center justify-center rounded-full border border-line bg-surface font-mono text-[11px] tabular-nums text-accent-strong group-hover:border-accent">
              {formatClock(s.startMs)}
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="font-medium leading-snug">{s.title}</span>
              <span className="text-sm text-muted">{s.summary}</span>
              {s.keyTerms.length > 0 && (
                <span className="flex flex-wrap gap-1" aria-label={t('timeline.keyTerms')}>
                  {s.keyTerms.map((term) => (
                    <span key={term} className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[11px] text-muted">
                      {term}
                    </span>
                  ))}
                </span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
