import Link from 'next/link';
import type { ConceptSummary } from '../api/concept.queries';
import { CONCEPT_KIND_LABELS } from '../model/labels';

/** Link to a concept with its kind; unverified ones are marked (only reviewers see them). */
export function ConceptChip({ concept }: { concept: Pick<ConceptSummary, 'id' | 'canonicalName' | 'kind'> & { status?: ConceptSummary['status'] } }) {
  return (
    <Link
      href={`/concepts/${concept.id}`}
      title={CONCEPT_KIND_LABELS[concept.kind]}
      className="inline-flex items-center gap-1 rounded-full border border-zinc-300 px-2.5 py-0.5 text-xs hover:border-amber-500 dark:border-zinc-700"
    >
      <span className="font-medium">{concept.canonicalName}</span>
      <span className="text-zinc-500">· {CONCEPT_KIND_LABELS[concept.kind]}</span>
      {concept.status && concept.status !== 'VERIFIED' && <span className="text-amber-700 dark:text-amber-400">· sin verificar</span>}
    </Link>
  );
}
