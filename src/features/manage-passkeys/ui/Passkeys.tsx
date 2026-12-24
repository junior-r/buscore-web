'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Fingerprint, Plus, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { api, toApiError, type ApiError } from '@/shared/api';
import { createPasskey, defaultPasskeyName, isPasskeyCancelled, usePasskeySupport } from '@/shared/lib';
import { Badge, Button, Card, Dialog, Field, Input, notify, Skeleton } from '@/shared/ui';

type Passkey = { id: string; name: string; synced: boolean; createdAt: string; lastUsedAt: string | null };

const passkeyKeys = { all: ['me', 'passkeys'] as const };

/** The signed-in user's passkeys: add one (password first, then the device prompt), list, remove. */
export function Passkeys() {
  const t = useTranslations('passkeys');
  const tc = useTranslations('common');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const supported = usePasskeySupport();

  const list = useQuery({
    queryKey: passkeyKeys.all,
    queryFn: async ({ signal }) => {
      const { data, error, response } = await api.GET('/api/v1/me/passkeys', { signal });
      if (!data) throw toApiError(response.status, error);
      return data.items as Passkey[];
    },
  });

  const [adding, setAdding] = useState(false);
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirm, setConfirm] = useState<Passkey | null>(null);

  const openAdd = () => {
    setPassword('');
    setName(defaultPasskeyName(navigator.userAgent));
    setAdding(true);
  };

  const add = useMutation<boolean, ApiError | Error>({
    meta: { errorContext: 'passkey' },
    mutationFn: async () => {
      const started = await api.POST('/api/v1/me/passkeys/registration/options', { body: { password } });
      if (!started.data) throw toApiError(started.response.status, started.error);
      let response;
      try {
        response = await createPasskey(started.data.options);
      } catch (error) {
        if (isPasskeyCancelled(error)) return false;
        throw error;
      }
      const { error, response: res } = await api.POST('/api/v1/me/passkeys/registration', {
        body: { challengeId: started.data.challengeId, response: { ...response }, name: name.trim() },
      });
      if (!res.ok) throw toApiError(res.status, error);
      return true;
    },
    onSuccess: (added) => {
      if (!added) return;
      notify('success', t('addedToast'));
      setAdding(false);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: passkeyKeys.all }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await api.DELETE('/api/v1/me/passkeys/{id}', { params: { path: { id } } });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSuccess: () => {
      notify('success', t('removedToast'));
      setConfirm(null);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: passkeyKeys.all }),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (password && name.trim()) add.mutate();
  };

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex max-w-prose flex-col gap-1">
          <h3 className="font-semibold">{t('title')}</h3>
          <p className="text-sm text-muted">{t('description')}</p>
        </div>
        <Button onClick={openAdd} disabled={!supported} icon={<Plus className="size-4" aria-hidden />}>
          {t('add')}
        </Button>
      </div>
      {!supported && <p className="text-sm text-muted">{t('unsupported')}</p>}
      {list.isPending ? (
        <Skeleton className="h-14" />
      ) : list.data && list.data.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {list.data.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3 text-sm">
              <Fingerprint className="size-4 shrink-0 text-accent" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{p.name}</span> {p.synced && <Badge tone="neutral">{t('synced')}</Badge>}
                <span className="block text-xs text-muted">
                  {t('created', { date: new Date(p.createdAt).toLocaleDateString(locale) })} ·{' '}
                  {p.lastUsedAt ? t('lastUsed', { date: new Date(p.lastUsedAt).toLocaleString(locale) }) : t('neverUsed')}
                </span>
              </span>
              <Button variant="ghost" size="sm" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setConfirm(p)}>
                {t('remove')}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t('empty')}</p>
      )}

      <Dialog open={adding} onClose={() => setAdding(false)} title={t('addTitle')} description={t('addBody')} closeLabel={tc('close')}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label={t('password')}>
            <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label={t('name')}>
            <Input value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAdding(false)}>
              {tc('cancel')}
            </Button>
            <Button type="submit" loading={add.isPending} icon={<Fingerprint className="size-4" aria-hidden />}>
              {t('continue')}
            </Button>
          </div>
        </form>
      </Dialog>
      <Dialog open={confirm !== null} onClose={() => setConfirm(null)} title={t('removeTitle')} description={confirm ? t('removeBody', { name: confirm.name }) : undefined} closeLabel={tc('close')}>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(null)}>
            {tc('cancel')}
          </Button>
          <Button variant="danger" loading={remove.isPending} onClick={() => confirm && remove.mutate(confirm.id)}>
            {t('remove')}
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}
