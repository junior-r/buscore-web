import { Upload, type DetailedError } from 'tus-js-client';
import { refreshSession } from '@/shared/api';
import { uuidv7 } from '@/shared/lib';
import { mediaTypeOf, problemCode } from './upload-errors';

/** Same origin: dev rewrites /files/* to BusCore's tusd (:8085); production routes it via Cloudflare. */
export const TUS_ENDPOINT = '/files/';
/** 16 MB on web (PROJECT_PROPOSAL §6.3), well under Cloudflare's 100 MB free-plan limit. */
export const CHUNK_BYTES = 16 * 1024 * 1024;

export interface UploadCallbacks {
  onProgress(sent: number, total: number): void;
  onSuccess(audioJobId: string): void;
  /** Backend problem code (tus rejection), or undefined for network/unknown failures. */
  onError(code: string | undefined): void;
}

const csrf = () =>
  document.cookie
    .split(';')
    .map((p) => p.trim().split('='))
    .find(([k]) => k === 'buscore_csrf')?.[1] ?? '';

/**
 * One resumable upload. Fingerprints are kept in localStorage, so picking the same file again
 * (after a reload or lost connection) resumes from the server offset instead of starting over.
 * The tus upload id is the AudioJob id.
 */
export class AudioUploader {
  private readonly upload: Upload;
  private refreshed = false;

  /** `topicId` starts a new class; `sessionId` adds this file to an existing class (in last place). */
  constructor(file: File, input: ({ topicId: string } | { sessionId: string }) & { title: string; language?: string }, private readonly cb: UploadCallbacks) {
    this.upload = new Upload(file, {
      endpoint: TUS_ENDPOINT,
      chunkSize: CHUNK_BYTES,
      retryDelays: [0, 1000, 3000, 5000, 10_000, 20_000],
      storeFingerprintForResuming: true,
      removeFingerprintOnSuccess: true,
      metadata: {
        clientUploadId: uuidv7(),
        ...('sessionId' in input ? { sessionId: input.sessionId } : { topicId: input.topicId }),
        filename: file.name,
        filetype: mediaTypeOf(file),
        title: input.title,
        language: input.language ?? 'es',
        source: 'WEB_UPLOAD',
      },
      // The session cookie travels by itself (same origin); the CSRF header proves it is us.
      onBeforeRequest: (req) => req.setHeader('X-CSRF-Token', csrf()),
      onProgress: (sent, total) => cb.onProgress(sent, total),
      onSuccess: () => cb.onSuccess(this.audioJobId ?? ''),
      onError: (error) => void this.fail(error as DetailedError),
    });
  }

  get audioJobId(): string | undefined {
    return this.upload.url?.split('/').filter(Boolean).pop();
  }

  async start(): Promise<void> {
    const previous = await this.upload.findPreviousUploads();
    if (previous[0]) this.upload.resumeFromPreviousUpload(previous[0]);
    this.upload.start();
  }

  pause(): void {
    void this.upload.abort();
  }

  resume(): void {
    this.upload.start();
  }

  private async fail(error: DetailedError): Promise<void> {
    const status = error.originalResponse?.getStatus();
    const code = problemCode(error.originalResponse?.getBody());
    // Expired access token at creation: refresh the session cookies once and try again.
    if (status === 401 && !this.refreshed && (await refreshSession())) {
      this.refreshed = true;
      this.upload.start();
      return;
    }
    this.cb.onError(code);
  }
}
