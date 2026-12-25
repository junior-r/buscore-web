import dagre from '@dagrejs/dagre';
import type { GraphContent } from '../api/schematic.queries';
import type { Glyph } from './glyph';

export type EdgeType = GraphContent['edges'][number]['type'];

/** What the schematic draws: pieces as their glyph (symbol, chip, tag…) and wires. */
export interface LayoutInput {
  readonly nodes: readonly { readonly id: string; readonly label: string; readonly detail: string | null; readonly glyph: Glyph }[];
  readonly edges: readonly { readonly from: string; readonly to: string; readonly type?: EdgeType }[];
  readonly direction: 'LR' | 'TB';
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface PlacedBox extends Rect {
  readonly id: string;
  readonly glyph: Glyph;
  /** Where the glyph itself is drawn (wires end on its sides); the rest of the box is the caption. */
  readonly art: Rect;
  /** Caption: below the symbol (LR), right of it (TB), or inside tags, chips and blocks. */
  readonly caption: 'inside' | 'below' | 'right';
  /** Label wrapped to the caption width (at most 3 lines, the last one cut with "…"). */
  readonly lines: readonly string[];
  readonly detail: string | null;
}

export interface PlacedEdge {
  /** Index in the input edges (stable key, edges may repeat a pair). */
  readonly index: number;
  readonly from: string;
  readonly to: string;
  readonly type: EdgeType | null;
  /** Orthogonal wire ("M x y H … V …"), like a schematic. */
  readonly path: string;
  /** Wire start and end (for junction dots and moving charges). */
  readonly start: readonly [number, number];
  readonly end: readonly [number, number];
}

export interface GraphLayout {
  readonly boxes: readonly PlacedBox[];
  readonly edges: readonly PlacedEdge[];
  /** Wire starts shared by two or more wires: drawn as junction dots. */
  readonly junctions: readonly (readonly [number, number])[];
  readonly direction: 'LR' | 'TB';
  readonly width: number;
  readonly height: number;
}

const CHAR_W = 6.8; // ~12 px sans-serif
const MONO_W = 7.5; // ~12 px semibold mono (net tags)
const LINE_H = 15;
const DETAIL_H = 14;
const MAX_LINES = 3;
const MARGIN = 16;
/** Symbol drawing area (viewBox 64×40 scaled ×1.25). */
const SYMBOL_W = 80;
const SYMBOL_H = 50;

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

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const textW = (s: string) => s.length * CHAR_W;

interface Sized {
  readonly w: number;
  readonly h: number;
  /** Art relative to the box's top-left corner. */
  readonly art: Rect;
  readonly caption: PlacedBox['caption'];
  readonly lines: string[];
}

/** Box and glyph size for one piece (pure: same label → same size). */
export function measure(label: string, detail: string | null, glyph: Glyph, direction: 'LR' | 'TB'): Sized {
  const detailH = detail ? DETAIL_H : 0;
  switch (glyph.kind) {
    case 'part':
    case 'connector': {
      const artW = glyph.kind === 'part' ? SYMBOL_W : 46;
      const artH = glyph.kind === 'part' ? SYMBOL_H : 56;
      if (direction === 'LR') {
        const w = Math.round(clamp(textW(label), artW, 150));
        const lines = wrapLabel(label, Math.floor(w / CHAR_W));
        return { w, h: artH + 4 + lines.length * LINE_H + detailH, art: { x: (w - artW) / 2, y: 0, w: artW, h: artH }, caption: 'below', lines };
      }
      // Top to bottom: the symbol stands up (leads at top and bottom), caption on its right.
      const capW = Math.round(clamp(textW(label), 48, 130));
      const lines = wrapLabel(label, Math.floor(capW / CHAR_W));
      const [aw, ah] = glyph.kind === 'part' ? [SYMBOL_H, SYMBOL_W] : [artW, artH];
      return { w: aw + 8 + capW, h: Math.max(ah, lines.length * LINE_H + detailH), art: { x: 0, y: 0, w: aw, h: ah }, caption: 'right', lines };
    }
    case 'rail':
    case 'signal': {
      // Net tags hold one line (cut with "…"); the tag is the art (wires meet its middle), the value sits under it.
      const w = Math.round(clamp(label.length * MONO_W + 42, 72, 260));
      const lines = wrapLabel(label, Math.floor((w - 42) / MONO_W)).slice(0, 1);
      return { w, h: 28 + detailH, art: { x: 0, y: 0, w, h: 28 }, caption: 'inside', lines };
    }
    case 'ic': {
      // A chip with pin stubs on both sides (8 px each).
      const body = Math.round(clamp(textW(label) + 28, 96, 190));
      const lines = wrapLabel(label, Math.floor((body - 24) / CHAR_W));
      const h = Math.max(56, 22 + lines.length * LINE_H + detailH);
      const w = body + 16;
      return { w, h, art: { x: 0, y: 0, w, h }, caption: 'inside', lines };
    }
    case 'block': {
      const w = Math.round(clamp(textW(label) + 24, 104, 196));
      const lines = wrapLabel(label, Math.floor((w - 24) / CHAR_W));
      const h = 20 + lines.length * LINE_H + detailH;
      return { w, h, art: { x: 0, y: 0, w, h }, caption: 'inside', lines };
    }
  }
}

type Point = readonly [number, number];

/** Out/in ports: right/left side (LR) or bottom/top (TB) of the glyph, at its middle. */
function ports(b: PlacedBox, direction: 'LR' | 'TB'): { out: Point; in: Point } {
  const { art } = b;
  if (direction === 'LR') return { out: [art.x + art.w, art.y + art.h / 2], in: [art.x, art.y + art.h / 2] };
  return { out: [art.x + art.w / 2, art.y + art.h], in: [art.x + art.w / 2, art.y] };
}

const f = (n: number) => n.toFixed(1).replace(/\.0$/, '');

/**
 * Manhattan wire from an out port to an in port: elbow halfway when the target is ahead, else a
 * detour around (back edges) so wires never cross through the pieces they connect.
 */
export function orthogonalWire(a: Point, b: Point, direction: 'LR' | 'TB', detour: number): string {
  if (direction === 'LR') {
    if (b[0] - a[0] >= 16) {
      const mx = (a[0] + b[0]) / 2;
      return `M${f(a[0])} ${f(a[1])} H${f(mx)} V${f(b[1])} H${f(b[0])}`;
    }
    return `M${f(a[0])} ${f(a[1])} H${f(a[0] + 12)} V${f(detour)} H${f(b[0] - 12)} V${f(b[1])} H${f(b[0])}`;
  }
  if (b[1] - a[1] >= 16) {
    const my = (a[1] + b[1]) / 2;
    return `M${f(a[0])} ${f(a[1])} V${f(my)} H${f(b[0])} V${f(b[1])}`;
  }
  return `M${f(a[0])} ${f(a[1])} V${f(a[1] + 12)} H${f(detour)} V${f(b[1] - 12)} H${f(b[0])} V${f(b[1])}`;
}

/**
 * Deterministic layered layout (dagre): same graph → same picture, so a piece stays where the
 * student saw it while a simulation plays. Wires are routed orthogonally between the glyphs'
 * sides. Edges to unknown nodes are ignored.
 */
export function layoutGraph(input: LayoutInput): GraphLayout {
  const g = new dagre.graphlib.Graph({ multigraph: true });
  g.setGraph({ rankdir: input.direction, nodesep: 30, ranksep: 70, edgesep: 14, marginx: MARGIN, marginy: MARGIN });
  g.setDefaultEdgeLabel(() => ({}));
  const sizes = new Map<string, Sized>();
  for (const n of input.nodes) {
    const size = measure(n.label, n.detail, n.glyph, input.direction);
    sizes.set(n.id, size);
    g.setNode(n.id, { width: size.w, height: size.h });
  }
  input.edges.forEach((e, i) => {
    if (g.hasNode(e.from) && g.hasNode(e.to) && e.from !== e.to) g.setEdge(e.from, e.to, {}, String(i));
  });
  dagre.layout(g);

  const boxes = input.nodes.map((n): PlacedBox => {
    const p = g.node(n.id) as { x: number; y: number };
    const s = sizes.get(n.id)!;
    const x = p.x - s.w / 2;
    const y = p.y - s.h / 2;
    return { id: n.id, glyph: n.glyph, x, y, w: s.w, h: s.h, art: { x: x + s.art.x, y: y + s.art.y, w: s.art.w, h: s.art.h }, caption: s.caption, lines: s.lines, detail: n.detail };
  });
  const byId = new Map(boxes.map((b) => [b.id, b]));
  const right = Math.max(0, ...boxes.map((b) => b.x + b.w));
  const bottom = Math.max(0, ...boxes.map((b) => b.y + b.h));
  let detours = 0;
  const edges: PlacedEdge[] = [];
  input.edges.forEach((e, i) => {
    const from = byId.get(e.from);
    const to = byId.get(e.to);
    if (!from || !to || e.from === e.to) return;
    const a = ports(from, input.direction).out;
    const b = ports(to, input.direction).in;
    const back = input.direction === 'LR' ? b[0] - a[0] < 16 : b[1] - a[1] < 16;
    // Back edges run in their own lane past the bottom (LR) or right (TB) edge of the drawing.
    const detour = back ? (input.direction === 'LR' ? bottom : right) + 14 + 10 * detours++ : 0;
    edges.push({ index: i, from: e.from, to: e.to, type: e.type ?? null, path: orthogonalWire(a, b, input.direction, detour), start: a, end: b });
  });
  const starts = new Map<string, { p: Point; n: number }>();
  for (const e of edges) {
    const key = `${f(e.start[0])},${f(e.start[1])}`;
    const cur = starts.get(key);
    starts.set(key, { p: e.start, n: (cur?.n ?? 0) + 1 });
  }
  const junctions = [...starts.values()].filter((s) => s.n > 1).map((s) => s.p);
  const width = Math.ceil(Math.max(right, (g.graph() as { width?: number }).width ?? 0) + MARGIN + (input.direction === 'TB' ? 10 * detours : 0));
  const height = Math.ceil(Math.max(bottom, (g.graph() as { height?: number }).height ?? 0) + MARGIN + (input.direction === 'LR' ? 10 * detours : 0));
  return { boxes, edges, junctions, direction: input.direction, width, height };
}
