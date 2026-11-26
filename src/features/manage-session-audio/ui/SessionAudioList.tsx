'use client';

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, FileAudio, GripVertical, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { JobStateBadge } from '@/entities/audio-job';
import type { SessionAsset, SessionDetail } from '@/entities/session';
import { formatClock } from '@/shared/lib';
import { Button, Dialog, notify } from '@/shared/ui';
import { useRemoveAsset, useReorderAssets } from '../api/mutations';

function Row({
  asset,
  index,
  count,
  editable,
  onMove,
  onRemove,
  onSeek,
}: {
  asset: SessionAsset;
  index: number;
  count: number;
  editable: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: (asset: SessionAsset) => void;
  onSeek: (ms: number) => void;
}) {
  const t = useTranslations('sessionAudio');
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: asset.id, disabled: !editable });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 rounded-xl border bg-surface p-2 pr-3 ${isDragging ? 'z-10 border-accent shadow-pop' : 'border-line shadow-card'}`}
    >
      {editable && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t('drag', { name: asset.originalFilename })}
          className="flex size-10 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink active:cursor-grabbing"
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
      )}
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-xs font-semibold text-accent-strong">{index + 1}</span>
      <button type="button" onClick={() => onSeek(asset.offsetMs)} className="group flex min-w-0 flex-1 flex-col items-start text-left" title={t('playFrom')}>
        <span className="flex w-full items-center gap-2 truncate text-sm font-medium">
          <FileAudio className="size-4 shrink-0 text-muted" aria-hidden />
          <span className="truncate group-hover:underline">{asset.originalFilename}</span>
        </span>
        <span className="font-mono text-xs tabular-nums text-muted">
          {formatClock(asset.offsetMs)}
          {asset.durationSec ? ` · ${formatClock(asset.durationSec * 1000)}` : ''}
        </span>
      </button>
      {asset.job && asset.job.state !== 'COMPLETED' && <JobStateBadge state={asset.job.state} />}
      {editable && (
        <div className="flex shrink-0 items-center">
          <Button variant="ghost" size="sm" disabled={index === 0} aria-label={t('moveUp')} title={t('moveUp')} icon={<ArrowUp className="size-4" aria-hidden />} onClick={() => onMove(index, index - 1)} />
          <Button variant="ghost" size="sm" disabled={index === count - 1} aria-label={t('moveDown')} title={t('moveDown')} icon={<ArrowDown className="size-4" aria-hidden />} onClick={() => onMove(index, index + 1)} />
          <Button variant="ghost" size="sm" aria-label={t('remove')} title={t('remove')} icon={<Trash2 className="size-4" aria-hidden />} onClick={() => onRemove(asset)} />
        </div>
      )}
    </li>
  );
}

/**
 * The class's audio in timeline order: drag (pointer or keyboard) or arrows to reorder, remove
 * with confirmation, tap one to play from where it starts. `addAction` is a slot (upload lives in
 * another feature).
 */
export function SessionAudioList({
  session,
  editable,
  onSeek,
  addAction,
}: {
  session: SessionDetail;
  editable: boolean;
  onSeek: (ms: number) => void;
  addAction?: ReactNode;
}) {
  const t = useTranslations('sessionAudio');
  const tc = useTranslations('common');
  const reorder = useReorderAssets(session.id);
  const remove = useRemoveAsset(session.id);
  const [confirm, setConfirm] = useState<SessionAsset | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = session.assets.map((a) => a.id);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= ids.length || from === to) return;
    reorder.mutate({ assetIds: arrayMove(ids, from, to), version: session.timelineVersion });
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };

  return (
    <section aria-labelledby="audio-parts" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="audio-parts" className="text-lg font-semibold">
          {t('title', { count: session.assets.length })}
        </h2>
        {addAction}
      </div>
      {session.assets.length > 1 && editable && <p className="text-xs text-muted">{t('hint')}</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol className="flex flex-col gap-2">
            {session.assets.map((asset, index) => (
              <Row key={asset.id} asset={asset} index={index} count={ids.length} editable={editable && !reorder.isPending} onMove={move} onRemove={setConfirm} onSeek={onSeek} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <Dialog open={confirm !== null} onClose={() => setConfirm(null)} title={t('removeTitle')} description={confirm ? t('removeBody', { name: confirm.originalFilename }) : undefined} closeLabel={tc('close')}>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(null)}>
            {tc('cancel')}
          </Button>
          <Button
            variant="danger"
            loading={remove.isPending}
            icon={<Trash2 className="size-4" aria-hidden />}
            onClick={() =>
              confirm &&
              remove.mutate(confirm.id, {
                onSuccess: () => {
                  notify('success', t('removed', { name: confirm.originalFilename }));
                  setConfirm(null);
                },
              })
            }
          >
            {t('remove')}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
