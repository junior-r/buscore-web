import { describe, expect, it } from 'vitest';
import { canCreateRootCategory, canWriteIn } from './permissions';

const viewer = (roles: ('OWNER' | 'ADMIN' | 'STUDENT')[], grants: Parameters<typeof canWriteIn>[0]['grants'] = [], write = true) => ({
  roles,
  permissions: write ? (['content:read', 'content:write'] as const).slice() : (['content:read'] as const).slice(),
  grants,
});

describe('viewer permissions', () => {
  it('owner and admin write everywhere and create top-level categories', () => {
    expect(canWriteIn(viewer(['ADMIN']), ['x'])).toBe(true);
    expect(canCreateRootCategory(viewer(['OWNER']))).toBe(true);
  });

  it('a contributor writes inside the granted subtree only and never at the root', () => {
    const v = viewer(['STUDENT'], [{ scopeType: 'CATEGORY', categoryId: 'c1', level: 'CONTRIBUTE', expiresAt: null }]);
    expect(canWriteIn(v, ['c1', 'c2'])).toBe(true);
    expect(canWriteIn(v, ['c9'])).toBe(false);
    expect(canCreateRootCategory(v)).toBe(false);
  });

  it('ignores read/study grants, expired grants and missing content:write', () => {
    const past = '2020-01-01T00:00:00Z';
    expect(canWriteIn(viewer(['STUDENT'], [{ scopeType: 'ALL', categoryId: null, level: 'STUDY', expiresAt: null }]), ['c1'])).toBe(false);
    expect(canWriteIn(viewer(['STUDENT'], [{ scopeType: 'ALL', categoryId: null, level: 'CONTRIBUTE', expiresAt: past }]), ['c1'])).toBe(false);
    expect(canWriteIn(viewer(['OWNER'], [], false), ['c1'])).toBe(false);
  });
});
