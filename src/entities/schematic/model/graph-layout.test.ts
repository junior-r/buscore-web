import { describe, expect, it } from 'vitest';
import { layoutGraph, wrapLabel } from './graph-layout';

describe('wrapLabel', () => {
  it('wraps by words and cuts long words and extra lines', () => {
    expect(wrapLabel('Controlador del VRM', 12)).toEqual(['Controlador', 'del VRM']);
    expect(wrapLabel('Supercalifragilistico', 8)).toEqual(['Superca…']);
    expect(wrapLabel('a b c d e f g h', 3)).toEqual(['a b', 'c d', 'e…']);
  });
});

describe('layoutGraph', () => {
  const input = {
    nodes: [
      { id: 'b_plus', label: 'B+', detail: '19 V' },
      { id: 'vrm', label: 'VRM', detail: null },
      { id: 'vcore', label: 'VCORE', detail: '1.2 V' },
    ],
    edges: [
      { from: 'b_plus', to: 'vrm' },
      { from: 'vrm', to: 'vcore' },
      { from: 'vrm', to: 'ghost' },
    ],
    direction: 'TB' as const,
  };

  it('places every node once inside the canvas and routes known edges only', () => {
    const l = layoutGraph(input);
    expect(l.boxes.map((b) => b.id)).toEqual(['b_plus', 'vrm', 'vcore']);
    for (const b of l.boxes) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(l.width);
      expect(b.y + b.h).toBeLessThanOrEqual(l.height);
    }
    expect(l.edges.map((e) => e.index)).toEqual([0, 1]);
    expect(l.edges[0]!.path).toMatch(/^M[\d.]+ [\d.]+( L[\d.]+ [\d.]+)+$/);
  });

  it('is deterministic and top-down for power trees', () => {
    const a = layoutGraph(input);
    expect(layoutGraph(input)).toEqual(a);
    const [top, mid, bottom] = a.boxes;
    expect(top!.y).toBeLessThan(mid!.y);
    expect(mid!.y).toBeLessThan(bottom!.y);
  });

  it('makes room for the detail line', () => {
    const l = layoutGraph(input);
    expect(l.boxes[0]!.h).toBeGreaterThan(l.boxes[1]!.h);
  });
});
