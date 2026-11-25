import { describe, expect, it } from 'vitest';
import { ApiError, toApiError } from './problem';

describe('toApiError', () => {
  it('keeps the stable code from problem+json bodies', () => {
    const e = toApiError(404, { type: 't', title: 'Not found', status: 404, code: 'NOT_FOUND' });
    expect(e).toBeInstanceOf(ApiError);
    expect(e.code).toBe('NOT_FOUND');
    expect(e.message).toBe('Not found');
  });

  it('falls back to HTTP_<status> for non-problem bodies', () => {
    expect(toApiError(502, '<html>').code).toBe('HTTP_502');
  });
});
