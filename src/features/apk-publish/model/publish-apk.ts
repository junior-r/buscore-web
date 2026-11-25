import { readCookie } from '@/shared/api';

/** Backend rejection codes for an APK upload (contract: POST /api/v1/admin/apk-releases). */
const MESSAGES: Record<string, string> = {
  UNTRUSTED_SIGNER: 'El APK no está firmado con el certificado autorizado (pin de firma).',
  WRONG_PACKAGE: 'El APK no es de BusCore (paquete distinto).',
  VERSION_NOT_NEWER: 'El versionCode debe ser mayor que el de la última versión publicada.',
  INVALID_APK: 'El archivo no es un APK válido o su firma no verifica.',
  INVALID_MIN_SUPPORTED: 'La versión mínima no puede ser mayor que la del APK.',
  FILE_TOO_LARGE: 'El APK es demasiado grande.',
  FORBIDDEN: 'No tienes permiso para publicar versiones.',
};

export const publishErrorMessage = (code: string | undefined): string =>
  (code && MESSAGES[code]) || 'No se pudo publicar el APK.';

export interface PublishResult {
  readonly ok: boolean;
  readonly code?: string;
  readonly detail?: string;
}

/**
 * Uploads the raw APK with progress (XMLHttpRequest: fetch has no upload progress). Same origin,
 * session cookie + CSRF header like any mutation.
 */
export function publishApk(file: File, channel: 'STABLE' | 'BETA', onProgress: (fraction: number) => void): Promise<PublishResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const query = new URLSearchParams({ channel, filename: file.name });
    xhr.open('POST', `/api/v1/admin/apk-releases?${query}`);
    xhr.setRequestHeader('Content-Type', 'application/vnd.android.package-archive');
    xhr.setRequestHeader('X-CSRF-Token', readCookie('buscore_csrf') ?? '');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status === 201) return resolve({ ok: true });
      let body: { code?: string; title?: string } = {};
      try {
        body = JSON.parse(xhr.responseText) as typeof body;
      } catch {
        body = {};
      }
      resolve({ ok: false, code: body.code ?? `HTTP_${xhr.status}`, detail: body.title });
    };
    xhr.onerror = () => resolve({ ok: false, code: 'NETWORK' });
    xhr.send(file);
  });
}
