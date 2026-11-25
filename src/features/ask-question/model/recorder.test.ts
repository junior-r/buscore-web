import { describe, expect, it } from 'vitest';
import { pickMimeType, plainSnippet } from './recorder';

describe('voice recorder helpers', () => {
  it('prefers Opus in WebM, then other accepted containers', () => {
    expect(pickMimeType(() => true)).toBe('audio/webm;codecs=opus');
    expect(pickMimeType((t) => t === 'audio/mp4')).toBe('audio/mp4');
    expect(pickMimeType(() => false)).toBeNull();
  });

  it('strips highlight markers', () => {
    expect(plainSnippet('la fase del VRM')).toBe('la fase del VRM');
  });
});
