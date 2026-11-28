'use client';

import '@xyflow/react/dist/style.css';
import { useQuery } from '@tanstack/react-query';
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import { Play, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { conceptMapQuery, type ConceptMap } from '@/entities/schematic';
import { useDescribeError } from '@/shared/i18n';
import { formatClock, requestSeek } from '@/shared/lib';
import { Badge, EmptyState, Notice, Skeleton } from '@/shared/ui';
import { layoutConceptMap, NODE_H, NODE_W } from '../model/layout';

type ConceptNode = Node<{ concept: ConceptMap['nodes'][number]; selected: boolean }, 'concept'>;

function ConceptCard({ data }: NodeProps<ConceptNode>) {
  const c = data.concept;
  return (
    <div
      style={{ width: NODE_W, height: NODE_H }}
      className={`flex flex-col justify-center gap-0.5 rounded-xl border bg-surface px-3 shadow-card ${data.selected ? 'border-accent ring-2 ring-accent/30' : c.verified ? 'border-line-strong' : 'border-dashed border-warn'}`}
    >
      <Handle type="target" position={Position.Left} className="!size-1.5 !border-0 !bg-muted" />
      <span className="truncate text-sm font-semibold">{c.name}</span>
      <span className="truncate text-[11px] uppercase tracking-[0.06em] text-muted">{c.kind.toLowerCase().replace(/_/g, ' ')}</span>
      <Handle type="source" position={Position.Right} className="!size-1.5 !border-0 !bg-muted" />
    </div>
  );
}

const nodeTypes = { concept: ConceptCard };

/**
 * Interactive concept map of a class (from the knowledge graph, no AI call): drag, zoom, tap a
 * concept to read its definition and jump to where the class first explains it.
 */
export function ConceptMapView({ sessionId }: { sessionId: string }) {
  const t = useTranslations('diagrams');
  const describe = useDescribeError();
  const map = useQuery(conceptMapQuery(sessionId));
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { nodes, edges } = useMemo(() => {
    const data = map.data;
    if (!data) return { nodes: [] as ConceptNode[], edges: [] as Edge[] };
    const byId = new Map(data.nodes.map((n) => [n.id, n]));
    const nodes: ConceptNode[] = layoutConceptMap(data).map((p) => ({
      id: p.id,
      type: 'concept',
      position: { x: p.x, y: p.y },
      data: { concept: byId.get(p.id)!, selected: p.id === selectedId },
    }));
    const edges: Edge[] = data.edges.map((e, i) => ({
      id: `${e.from}-${e.to}-${e.type}-${i}`,
      source: e.from,
      target: e.to,
      label: t(`conceptMap.relation.${e.type}` as 'conceptMap.relation.POWERS'),
      type: 'smoothstep',
      animated: e.type === 'POWERS',
      markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
      style: { stroke: 'var(--muted)', strokeWidth: e.type === 'POWERS' ? 2 : 1.4 },
      labelStyle: { fill: 'var(--ink)', fontSize: 11 },
      labelBgStyle: { fill: 'var(--surface)' },
    }));
    return { nodes, edges };
  }, [map.data, selectedId, t]);

  if (map.isPending) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (map.isError) return <Notice tone="danger">{describe(map.error)}</Notice>;
  if (map.data.nodes.length === 0)
    return (
      <EmptyState icon={<Share2 />} title={t('conceptMap.emptyTitle')}>
        {t('conceptMap.emptyBody')}
      </EmptyState>
    );

  const selected = map.data.nodes.find((n) => n.id === selectedId) ?? null;
  return (
    <div className="flex flex-col gap-3">
      <div className="h-[min(65dvh,34rem)] overflow-hidden rounded-xl border border-line bg-surface-2">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.2}
          maxZoom={2.5}
          nodesConnectable={false}
          onNodeClick={(_, n) => setSelectedId((id) => (id === n.id ? null : n.id))}
          onPaneClick={() => setSelectedId(null)}
          proOptions={{ hideAttribution: true }}
          colorMode="system"
        >
          <Background gap={22} size={1} color="var(--line)" />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>
      {selected && (
        <div role="region" aria-live="polite" className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{selected.name}</h3>
            {!selected.verified && <Badge tone="warn">{t('conceptMap.unverified')}</Badge>}
            <span className="text-xs text-muted">{t('conceptMap.mentions', { count: selected.mentions })}</span>
          </div>
          <p className="text-sm">{selected.definition}</p>
          {selected.firstMs !== null && (
            <button type="button" onClick={() => requestSeek(selected.firstMs!)} className="step inline-flex items-center gap-2 self-start rounded-full bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent-strong hover:bg-accent hover:text-accent-ink">
              <Play className="size-3.5" aria-hidden /> {t('conceptMap.firstAt', { time: formatClock(selected.firstMs) })}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
