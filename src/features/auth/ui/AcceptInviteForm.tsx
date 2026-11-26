'use client';

import { useMutation } from '@tanstack/react-query';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { api, toApiError, type ApiError } from '@/shared/api';
import { Button, Field, Input, notify } from '@/shared/ui';
import { useHumanCheck } from './HumanCheck';

const PASSWORD_MIN = 12;

/** Creates the invited account (name + password), then sends the person to sign in. */
export function AcceptInviteForm({ token }: { token: string }) {
  const router = useRouter();
  const t = useTranslations('invite');
  const human = useHumanCheck();
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);

  const accept = useMutation<{ email: string }, ApiError>({
    meta: { errorContext: 'invite' },
    mutationFn: async () => {
      const { data, error, response } = await api.POST('/api/v1/auth/invites/{token}/accept', {
        params: { path: { token } },
        body: { displayName, password, client: 'web', captchaToken: human.token },
      });
      if (!data) throw toApiError(response.status, error);
      return data;
    },
    onSuccess: (data) => {
      notify('success', t('created'));
      router.replace(`/sign-in?email=${encodeURIComponent(data.email)}`);
    },
    onError: () => human.reset(),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    accept.mutate();
  };
  const tooShort = password.length > 0 && password.length < PASSWORD_MIN;

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-4">
      <Field label={t('name')}>
        <Input autoComplete="name" required maxLength={120} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      </Field>
      <Field label={t('password')} hint={t('passwordHint', { min: PASSWORD_MIN })} error={tooShort ? t('passwordShort', { min: PASSWORD_MIN }) : undefined}>
        <span className="relative block">
          <Input
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? t('hidePassword') : t('showPassword')}
            className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
          >
            {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </span>
      </Field>
      {human.widget}
      <Button type="submit" size="lg" loading={accept.isPending} disabled={!human.ready || password.length < PASSWORD_MIN || !displayName.trim()} className="mt-2 w-full">
        {t('submit')}
        {!accept.isPending && <ArrowRight className="size-4" aria-hidden />}
      </Button>
    </form>
  );
}
