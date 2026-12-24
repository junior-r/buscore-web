'use client';

import { useTranslations } from 'next-intl';
import { Passkeys } from '@/features/manage-passkeys';
import { PageHeader } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';

/** "Cuenta": the signed-in user's sign-in methods (passkeys). */
export function AccountPage() {
  const t = useTranslations('account');
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
        <Passkeys />
      </div>
    </AppShell>
  );
}
