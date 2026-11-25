import { describe, expect, it } from 'vitest';
import { splitSnippet } from './snippet';

describe('splitSnippet', () => {
  it('splits highlighted terms', () => {
    expect(splitSnippet('el díodo de cuerpo')).toEqual([
      { text: 'el ', match: false },
      { text: 'díodo', match: true },
      { text: ' de ', match: false },
      { text: 'cuerpo', match: true },
    ]);
  });

  it('keeps markup as plain text and tolerates a missing end marker', () => {
    expect(splitSnippet('<b>x</b> y')).toEqual([
      { text: '<b>x</b> ', match: false },
      { text: 'y', match: true },
    ]);
  });
});
