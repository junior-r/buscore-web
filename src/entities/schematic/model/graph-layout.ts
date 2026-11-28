import dagre from '@dagrejs/dagre';

/** What the interactive diagram draws: boxes (with an optional second line) and arrows. */
export interface LayoutInput {
  readonly nodes: readonly { readonly id: string; readonly label: string; readonly detail: string | null }[];
  readonly edges: readonly { readonly from: string; readonly to: string }[];
  readonly direction: 'LR' | 'TB';
}

export interface PlacedBox {
  readonly id: string;
  /** Top-left corner. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Label wrapped to the box width (at most 3 lines, the last one cut with "…"). */
  readonly lines: readonly string[];
  readonly detail: string | null;
}

export interface PlacedEdge {
  /** Index in the input edges (stable key, edges may repeat a pair). */
  readonly index: number;
  readonly from: string;
  readonly to: string;
  /** SVG path ("M x y L …") following dagre's route. */
  readonly path: string;
}

export interface GraphLayout {
  readonly boxes: readonly PlacedBox[];
  readonly edges: readonly PlacedEdge[];
  readonly width: number;
  readonly height: number;
}

const MIN_W = 104;
const MAX_W = 196;
const CHAR_W = 6.8; // ~12 px sans-serif
const LINE_H = 15;
const PAD_X = 12;
const PAD_Y = 10;
const DETAIL_H = 14;
const MAX_LINES = 3;
const MARGIN = 12;

/** Greedy word wrap by character count; long words are cut. */
export function wrapLabel(label: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of label.trim().split(/\s+/)) {
    const piece = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
    if (!line) line = piece;
    else if (line.length + 1 + piece.length <= maxChars) line = `${line} ${piece}`;
    else {
      lines.push(line);
      line = piece;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= MAX_LINES) return lines;
  const kept = lines.slice(0, MAX_LINES);
  const last = kept[MAX_LINES - 1]!;
  kept[MAX_LINES - 1] = last.length >= maxChars ? `${last.slice(0, maxChars - 1).trimEnd()}…` : `${last}…`;
  return kept;
}

function boxSize(label: string, detail: string | null): { w: number; lines: string[]; h: number } {
  const w = Math.round(Math.min(MAX_W, Math.max(MIN_W, label.length * CHAR_W + 2 * PAD_X)));
  const lines = wrapLabel(label, Math.max(6, Math.floor((w - 2 * PAD_X) / CHAR_W)));
  return { w, lines, h: 2 * PAD_Y + lines.length * LINE_H + (detail ? DETAIL_H : 0) };
}

/**
 * Deterministic layered layout (dagre): same graph → same picture, so a node stays where the
 * student saw it while a simulation plays. Edges to unknown nodes are ignored.
 */
export function layoutGraph(input: LayoutInput): GraphLayout {
  const g = new dagre.graphlib.Graph({ multigraph: true });
  g.setGraph({ rankdir: input.direction, nodesep: 22, ranksep: 46, edgesep: 12, marginx: MARGIN, marginy: MARGIN });
  g.setDefaultEdgeLabel(() => ({}));
  const sizes = new Map<string, ReturnType<typeof boxSize>>();
  for (const n of input.nodes) {
    const size = boxSize(n.label, n.detail);
    sizes.set(n.id, size);
    g.setNode(n.id, { width: size.w, height: size.h });
  }
  input.edges.forEach((e, i) => {
    if (g.hasNode(e.from) && g.hasNode(e.to) && e.from !== e.to) g.setEdge(e.from, e.to, {}, String(i));
  });
  dagre.layout(g);

  const boxes = input.nodes.map((n): PlacedBox => {
    const p = g.node(n.id) as { x: number; y: number };
    const size = sizes.get(n.id)!;
    return { id: n.id, x: p.x - size.w / 2, y: p.y - size.h / 2, w: size.w, h: size.h, lines: size.lines, detail: n.detail };
  });
  const edges: PlacedEdge[] = [];
  input.edges.forEach((e, i) => {
    const routed = g.edge(e.from, e.to, String(i)) as { points?: { x: number; y: number }[] } | undefined;
    const points = routed?.points;
    if (!points || points.length < 2) return;
    edges.push({ index: i, from: e.from, to: e.to, path: points.map((p, k) => `${k === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') });
  });
  const graph = g.graph() as { width?: number; height?: number };
  const width = Math.max(graph.width ?? 0, ...boxes.map((b) => b.x + b.w + MARGIN));
  const height = Math.max(graph.height ?? 0, ...boxes.map((b) => b.y + b.h + MARGIN));
  return { boxes, edges, width: Math.ceil(width), height: Math.ceil(height) };
}
