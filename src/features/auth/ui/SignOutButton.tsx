'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api } from '@/shared/api';

export function SignOutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const signOut = useMutation({
    mutationFn: async () => {
      await api.POST('/api/v1/auth/sign-out', { body: {} });
    },
    onSettled: () => {
      queryClient.clear();
      router.replace('/sign-in');
    },
  });
  return (
    <button type="button" onClick={() => signOut.mutate()} className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
      Salir
    </button>
  );
}
