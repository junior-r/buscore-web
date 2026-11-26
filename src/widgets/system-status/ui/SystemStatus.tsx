'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { healthQuery } from '@/entities/system-health';
import { Badge } from '@/shared/ui';

export function SystemStatus() {
  const t = useTranslations('status');
  const { data, isPending, isError } = useQuery({ ...healthQuery(), meta: { silent: true } });
  if (isPending) return <Badge dot pulse>{t('checking')}</Badge>;
  if (isError) return <Badge tone="danger" dot>{t('down')}</Badge>;
  return (
    <Badge tone="success" dot title={`${data.service} ${data.status}`}>
      {t('up', { version: data.version })}
    </Badge>
  );
}
