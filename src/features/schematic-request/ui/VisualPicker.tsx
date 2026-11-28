'use client';

import { Plus, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CIRCUIT_KINDS, STUDY_KINDS, VisualKindIcon, type VisualKind } from '@/entities/schematic';
import { Button, Dialog, Field, Input } from '@/shared/ui';
import { useRequestVisual } from '../model/use-request-visual';

/**
 * "New visual": every kind as a card with what it shows and a short example, grouped into study
 * visuals and circuit diagrams, plus an optional focus. Reviewers only (the page decides).
 */
export function VisualPicker({ sessionId }: { sessionId: string }) {
  const t = useTranslations('diagrams');
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<VisualKind>('MIND_MAP');
  const [focus, setFocus] = useState('');
  const request = useRequestVisual(sessionId);

  const submit = () =>
    request.mutate(
      { kind, focus },
      {
        onSuccess: () => {
          setOpen(false);
          setFocus('');
        },
      },
    );

  const group = (title: string, kinds: readonly VisualKind[]) => (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-xs font-medium uppercase tracking-[0.08em] text-muted">{title}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {kinds.map((k) => {
          const selected = k === kind;
          return (
            <label
              key={k}
              className={`step flex cursor-pointer gap-3 rounded-xl border p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${selected ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'}`}
            >
              <input type="radio" name="visual-kind" value={k} checked={selected} onChange={() => setKind(k)} className="sr-only" />
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${selected ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-accent-strong'}`}>
                <VisualKindIcon kind={k} />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="font-medium leading-snug">{t(`kind.${k}`)}</span>
                <span className="text-xs text-muted">{t(`help.${k}.what`)}</span>
                <span className="text-xs">
                  <span className="text-muted">{t('example')}: </span>
                  <span className="font-mono text-[11px]">{t(`help.${k}.example`)}</span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <>
      <Button variant="soft" icon={<Plus className="size-4" aria-hidden />} onClick={() => setOpen(true)}>
        {t('newVisual')}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('pickerTitle')} description={t('pickerDescription')} closeLabel={t('close')} wide>
        <form
          className="flex max-h-[70dvh] flex-col gap-5 overflow-y-auto"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {group(t('groupStudy'), STUDY_KINDS)}
          {group(t('groupCircuit'), CIRCUIT_KINDS)}
          <Field label={t('focusLabel')}>
            <Input value={focus} maxLength={160} onChange={(e) => setFocus(e.target.value)} placeholder={t('focusPlaceholder')} />
          </Field>
          <div className="sticky bottom-0 -mx-1 flex justify-end bg-surface px-1 pt-2">
            <Button type="submit" loading={request.isPending} icon={<Sparkles className="size-4" aria-hidden />}>
              {t('generate')} · {t(`kind.${kind}`)}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
