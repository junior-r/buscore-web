// Thin route: re-export the FSD page.
import { SearchPage } from '@/pages/search';

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <SearchPage q={q ?? ''} />;
}
