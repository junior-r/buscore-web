import dagre from '@dagrejs/dagre';
import type { ConceptMap } from '@/entities/schematic';

export const NODE_W = 188;
export const NODE_H = 64;

export interface PlacedNode {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

/**
 * Left-to-right layered layout (dagre). Isolated concepts (no relation in this class) go in a
 * grid under the graph so they never pile up on the origin.
 */
export function layoutConceptMap(map: ConceptMap): PlacedNode[] {
  const linked = new Set(map.edges.flatMap((e) => [e.from, e.to]));
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'LR', nodesep: 28, ranksep: 90, marginx: 16, marginy: 16 });
  g.setDefaultEdgeLabel(() => ({}));
  for (const n of map.nodes) if (linked.has(n.id)) g.setNode(n.id, { width: NODE_W, height: NODE_H });
  for (const e of map.edges) if (g.hasNode(e.from) && g.hasNode(e.to)) g.setEdge(e.from, e.to);
  dagre.layout(g);

  const placed: PlacedNode[] = [];
  let bottom = 0;
  for (const id of g.nodes()) {
    const p = g.node(id) as { x: number; y: number };
    placed.push({ id, x: p.x - NODE_W / 2, y: p.y - NODE_H / 2 });
    bottom = Math.max(bottom, p.y + NODE_H / 2);
  }
  const loose = map.nodes.filter((n) => !linked.has(n.id));
  const columns = Math.max(1, Math.min(4, Math.ceil(Math.sqrt(loose.length))));
  const top = placed.length > 0 ? bottom + 48 : 16;
  loose.forEach((n, i) => placed.push({ id: n.id, x: 16 + (i % columns) * (NODE_W + 24), y: top + Math.floor(i / columns) * (NODE_H + 20) }));
  return placed;
}
