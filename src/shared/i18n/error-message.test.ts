import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/api';
import { errorCode, errorMessageKey } from './error-message';
import es from './messages/es.json';

const has = (key: string) => key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], es.errors) !== undefined;

describe('errorMessageKey', () => {
  it('maps by code, with screen-specific wording first', () => {
    expect(errorMessageKey(new ApiError(413, 'FILE_TOO_LARGE'), has, 'upload')).toBe('upload.FILE_TOO_LARGE');
    expect(errorMessageKey(new ApiError(413, 'FILE_TOO_LARGE'), has, 'apk')).toBe('apk.FILE_TOO_LARGE');
    expect(errorMessageKey(new ApiError(401, 'INVALID_CREDENTIALS'), has, 'signIn')).toBe('codes.INVALID_CREDENTIALS');
  });

  it('falls back to network, server, the screen and then generic', () => {
    expect(errorMessageKey(new TypeError('Failed to fetch'), has)).toBe('network');
    expect(errorMessageKey({ code: 'NETWORK' }, has, 'apk')).toBe('network');
    expect(errorMessageKey(new ApiError(502, 'HTTP_502'), has, 'ask')).toBe('server');
    expect(errorMessageKey(new ApiError(400, 'SOMETHING_NEW'), has, 'ask')).toBe('ask.fallback');
    expect(errorMessageKey(new Error('boom'), has)).toBe('generic');
  });

  it('reads codes from tus/XHR results and bare strings', () => {
    expect(errorCode({ code: 'DUPLICATE_CONTENT' })).toBe('DUPLICATE_CONTENT');
    expect(errorCode('EMPTY_FILE')).toBe('EMPTY_FILE');
    expect(errorCode('not a code')).toBeUndefined();
  });
});
