import { AppShell } from '@/widgets/app-shell';
import { SessionDiagrams } from '@/widgets/session-diagrams';
import { SessionPlayer } from '@/widgets/session-player';

export function SessionPage({ id, startSec }: { id: string; startSec?: number }) {
  return (
    <AppShell>
      <SessionPlayer sessionId={id} startSec={startSec} />
      <SessionDiagrams sessionId={id} />
    </AppShell>
  );
}
