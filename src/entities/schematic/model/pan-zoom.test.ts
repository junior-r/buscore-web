import { describe, expect, it } from 'vitest';
import { fitView, MAX_SCALE, pinch, zoomAt } from './pan-zoom';

describe('pan/zoom', () => {
  it('keeps the point under the cursor fixed while zooming', () => {
    const v = zoomAt({ x: 0, y: 0, scale: 1 }, 2, 100, 50);
    expect(v).toEqual({ scale: 2, x: -100, y: -50 });
    // The content point that was at (100, 50) is still drawn there: 100 = x + 100 * scale.
    expect(v.x + 100 * v.scale).toBe(100);
  });

  it('clamps the scale', () => {
    expect(zoomAt({ x: 0, y: 0, scale: 7 }, 10, 0, 0).scale).toBe(MAX_SCALE);
  });

  it('fits big content and centers it; small content is not blown up past 150 %', () => {
    const big = fitView(2000, 1000, 1000, 800, 0);
    expect(big.scale).toBe(0.5);
    expect(big.y).toBe(150);
    expect(fitView(100, 100, 1000, 800).scale).toBe(1.5);
  });

  it('measures a pinch', () => {
    expect(pinch({ x: 0, y: 0 }, { x: 6, y: 8 })).toEqual({ distance: 10, cx: 3, cy: 4 });
  });
});
