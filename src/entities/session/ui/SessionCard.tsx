import { AudioLines, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';
import { formatClock } from '@/shared/lib';
import type { SessionSummary } from '../api/session.queries';

/** One session in a list; the whole card opens it. `status` is a slot (the job badge comes from the audio-job entity). */
export function SessionCard({ session, status }: { session: SessionSummary; status?: ReactNode }) {
  const locale = useLocale();
  return (
    <li className="min-w-0">
      <Link href={`/sessions/${session.id}`} className="lift group flex h-full items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-card">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong">
          <AudioLines className="size-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate font-medium">{session.title}</span>
          <span className="truncate text-sm text-muted">
            {session.topic.name}
            {session.durationSec ? ` · ${formatClock(session.durationSec * 1000)}` : ''}
            {` · ${new Date(session.createdAt).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}`}
          </span>
          {status && <span className="pt-1">{status}</span>}
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </li>
  );
}
