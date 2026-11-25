import { describe, expect, it } from 'vitest';
import { needsCsrf, readCookie } from './session';

describe('session helpers', () => {
  it('reads one cookie from a cookie header', () => {
    expect(readCookie('buscore_csrf', 'a=1; buscore_csrf=tok%2Den; b=2')).toBe('tok-en');
    expect(readCookie('missing', 'a=1')).toBeUndefined();
  });

  it('only mutations carry the CSRF header', () => {
    expect(needsCsrf('get')).toBe(false);
    expect(needsCsrf('POST')).toBe(true);
    expect(needsCsrf('DELETE')).toBe(true);
  });
});
