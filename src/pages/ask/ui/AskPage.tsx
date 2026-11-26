import { AskPanel } from '@/features/ask-question';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

export async function AskPage() {
  const t = await getTranslations('ask');
  return (
    <AppShell>
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
        <AskPanel />
      </div>
    </AppShell>
  );
}
