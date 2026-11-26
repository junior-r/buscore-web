'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, FolderPlus, Inbox, Plus } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { UploadForm, type UploadCatalogSlots } from '@/features/audio-upload';
import { CreateCatalogItemDialog, type CatalogTarget } from '@/features/manage-catalog';
import { categoriesQuery } from '@/entities/category';
import { canCreateRootCategory, canWriteIn, viewerQuery } from '@/entities/viewer';
import { audioJobQuery, hasTranscript, JobStateBadge, pollInterval } from '@/entities/audio-job';
import { useSseConnected } from '@/shared/lib';
import { Button, Card, EmptyState, PageHeader } from '@/shared/ui';

/** Live status of one upload: SSE invalidates it; polling only while SSE is down. */
function UploadedJob({ id, title }: { id: string; title: string }) {
  const live = useSseConnected();
  const t = useTranslations('upload');
  const job = useQuery({ ...audioJobQuery(id), refetchInterval: (q) => pollInterval(q.state.data?.state ?? 'UPLOADED', live) });
  const state = job.data?.state ?? 'UPLOADED';
  const ready = hasTranscript(state) && job.data?.sessionId;
  return (
    <Card as="li" className="flex animate-enter flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 truncate font-medium">{title}</p>
        <JobStateBadge state={state} errorCode={job.data?.lastErrorCode} />
      </div>
      {job.data?.stateReason && <p className="text-xs text-muted">{job.data.stateReason}</p>}
      {ready && (
        <Link href={`/sessions/${job.data!.sessionId}`} className="group inline-flex items-center gap-1 self-start text-sm font-medium text-accent">
          {t('viewTranscript')} <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-[3px]" aria-hidden />
        </Link>
      )}
    </Card>
  );
}

/** Category/topic creation next to the selects, limited to where the viewer may write. */
function useCatalogSlots(): { slots: UploadCatalogSlots; dialog: ReactNode } {
  const t = useTranslations('catalog');
  const viewer = useQuery(viewerQuery());
  const categories = useQuery(categoriesQuery());
  const [target, setTarget] = useState<CatalogTarget | null>(null);
  // What to select in the form once the dialog creates something (by kind).
  const [pick, setPick] = useState<{ category?: (id: string) => void; topic?: (id: string) => void }>({});
  const v = viewer.data;
  const byId = new Map((categories.data ?? []).map((c) => [c.id, c]));

  const open = (next: CatalogTarget, select: (id: string) => void) => {
    setTarget(next);
    setPick(next.kind === 'category' ? { category: select } : { topic: select });
  };

  const slots: UploadCatalogSlots = {
    categoryAction: (select) =>
      v && canCreateRootCategory(v) ? (
        <Button variant="secondary" size="md" aria-label={t('newCategory')} title={t('newCategory')} icon={<FolderPlus className="size-4" aria-hidden />} onClick={() => open({ kind: 'category', parent: null }, select)} />
      ) : null,
    topicAction: (categoryId, select) => {
      const category = byId.get(categoryId);
      if (!v || !category || !canWriteIn(v, category.ancestorIds)) return null;
      return <Button variant="secondary" size="md" aria-label={t('newTopic')} title={t('newTopic')} icon={<Plus className="size-4" aria-hidden />} onClick={() => open({ kind: 'topic', category }, select)} />;
    },
    noCategories: (select) => (
      <EmptyState
        icon={<FolderPlus />}
        title={t('emptyTitle')}
        action={
          v && canCreateRootCategory(v) ? (
            <Button icon={<FolderPlus className="size-4" aria-hidden />} onClick={() => open({ kind: 'category', parent: null }, select)}>
              {t('createFirst')}
            </Button>
          ) : undefined
        }
      >
        {v && canCreateRootCategory(v) ? t('emptyOwnerBody') : t('emptyNoAccessBody')}
      </EmptyState>
    ),
  };

  const dialog = (
    <CreateCatalogItemDialog
      target={target}
      onClose={() => setTarget(null)}
      onCreated={(item) => {
        if (item.kind === 'topic') return pick.topic?.(item.value.id);
        pick.category?.(item.value.id);
        // A new category has no topics yet: offer the next step right away (the form then
        // selects the only topic by itself).
        if (v && canWriteIn(v, item.value.ancestorIds)) {
          setPick({});
          setTarget({ kind: 'topic', category: item.value });
        }
      }}
    />
  );
  return { slots, dialog };
}

export function UploadPanel() {
  const [uploads, setUploads] = useState<{ id: string; title: string }[]>([]);
  const t = useTranslations('upload');
  const { slots, dialog } = useCatalogSlots();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <UploadForm slots={slots} onUploaded={(id, title) => setUploads((list) => [{ id, title }, ...list])} />
        <section className="flex flex-col gap-3" aria-labelledby="uploads-title">
          <h2 id="uploads-title" className="text-lg font-semibold">
            {t('thisSession')}
          </h2>
          {uploads.length === 0 ? (
            <EmptyState icon={<Inbox />} title={t('emptyTitle')}>
              {t('emptyBody')}
            </EmptyState>
          ) : (
            <ul className="flex flex-col gap-2">
              {uploads.map((u) => (
                <UploadedJob key={u.id} {...u} />
              ))}
            </ul>
          )}
        </section>
      </div>
      {dialog}
    </div>
  );
}
