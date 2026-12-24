'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Fingerprint } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { viewerKeys } from '@/entities/viewer';
import { api, toApiError, type ApiError } from '@/shared/api';
import { getPasskey, isPasskeyCancelled, usePasskeySupport } from '@/shared/lib';
import { Button } from '@/shared/ui';

/**
 * "Entrar con passkey": the browser offers this site's passkeys (Windows Hello, Touch ID, phone
 * screen lock, security key). No email needed; the backend sets the same HttpOnly cookies.
 */
export function PasskeySignIn({ next = '/' }: { next?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations('signIn');
  const supported = usePasskeySupport();

  const signIn = useMutation<boolean, ApiError | Error>({
    meta: { errorContext: 'passkey' },
    mutationFn: async () => {
      const started = await api.POST('/api/v1/auth/passkey/options');
      if (!started.data) throw toApiError(started.response.status, started.error);
      let response;
      try {
        response = await getPasskey(started.data.options);
      } catch (error) {
        if (isPasskeyCancelled(error)) return false;
        throw error;
      }
      const { error, response: res } = await api.POST('/api/v1/auth/passkey', {
        body: { challengeId: started.data.challengeId, response: { ...response }, client: 'web' },
      });
      if (!res.ok) throw toApiError(res.status, error);
      return true;
    },
    onSuccess: async (signedIn) => {
      if (!signedIn) return;
      await queryClient.invalidateQueries({ queryKey: viewerKeys.all });
      router.replace(next.startsWith('/') && !next.startsWith('//') ? next : '/');
    },
  });

  if (!supported) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 text-xs text-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        {t('or')}
        <span className="h-px flex-1 bg-line" />
      </div>
      <Button type="button" variant="secondary" size="lg" className="w-full" loading={signIn.isPending} icon={<Fingerprint className="size-4" aria-hidden />} onClick={() => signIn.mutate()}>
        {t('passkey')}
      </Button>
      <p className="text-center text-xs text-muted">{t('passkeyHint')}</p>
    </div>
  );
}
