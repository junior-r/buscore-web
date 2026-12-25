import { describe, expect, it } from 'vitest';
import { buildBoard, clampToBoard, magnify, pointAlong, polylineLength, turn } from './board';
import { layoutGraph } from './graph-layout';

const layout = layoutGraph({
  nodes: [
    { id: 'b_plus', label: 'B+', detail: '19 V', glyph: { kind: 'rail' } },
    {
      id: 'q1',
      label: 'Q1',
      detail: null,
      glyph: { kind: 'part', symbol: 'MOSFET_N' },
    },
    {
      id: 'l1',
      label: 'L1',
      detail: null,
      glyph: { kind: 'part', symbol: 'INDUCTOR' },
    },
  ],
  edges: [
    { from: 'b_plus', to: 'q1', type: 'POWERS' },
    { from: 'q1', to: 'l1', type: 'SIGNAL' },
  ],
  direction: 'LR',
});
const pkgs = {
  b_plus: 'TEST_POINT',
  q1: 'TO_252',
  l1: 'POWER_INDUCTOR',
} as const;

describe('buildBoard', () => {
  const board = buildBoard(layout, (id) => pkgs[id as keyof typeof pkgs]);

  it('keeps the schematic order left to right and fits every part on the board', () => {
    const [rail, q1, l1] = board.parts;
    expect(rail!.x).toBeLessThan(q1!.x);
    expect(q1!.x).toBeLessThan(l1!.x);
    for (const p of board.parts) {
      expect(Math.abs(p.x)).toBeLessThan(board.width / 2);
      expect(Math.abs(p.z)).toBeLessThan(board.depth / 2);
    }
  });

  it('routes each wire as orthogonal copper between real pads, wider for power', () => {
    expect(board.traces).toHaveLength(2);
    const [power, signal] = board.traces;
    expect(power!.width).toBeGreaterThan(signal!.width);
    for (const t of board.traces) {
      for (let i = 1; i < t.points.length; i++) {
        const [a, b] = [t.points[i - 1]!, t.points[i]!];
        expect(a[0] === b[0] || a[1] === b[1]).toBe(true);
      }
    }
    const q1 = board.parts[1]!;
    expect(q1.pads).toContainEqual(power!.points.at(-1));
  });
});

describe('moving and turning pieces', () => {
  it('moves a piece and its traces follow it to the new pads', () => {
    const moved = buildBoard(layout, (id) => pkgs[id as keyof typeof pkgs], new Map([['l1', { x: 0, z: 20, rot: 0 }]]));
    const l1 = moved.parts[2]!;
    expect([l1.x, l1.z]).toEqual([0, 20]);
    expect(l1.pads).toContainEqual(moved.traces[1]!.points.at(-1));
  });

  it('turns the pads with the part (a quarter turn swaps x and z)', () => {
    const turned = buildBoard(layout, (id) => pkgs[id as keyof typeof pkgs], new Map([['l1', { x: 0, z: 0, rot: 1 }]]));
    const straight = buildBoard(layout, (id) => pkgs[id as keyof typeof pkgs], new Map([['l1', { x: 0, z: 0, rot: 0 }]]));
    expect(turned.parts[2]!.rot).toBe(1);
    const [a, b] = [straight.parts[2]!.pads[0]!, turned.parts[2]!.pads[0]!];
    expect(Math.hypot(...b)).toBeCloseTo(Math.hypot(...a));
    expect(b).not.toEqual(a);
  });

  it('turn() matches three.js rotation.y and clampToBoard keeps pieces on the board', () => {
    expect(turn(1, 0, 1)).toEqual([0, -1]);
    expect(turn(1, 0, 2)).toEqual([-1, 0]);
    expect(turn(0, 1, 1)).toEqual([1, 0]);
    expect(clampToBoard({ width: 40, depth: 20 }, 100, -100)).toEqual([17, -7]);
  });
});

describe('helpers', () => {
  it('magnifies tiny packages only', () => {
    expect(magnify('CHIP_RESISTOR')).toBeGreaterThan(3);
    expect(magnify('MODULE')).toBe(1);
  });

  it('walks a polyline by distance', () => {
    const line = [
      [0, 0],
      [10, 0],
      [10, 10],
    ] as const;
    expect(polylineLength(line)).toBe(20);
    expect(pointAlong(line, 15)).toEqual([10, 5]);
    expect(pointAlong(line, 99)).toEqual([10, 10]);
  });
});
