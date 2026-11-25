import { PageHeader } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { SearchResults } from '@/widgets/search-results';

export function SearchPage({ q }: { q: string }) {
  return (
    <AppShell searchInitial={q}>
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Búsqueda" title={<>Resultados para «{q}»</>} />
        <SearchResults q={q} />
      </div>
    </AppShell>
  );
}
