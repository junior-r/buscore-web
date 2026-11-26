import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ConceptSummary } from '../api/concept.queries';

/** Link to a concept with its kind; unverified ones are marked (only reviewers see them). */
export function ConceptChip({ concept }: { concept: Pick<ConceptSummary, 'id' | 'canonicalName' | 'kind'> & { status?: ConceptSummary['status'] } }) {
  const t = useTranslations('concepts');
  const kind = t(`kind.${concept.kind}`);
  return (
    <Link
      href={`/concepts/${concept.id}`}
      title={kind}
      className="step inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs hover:border-accent hover:bg-accent-soft"
    >
      <span className="font-semibold text-ink">{concept.canonicalName}</span>
      <span className="text-muted">{kind}</span>
      {concept.status && concept.status !== 'VERIFIED' && <span className="rounded-full bg-warn-soft px-1.5 text-[10px] font-medium text-warn">{t('unverified')}</span>}
    </Link>
  );
}
