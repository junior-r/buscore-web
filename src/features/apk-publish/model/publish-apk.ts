import { readCookie } from '@/shared/api';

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
