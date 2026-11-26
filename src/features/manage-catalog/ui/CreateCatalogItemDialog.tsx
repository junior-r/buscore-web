'use client';

import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import type { Category, Topic } from '@/entities/category';
import { uuidv7 } from '@/shared/lib';
import { Button, Dialog, Field, Input, notify } from '@/shared/ui';
import { useCreateCategory, useCreateTopic } from '../api/create';

const MAX_NAME = 120;

type Target =
  | { kind: 'category'; parent: Pick<Category, 'id' | 'name'> | null }
  | { kind: 'topic'; category: Pick<Category, 'id' | 'name'> };

/**
 * Name-only creation of a category (top level or inside `parent`) or a topic. Errors (409 name
 * taken, 403 out of scope) come as global toasts by code; the dialog stays open to fix the name.
 */
export function CreateCatalogItemDialog({
  target,
  onClose,
  onCreated,
}: {
  target: Target | null;
  onClose: () => void;
  onCreated: (item: { kind: 'category'; value: Category } | { kind: 'topic'; value: Topic }) => void;
}) {
  const t = useTranslations('catalog');
  const tc = useTranslations('common');
  const [name, setName] = useState('');
  const [key, setKey] = useState(uuidv7);
  const createCategory = useCreateCategory();
  const createTopic = useCreateTopic();
  const pending = createCategory.isPending || createTopic.isPending;

  const close = () => {
    setName('');
    setKey(uuidv7());
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!target || !clean) return;
    try {
      if (target.kind === 'category') {
        const value = await createCategory.mutateAsync({ name: clean, parentId: target.parent?.id ?? null, key });
        notify('success', t('categoryCreated', { name: value.name }));
        close();
        onCreated({ kind: 'category', value });
      } else {
        const value = await createTopic.mutateAsync({ name: clean, categoryId: target.category.id, key });
        notify('success', t('topicCreated', { name: value.name }));
        close();
        onCreated({ kind: 'topic', value });
      }
    } catch {
      // Shown by the global error toast; keep the dialog open. A new key lets a changed name retry.
      setKey(uuidv7());
    }
  };

  const title =
    target?.kind === 'topic' ? t('newTopic') : target?.parent ? t('newSubcategory') : t('newCategory');
  const description =
    target?.kind === 'topic'
      ? t('inCategory', { name: target.category.name })
      : target?.parent
        ? t('inCategory', { name: target.parent.name })
        : t('topLevel');

  return (
    <Dialog open={target !== null} onClose={close} title={title} description={description} closeLabel={tc('close')}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label={t('name')} hint={t('nameHint', { max: MAX_NAME })}>
          <Input autoFocus required maxLength={MAX_NAME} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            {tc('cancel')}
          </Button>
          <Button type="submit" loading={pending} disabled={!name.trim()}>
            {t('create')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export type CatalogTarget = Target;
