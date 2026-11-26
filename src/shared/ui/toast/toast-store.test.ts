import { afterEach, describe, expect, it } from 'vitest';
import { dismissToast, getToasts, notify, toastDuration } from './toast-store';

afterEach(() => getToasts().forEach((t) => dismissToast(t.id)));

describe('toastDuration', () => {
  it('scales with the text between 4 and 10 seconds', () => {
    expect(toastDuration('Hecho', 'success', false)).toBe(4000);
    expect(toastDuration('x'.repeat(50), 'info', false)).toBe(4500);
    expect(toastDuration('x'.repeat(500), 'info', false)).toBe(10_000);
  });

  it('keeps errors at least 6 seconds and never auto-dismisses an action', () => {
    expect(toastDuration('Error', 'error', false)).toBe(6000);
    expect(toastDuration('x'.repeat(100), 'error', false)).toBe(7500);
    expect(toastDuration('Retry?', 'error', true)).toBeNull();
  });
});

describe('notify', () => {
  it('keeps at most three toasts, dropping the oldest', () => {
    ['a', 'b', 'c', 'd'].forEach((m) => notify('info', m));
    expect(getToasts().map((t) => t.message)).toEqual(['b', 'c', 'd']);
  });

  it('does not stack the same message twice', () => {
    const a = notify('error', 'Sin conexión');
    const b = notify('error', 'Sin conexión');
    expect(a).toBe(b);
    expect(getToasts()).toHaveLength(1);
  });
});
