// Thin route: re-export the FSD page.
import { SessionPage } from '@/pages/session';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  const startSec = Number(t);
  return <SessionPage id={id} startSec={Number.isFinite(startSec) && startSec > 0 ? startSec : undefined} />;
}
