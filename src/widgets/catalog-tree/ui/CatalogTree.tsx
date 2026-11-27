'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Folder, FolderPlus, Hash, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { CreateCatalogItemDialog, type CatalogTarget } from '@/features/manage-catalog';
import { categoriesQuery, categoryOptions, topicsQuery, type Category } from '@/entities/category';
import { canCreateRootCategory, canWriteIn, viewerQuery, type Viewer } from '@/entities/viewer';
import { AnimatePresence, Button, EmptyState, FadeIn, listItem, m, Notice, PageHeader, SkeletonList } from '@/shared/ui';

function TopicList({ categoryId }: { categoryId: string }) {
  const t = useTranslations('catalog');
  const topics = useQuery(topicsQuery(categoryId));
  if (topics.isPending) return <SkeletonList rows={1} className="h-9" />;
  if (!topics.data?.length) return <p className="px-3 py-2 text-sm text-muted">{t('noTopics')}</p>;
  return (
    <ul className="flex flex-col">
      <AnimatePresence initial={false}>
        {topics.data.map((topic) => (
          <m.li key={topic.id} {...listItem} className="overflow-hidden">
            <span className="flex items-center gap-2 rounded-md px-3 py-2 text-sm">
              <Hash className="size-4 text-accent" aria-hidden />
              {topic.name}
            </span>
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function CategoryRow({
  category,
  depth,
  viewer,
  open,
  onToggle,
  onCreate,
}: {
  category: Category;
  depth: number;
  viewer: Viewer;
  open: boolean;
  onToggle: () => void;
  onCreate: (target: CatalogTarget) => void;
}) {
  const t = useTranslations('catalog');
  const writable = canWriteIn(viewer, category.ancestorIds);
  return (
    <m.li layout="position" {...listItem} style={{ marginLeft: `${depth * 1.25}rem` }} className="flex flex-col gap-1">
      <div className={`flex items-center gap-2 rounded-xl border bg-surface p-2 pl-3 shadow-card transition-colors ${open ? 'border-accent/40' : 'border-line'}`}>
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-10 min-w-0 flex-1 items-center gap-3 text-left">
          <ChevronRight className={`size-4 shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-90' : ''}`} aria-hidden />
          <Folder className={`size-5 shrink-0 ${open ? 'text-accent' : 'text-muted'}`} aria-hidden />
          <span className="truncate font-medium">{category.name}</span>
        </button>
        {writable && (
          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="sm" title={t('newSubcategory')} aria-label={t('newSubcategory')} icon={<FolderPlus className="size-4" aria-hidden />} onClick={() => onCreate({ kind: 'category', parent: category })} />
            <Button variant="soft" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={() => onCreate({ kind: 'topic', category })}>
              <span className="hidden sm:inline">{t('newTopic')}</span>
            </Button>
          </div>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <m.div key="topics" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="ml-6 overflow-hidden border-l border-line pl-3">
            <TopicList categoryId={category.id} />
          </m.div>
        )}
      </AnimatePresence>
    </m.li>
  );
}

/** Library: the category tree with its topics; create where the viewer may write. */
export function CatalogTree() {
  const t = useTranslations('catalog');
  const viewer = useQuery(viewerQuery());
  const categories = useQuery(categoriesQuery());
  const options = useMemo(() => categoryOptions(categories.data ?? []), [categories.data]);
  const byId = useMemo(() => new Map((categories.data ?? []).map((c) => [c.id, c])), [categories.data]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [target, setTarget] = useState<CatalogTarget | null>(null);
  const v = viewer.data;
  const canRoot = v ? canCreateRootCategory(v) : false;

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={
          canRoot && (
            <Button icon={<FolderPlus className="size-4" aria-hidden />} onClick={() => setTarget({ kind: 'category', parent: null })}>
              {t('newCategory')}
            </Button>
          )
        }
      />
      {categories.isPending || !v ? (
        <SkeletonList rows={4} className="h-14" />
      ) : categories.isError ? (
        <Notice tone="danger">{t('loadFailed')}</Notice>
      ) : options.length === 0 ? (
        <EmptyState
          icon={<FolderPlus />}
          title={t('emptyTitle')}
          action={
            canRoot ? (
              <Button icon={<FolderPlus className="size-4" aria-hidden />} onClick={() => setTarget({ kind: 'category', parent: null })}>
                {t('createFirst')}
              </Button>
            ) : undefined
          }
        >
          {canRoot ? t('emptyOwnerBody') : t('emptyNoAccessBody')}
        </EmptyState>
      ) : (
        <FadeIn>
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {options.map((o) => {
                const category = byId.get(o.id)!;
                return (
                  <CategoryRow
                    key={o.id}
                    category={category}
                    depth={o.depth}
                    viewer={v}
                    open={expanded.has(o.id)}
                    onToggle={() => toggle(o.id)}
                    onCreate={setTarget}
                  />
                );
              })}
            </AnimatePresence>
          </ul>
        </FadeIn>
      )}
      <CreateCatalogItemDialog
        target={target}
        onClose={() => setTarget(null)}
        onCreated={(item) => {
          const parentId = item.kind === 'topic' ? item.value.categoryId : item.value.parentId;
          if (parentId) setExpanded((prev) => new Set(prev).add(parentId));
          if (item.kind === 'category') setExpanded((prev) => new Set(prev).add(item.value.id));
        }}
      />
    </div>
  );
}
