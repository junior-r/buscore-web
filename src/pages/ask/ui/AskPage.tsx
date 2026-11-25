import { AskPanel } from '@/features/ask-question';
import { PageHeader } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

export function AskPage() {
  return (
    <AppShell>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <PageHeader eyebrow="Pregunta a BusCore" title="Preguntar" description="Respuestas solo con lo que se dijo en tus clases, con el momento exacto de cada cita." />
        <AskPanel />
      </div>
    </AppShell>
  );
}
