import { describe, expect, it } from 'vitest';
import { publishErrorMessage } from './publish-apk';

describe('publishErrorMessage', () => {
  it('explains pinning and version rejections', () => {
    expect(publishErrorMessage('UNTRUSTED_SIGNER')).toMatch(/certificado autorizado/);
    expect(publishErrorMessage('VERSION_NOT_NEWER')).toMatch(/versionCode/);
    expect(publishErrorMessage(undefined)).toBe('No se pudo publicar el APK.');
  });
});
