import { describe, expect, it } from 'vitest';
import { defaultPasskeyName, isPasskeyCancelled } from './webauthn';

describe('webauthn helpers', () => {
  it('names a passkey after the device', () => {
    expect(defaultPasskeyName('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140')).toBe('Windows Hello');
    expect(defaultPasskeyName('Mozilla/5.0 (Linux; Android 15; Pixel 8)')).toBe('Android');
    expect(defaultPasskeyName('Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) Safari')).toBe('Mac (Touch ID)');
    expect(defaultPasskeyName('curl/8')).toBe('Passkey');
  });

  it('treats a closed system prompt as a cancel, not an error', () => {
    expect(isPasskeyCancelled(new DOMException('closed', 'NotAllowedError'))).toBe(true);
    expect(isPasskeyCancelled(new Error('boom'))).toBe(false);
  });
});
