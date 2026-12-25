import { describe, expect, it } from 'vitest';
import { glyphOf, symbolOf } from './glyph';
import { layoutGraph, orthogonalWire, wrapLabel } from './graph-layout';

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
      { id: 'b_plus', label: 'B+', detail: '19 V', glyph: { kind: 'rail' as const } },
      { id: 'vrm', label: 'VRM', detail: null, glyph: { kind: 'rail' as const } },
      { id: 'vcore', label: 'VCORE', detail: '1.2 V', glyph: { kind: 'rail' as const } },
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
    // Wires are orthogonal: only horizontal and vertical moves.
    expect(l.edges[0]!.path).toMatch(/^M[\d.]+ [\d.]+( [HV][\d.]+)+$/);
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

describe('orthogonal wires', () => {
  it('bends halfway when the target is ahead and detours around back edges', () => {
    expect(orthogonalWire([0, 10], [100, 50], 'LR', 0)).toBe('M0 10 H50 V50 H100');
    expect(orthogonalWire([100, 10], [0, 10], 'LR', 200)).toBe('M100 10 H112 V200 H-12 V10 H0');
    expect(orthogonalWire([10, 0], [50, 100], 'TB', 0)).toBe('M10 0 V50 H50 V100');
  });

  it('marks a junction where two wires leave the same port', () => {
    const l = layoutGraph({
      nodes: [
        { id: 'a', label: 'PWM', detail: null, glyph: { kind: 'ic' } },
        { id: 'b', label: 'Q1', detail: null, glyph: { kind: 'part', symbol: 'MOSFET_N' } },
        { id: 'c', label: 'Q2', detail: null, glyph: { kind: 'part', symbol: 'MOSFET_N' } },
      ],
      edges: [
        { from: 'a', to: 'b', type: 'SIGNAL' },
        { from: 'a', to: 'c', type: 'SIGNAL' },
      ],
      direction: 'LR',
    });
    expect(l.junctions).toHaveLength(1);
    expect(l.edges[0]!.type).toBe('SIGNAL');
    // A symbol's caption sits under the symbol in left-to-right drawings.
    expect(l.boxes[1]!.caption).toBe('below');
  });
});

describe('glyphOf', () => {
  it('draws parts as symbols, ICs as chips and nets as tags', () => {
    expect(glyphOf({ type: 'COMPONENT', symbol: 'RESISTOR' })).toEqual({ kind: 'part', symbol: 'RESISTOR' });
    expect(glyphOf({ type: 'COMPONENT', symbol: 'IC' })).toEqual({ kind: 'ic' });
    expect(glyphOf({ type: 'RAIL', symbol: null })).toEqual({ kind: 'rail' });
    expect(glyphOf({ type: 'SIGNAL' })).toEqual({ kind: 'signal' });
    expect(glyphOf({ type: 'STAGE', symbol: null })).toEqual({ kind: 'block' });
    expect(glyphOf({ type: 'COMPONENT', symbol: null })).toEqual({ kind: 'part', symbol: 'OTHER' });
  });
});

describe('symbolOf', () => {
  it('guesses the symbol of an old component from its name, never for rails or explicit symbols', () => {
    expect(symbolOf({ type: 'COMPONENT', label: 'MOSFET lado alto' })).toBe('MOSFET_N');
    expect(symbolOf({ type: 'COMPONENT', label: 'Bobina de salida' })).toBe('INDUCTOR');
    expect(symbolOf({ type: 'COMPONENT', label: 'Capacitores de salida' })).toBe('CAPACITOR');
    expect(symbolOf({ type: 'COMPONENT', label: 'CPU' })).toBeNull();
    expect(symbolOf({ type: 'RAIL', label: 'Línea de diodos' })).toBeNull();
    expect(symbolOf({ type: 'COMPONENT', symbol: 'RESISTOR', label: 'MOSFET' })).toBe('RESISTOR');
  });
});
