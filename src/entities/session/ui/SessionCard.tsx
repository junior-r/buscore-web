import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatClock } from '@/shared/lib';
import type { SessionSummary } from '../api/session.queries';

/** One session in a list. `status` is a slot (the job badge comes from the audio-job entity). */
export function SessionCard({ session, status }: { session: SessionSummary; status?: ReactNode }) {
  return (
    <li className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/sessions/${session.id}`} className="font-medium hover:underline">
            {session.title}
          </Link>
          <p className="text-sm text-zinc-500">
            {session.topic.name}
            {session.durationSec ? ` · ${formatClock(session.durationSec * 1000)}` : ''}
            {` · ${new Date(session.createdAt).toLocaleDateString('es')}`}
          </p>
        </div>
        {status}
      </div>
    </li>
  );
}
