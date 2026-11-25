import type { Category } from '../api/catalog.queries';

export interface CategoryOption {
  readonly id: string;
  readonly label: string;
  readonly depth: number;
}

/**
 * Depth-first order (parents before children, siblings by sortOrder then name) with depth for
 * indentation. Categories whose parent is not visible become roots (grants can start mid-tree).
 */
export function categoryOptions(items: readonly Pick<Category, 'id' | 'parentId' | 'name' | 'sortOrder'>[]): CategoryOption[] {
  const ids = new Set(items.map((c) => c.id));
  const children = new Map<string | null, typeof items[number][]>();
  for (const c of items) {
    const parent = c.parentId && ids.has(c.parentId) ? c.parentId : null;
    children.set(parent, [...(children.get(parent) ?? []), c]);
  }
  const out: CategoryOption[] = [];
  const walk = (parent: string | null, depth: number) => {
    const list = [...(children.get(parent) ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));
    for (const c of list) {
      out.push({ id: c.id, label: c.name, depth });
      walk(c.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}
