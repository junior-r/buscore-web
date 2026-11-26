'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { viewerKeys } from '@/entities/viewer';
import { api, toApiError, type ApiError } from '@/shared/api';
import { Button, Field, Input } from '@/shared/ui';
import { useHumanCheck } from './HumanCheck';

/** Web sign-in: the backend sets HttpOnly session cookies (no tokens in JS). */
export function SignInForm({ next = '/', email: initialEmail = '' }: { next?: string; email?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const t = useTranslations('signIn');
  const human = useHumanCheck();

  // Errors go to the global toast (with the sign-in wording) and the form stays as typed.
  const signIn = useMutation<void, ApiError>({
    meta: { errorContext: 'signIn' },
    mutationFn: async () => {
      const { error, response } = await api.POST('/api/v1/auth/sign-in', { body: { email, password, client: 'web', captchaToken: human.token } });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: viewerKeys.all });
      router.replace(next.startsWith('/') && !next.startsWith('//') ? next : '/');
    },
    onError: () => human.reset(),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    signIn.mutate();
  };

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-4">
      <Field label={t('email')}>
        <Input type="email" autoComplete="username" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={t('password')}>
        <span className="relative block">
          <Input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-11" />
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
      <Button type="submit" size="lg" loading={signIn.isPending} disabled={!human.ready} className="mt-2 w-full">
        {signIn.isPending ? t('submitting') : t('submit')}
        {!signIn.isPending && <ArrowRight className="size-4" aria-hidden />}
      </Button>
    </form>
  );
}
