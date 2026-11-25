import { AppShell } from '@/widgets/app-shell';
import { SearchResults } from '@/widgets/search-results';

export function SearchPage({ q }: { q: string }) {
  return (
    <AppShell searchInitial={q}>
      <div className="flex flex-col gap-4">
        <h1 className="text-lg font-semibold">Resultados para «{q}»</h1>
        <SearchResults q={q} />
      </div>
    </AppShell>
  );
}
