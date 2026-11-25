import { AppShell } from '@/widgets/app-shell';
import { RecentSessions } from '@/widgets/recent-sessions';
import { SystemStatus } from '@/widgets/system-status';

export function HomePage() {
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <RecentSessions />
        <SystemStatus />
      </div>
    </AppShell>
  );
}
