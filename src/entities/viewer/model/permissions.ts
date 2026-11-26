import type { Viewer } from '../api/viewer.queries';

type ViewerAccess = Pick<Viewer, 'roles' | 'permissions' | 'grants'>;

const isGlobal = (v: ViewerAccess) => v.roles.includes('OWNER') || v.roles.includes('ADMIN');

/**
 * Mirrors the backend's CASL rule for content writes (UI hints only; the backend decides):
 * `content:write` from the role, applied everywhere for OWNER/ADMIN, otherwise where an active
 * CONTRIBUTE grant covers the item (ALL, or a category in its ancestor chain).
 */
export function canWriteIn(viewer: ViewerAccess, ancestorIds: readonly string[], now = new Date()): boolean {
  if (!viewer.permissions.includes('content:write')) return false;
  if (isGlobal(viewer)) return true;
  return viewer.grants.some(
    (g) =>
      g.level === 'CONTRIBUTE' &&
      (g.expiresAt === null || new Date(g.expiresAt) > now) &&
      (g.scopeType === 'ALL' || (g.categoryId !== null && ancestorIds.includes(g.categoryId))),
  );
}

/** Top-level categories: OWNER and ADMIN only (decision 8; backend ROOT_CATEGORY_FORBIDDEN). */
export const canCreateRootCategory = (viewer: ViewerAccess): boolean => viewer.permissions.includes('content:write') && isGlobal(viewer);
