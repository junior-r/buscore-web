import { describe, expect, it } from 'vitest';
import { mediaTypeOf, problemCode, uploadErrorMessage } from './upload-errors';

describe('upload helpers', () => {
  it('reads the problem code from a tus rejection body', () => {
    expect(problemCode('{"type":"x","code":"FORBIDDEN","status":403}')).toBe('FORBIDDEN');
    expect(problemCode('not json')).toBeUndefined();
    expect(uploadErrorMessage('FILE_TOO_LARGE')).toMatch(/4 GB/);
    expect(uploadErrorMessage('SOMETHING_NEW')).toMatch(/No se pudo/);
  });

  it('infers a media type when the browser gives none', () => {
    expect(mediaTypeOf({ name: 'clase.opus', type: '' })).toBe('audio/ogg');
    expect(mediaTypeOf({ name: 'clase.m4a', type: 'audio/x-m4a' })).toBe('audio/x-m4a');
    expect(mediaTypeOf({ name: 'notas.pdf', type: 'application/pdf' })).toBe('application/pdf');
  });
});
