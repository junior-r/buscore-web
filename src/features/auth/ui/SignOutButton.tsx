'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { api } from '@/shared/api';
import { Button } from '@/shared/ui';

export function SignOutButton({ className = '' }: { className?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations('nav');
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
    <Button variant="ghost" size="sm" loading={signOut.isPending} icon={<LogOut className="size-4" aria-hidden />} onClick={() => signOut.mutate()} className={className}>
      {t('signOut')}
    </Button>
  );
}
