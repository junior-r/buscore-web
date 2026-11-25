'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { SCHEMATIC_KIND_LABELS, schematicKeys, type SchematicKind } from '@/entities/schematic';
import { api, toApiError } from '@/shared/api';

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
      <select value={kind} onChange={(e) => setKind(e.target.value as SchematicKind)} aria-label="Tipo de diagrama" className="rounded-md border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700">
        {Object.entries(SCHEMATIC_KIND_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <button type="button" disabled={request.isPending} onClick={() => request.mutate()} className="rounded-md border px-2.5 py-1 disabled:opacity-50">
        Generar diagrama
      </button>
      {request.error && <span className="text-xs text-red-600">No se pudo pedir el diagrama.</span>}
    </div>
  );
}
