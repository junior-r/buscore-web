'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { SCHEMATIC_KIND_LABELS, schematicKeys, type SchematicKind } from '@/entities/schematic';
import { api, toApiError } from '@/shared/api';
import { Button, Select } from '@/shared/ui';
import { Sparkles } from 'lucide-react';

/** Owner/admin: ask the AI gateway for a diagram of this session (generated in the background). */
export function RequestSchematic({ sessionId }: { sessionId: string }) {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<SchematicKind>('POWER_TREE');
  const request = useMutation({
    mutationFn: async () => {
      const { error, response } = await api.POST('/api/v1/sessions/{id}/schematics', { params: { path: { id: sessionId } }, body: { kind } });
      if (!response.ok) throw toApiError(response.status, error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: schematicKeys.bySession(sessionId) }),
  });
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Select value={kind} onChange={(e) => setKind(e.target.value as SchematicKind)} aria-label="Tipo de diagrama" className="min-w-44">
        {Object.entries(SCHEMATIC_KIND_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <Button variant="soft" loading={request.isPending} icon={<Sparkles className="size-4" aria-hidden />} onClick={() => request.mutate()}>
        Generar diagrama
      </Button>
      {request.error && <span className="text-xs text-danger">No se pudo pedir el diagrama.</span>}
    </div>
  );
}
