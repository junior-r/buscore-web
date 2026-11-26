'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { deployTokenKeys, deployTokensQuery, type CreatedDeployToken, type DeployToken } from '@/entities/deploy-token';
import { api, toApiError } from '@/shared/api';
import { uuidv7 } from '@/shared/lib';
import { Badge, Button, Card, Dialog, Field, Input, Notice, notify } from '@/shared/ui';

function TokenRow({ token, onRevoke }: { token: DeployToken; onRevoke: (t: DeployToken) => void }) {
  const t = useTranslations('deployTokens');
  const locale = useLocale();
  const revoked = token.revokedAt !== null;
  return (
    <li className={`flex flex-wrap items-center gap-3 rounded-lg border border-line p-3 text-sm ${revoked ? 'opacity-60' : ''}`}>
      <KeyRound className="size-4 shrink-0 text-muted" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="font-medium">{token.name}</span>{' '}
        <code className="font-mono text-xs text-muted">{token.prefix}…</code>
        <span className="block text-xs text-muted">
          {t('created', { date: new Date(token.createdAt).toLocaleDateString(locale) })} ·{' '}
          {token.lastUsedAt ? t('lastUsed', { date: new Date(token.lastUsedAt).toLocaleString(locale) }) : t('neverUsed')}
        </span>
      </span>
      {revoked ? (
        <Badge tone="neutral">{t('revoked')}</Badge>
      ) : (
        <Button variant="ghost" size="sm" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => onRevoke(token)}>
          {t('revoke')}
        </Button>
      )}
    </li>
  );
}

/** The new token, shown once with a copy button and where to paste it. */
function NewToken({ created, onDone }: { created: CreatedDeployToken; onDone: () => void }) {
  const t = useTranslations('deployTokens');
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <Notice tone="warn">{t('onceWarning')}</Notice>
      <div className="flex items-center gap-2 rounded-lg bg-surface-2 p-2 pl-3">
        <code className="min-w-0 flex-1 break-all font-mono text-xs">{created.token}</code>
        <Button
          variant={copied ? 'soft' : 'secondary'}
          size="sm"
          icon={copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          onClick={() => void navigator.clipboard?.writeText(created.token).then(() => setCopied(true))}
        >
          {copied ? t('copied') : t('copy')}
        </Button>
      </div>
      <p className="text-xs text-muted">{t('whereToPaste')}</p>
      <div className="flex justify-end">
        <Button onClick={onDone}>{t('done')}</Button>
      </div>
    </div>
  );
}

/** Owner: CI deploy tokens (scope apk:publish) used by the Android release workflow. */
export function DeployTokens() {
  const t = useTranslations('deployTokens');
  const tc = useTranslations('common');
  const queryClient = useQueryClient();
  const tokens = useQuery(deployTokensQuery(true));
  const [name, setName] = useState('github-actions buscore-mobile');
  const [created, setCreated] = useState<CreatedDeployToken | null>(null);
  const [confirm, setConfirm] = useState<DeployToken | null>(null);
  const [key, setKey] = useState(uuidv7);

  const create = useMutation({
    mutationFn: async () => {
      const { data, error, response } = await api.POST('/api/v1/admin/deploy-tokens', { body: { name: name.trim(), scopes: ['apk:publish'] }, headers: { 'Idempotency-Key': key } });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    onSuccess: (data) => {
      setCreated(data);
      setKey(uuidv7());
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: deployTokenKeys.all }),
  });
  const revoke = useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await api.DELETE('/api/v1/admin/deploy-tokens/{id}', { params: { path: { id } } });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSuccess: () => {
      notify('success', t('revokedToast'));
      setConfirm(null);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: deployTokenKeys.all }),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) create.mutate();
  };

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{t('title')}</h3>
        <p className="text-sm text-muted">{t('description')}</p>
      </div>
      {created ? (
        <NewToken created={created} onDone={() => setCreated(null)} />
      ) : (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <Field label={t('name')}>
              <Input value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} />
            </Field>
          </div>
          <Button type="submit" loading={create.isPending} icon={<Plus className="size-4" aria-hidden />}>
            {t('create')}
          </Button>
        </form>
      )}
      {tokens.data && tokens.data.length > 0 && (
        <ul className="flex flex-col gap-2">
          {tokens.data.map((token) => (
            <TokenRow key={token.id} token={token} onRevoke={setConfirm} />
          ))}
        </ul>
      )}
      <Dialog open={confirm !== null} onClose={() => setConfirm(null)} title={t('revokeTitle')} description={confirm ? t('revokeBody', { name: confirm.name }) : undefined} closeLabel={tc('close')}>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(null)}>
            {tc('cancel')}
          </Button>
          <Button variant="danger" loading={revoke.isPending} onClick={() => confirm && revoke.mutate(confirm.id)}>
            {t('revoke')}
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}
