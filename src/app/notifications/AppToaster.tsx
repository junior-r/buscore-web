'use client';

import { useTranslations } from 'next-intl';
import { Toaster } from '@/shared/ui';

export function AppToaster() {
  const t = useTranslations('common');
  return <Toaster closeLabel={t('dismiss')} regionLabel={t('notifications')} />;
}
