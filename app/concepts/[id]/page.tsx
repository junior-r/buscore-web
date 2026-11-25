// Thin route: re-export the FSD page.
import { ConceptPage } from '@/pages/concept';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConceptPage id={id} />;
}
