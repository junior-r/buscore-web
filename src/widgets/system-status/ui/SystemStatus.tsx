'use client';

import { useQuery } from '@tanstack/react-query';
import { healthQuery } from '@/entities/system-health';
import { Badge } from '@/shared/ui';

export function SystemStatus() {
  const { data, isPending, isError } = useQuery(healthQuery());
  if (isPending) return <Badge dot pulse>Comprobando servidor…</Badge>;
  if (isError) return <Badge tone="danger" dot>Servidor no disponible</Badge>;
  return (
    <Badge tone="success" dot title={`${data.service} ${data.status}`}>
      Servidor en línea · v{data.version}
    </Badge>
  );
}
