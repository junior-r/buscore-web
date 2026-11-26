import { describe, expect, it } from 'vitest';
import { resolveLocale } from './config';
import en from './messages/en.json';
import es from './messages/es.json';

describe('resolveLocale', () => {
  it('prefers the switcher cookie', () => {
    expect(resolveLocale('en', 'es-ES,es;q=0.9')).toBe('en');
  });

  it('negotiates Accept-Language by weight and language part', () => {
    expect(resolveLocale(undefined, 'fr-FR,en-GB;q=0.8,es;q=0.5')).toBe('en');
    expect(resolveLocale('xx', 'es-MX')).toBe('es');
  });

  it('falls back to Spanish', () => {
    expect(resolveLocale(undefined, 'fr,de;q=0.9')).toBe('es');
    expect(resolveLocale(null, null)).toBe('es');
    expect(resolveLocale(undefined, 'en;q=0')).toBe('es');
  });
});

/** Every key in one language exists in the other (no half-translated screens). */
function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
}

describe('messages', () => {
  it('have the same keys in es and en', () => {
    expect(keys(en).sort()).toEqual(keys(es).sort());
  });
});
