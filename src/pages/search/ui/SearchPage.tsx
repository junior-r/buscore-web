import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { SearchResults } from '@/widgets/search-results';

export async function SearchPage({ q }: { q: string }) {
  const t = await getTranslations('search');
  return (
    <AppShell searchInitial={q}>
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow={t('eyebrow')} title={t('title', { q })} />
        <SearchResults q={q} />
      </div>
    </AppShell>
  );
}
