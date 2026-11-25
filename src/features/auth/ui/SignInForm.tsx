'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { viewerKeys } from '@/entities/viewer';
import { api, toApiError, type ApiError } from '@/shared/api';
import { Button, Field, Input, Notice } from '@/shared/ui';

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
  ACCOUNT_DISABLED: 'Esta cuenta está desactivada.',
  RATE_LIMITED: 'Demasiados intentos. Espera un minuto.',
};

/** Web sign-in: the backend sets HttpOnly session cookies (no tokens in JS). */
export function SignInForm({ next = '/' }: { next?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);

  const signIn = useMutation<void, ApiError>({
    mutationFn: async () => {
      const { error, response } = await api.POST('/api/v1/auth/sign-in', { body: { email, password, client: 'web' } });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: viewerKeys.all });
      router.replace(next.startsWith('/') && !next.startsWith('//') ? next : '/');
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    signIn.mutate();
  };

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-4">
      <Field label="Correo">
        <Input type="email" autoComplete="username" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Contraseña">
        <span className="relative block">
          <Input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-11" />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
          >
            {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </span>
      </Field>
      {signIn.error && <Notice tone="danger">{MESSAGES[signIn.error.code] ?? 'No se pudo iniciar sesión.'}</Notice>}
      <Button type="submit" size="lg" loading={signIn.isPending} className="mt-2 w-full">
        {signIn.isPending ? 'Entrando…' : 'Entrar'}
        {!signIn.isPending && <ArrowRight className="size-4" aria-hidden />}
      </Button>
    </form>
  );
}
