'use client';

import { useQuery } from '@tanstack/react-query';
import { healthQuery } from '@/entities/system-health';

export function SystemStatus() {
  const { data, isPending, isError } = useQuery(healthQuery());

  const label = isPending ? 'Checking backend…' : isError ? 'Backend unreachable' : `Backend ${data.status} · v${data.version}`;
  const tone = isPending ? 'bg-zinc-400' : isError ? 'bg-red-500' : 'bg-emerald-500';

  return (
    <p role="status" className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
      <span aria-hidden className={`inline-block h-2 w-2 rounded-full ${tone}`} />
      {label}
    </p>
  );
}
