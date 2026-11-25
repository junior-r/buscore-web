'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { viewerKeys } from '@/entities/viewer';
import { api, toApiError, type ApiError } from '@/shared/api';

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
    <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Correo
        <input
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Contraseña
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
        />
      </label>
      {signIn.error && (
        <p role="alert" className="text-sm text-red-600">
          {MESSAGES[signIn.error.code] ?? 'No se pudo iniciar sesión.'}
        </p>
      )}
      <button
        type="submit"
        disabled={signIn.isPending}
        className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {signIn.isPending ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}
