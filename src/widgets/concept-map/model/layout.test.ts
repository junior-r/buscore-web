import { describe, expect, it } from 'vitest';
import { layoutConceptMap, NODE_H } from './layout';

const node = (id: string) => ({ id, name: id, kind: 'COMPONENT', definition: '', verified: true, mentions: 1, firstMs: 0 });

describe('concept map layout', () => {
  it('places related concepts left to right and loose ones below, without overlaps', () => {
    const placed = layoutConceptMap({ nodes: ['a', 'b', 'c', 'x', 'y'].map(node), edges: [{ from: 'a', to: 'b', type: 'POWERS' }, { from: 'b', to: 'c', type: 'ENABLES' }] });
    const at = new Map(placed.map((p) => [p.id, p]));
    expect(placed).toHaveLength(5);
    expect(at.get('a')!.x).toBeLessThan(at.get('b')!.x);
    expect(at.get('b')!.x).toBeLessThan(at.get('c')!.x);
    const graphBottom = Math.max(...['a', 'b', 'c'].map((id) => at.get(id)!.y)) + NODE_H;
    expect(at.get('x')!.y).toBeGreaterThan(graphBottom);
    const keys = placed.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('handles a class with no relations at all', () => {
    expect(layoutConceptMap({ nodes: [node('a'), node('b')], edges: [] }).map((p) => p.y)).toEqual([16, 16]);
  });
});
