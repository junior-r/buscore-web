import { describe, expect, it } from 'vitest';
import { isActive, visibleNav } from './nav';

describe('app-shell nav', () => {
  it('hides links the viewer has no permission for', () => {
    const hrefs = visibleNav(['study:use']).flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toContain('/study');
    expect(hrefs).not.toContain('/upload');
    expect(hrefs).not.toContain('/admin/ai');
  });

  it('marks nested routes active', () => {
    expect(isActive('/concepts', '/concepts/abc')).toBe(true);
    expect(isActive('/', '/sessions/1')).toBe(true);
    expect(isActive('/', '/concepts')).toBe(false);
  });
});
