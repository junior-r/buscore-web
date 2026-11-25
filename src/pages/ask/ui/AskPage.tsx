import { AskPanel } from '@/features/ask-question';
import { AppShell } from '@/widgets/app-shell';

export function AskPage() {
  return (
    <AppShell>
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div>
          <h1 className="text-lg font-semibold">Preguntar</h1>
          <p className="text-sm text-zinc-500">Respuestas solo con lo que se dijo en tus clases, con el momento exacto de cada cita.</p>
        </div>
        <AskPanel />
      </div>
    </AppShell>
  );
}
