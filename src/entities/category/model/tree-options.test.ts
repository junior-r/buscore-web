import { describe, expect, it } from 'vitest';
import { categoryOptions } from './tree-options';

const c = (id: string, parentId: string | null, name: string, sortOrder = 0) => ({ id, parentId, name, sortOrder });

describe('categoryOptions', () => {
  it('orders depth-first with depth, siblings by sortOrder then name', () => {
    const opts = categoryOptions([c('a', null, 'Placas'), c('b', 'a', 'VRM', 1), c('c', 'a', 'Audio', 0), c('d', null, 'Ámbar')]);
    expect(opts.map((o) => [o.label, o.depth])).toEqual([
      ['Ámbar', 0],
      ['Placas', 0],
      ['Audio', 1],
      ['VRM', 1],
    ]);
  });

  it('treats categories with a hidden parent as roots', () => {
    expect(categoryOptions([c('x', 'hidden', 'Potencia')])).toEqual([{ id: 'x', label: 'Potencia', depth: 0 }]);
  });
});
