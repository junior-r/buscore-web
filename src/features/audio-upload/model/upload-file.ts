import { AudioUploader } from './audio-uploader';

/** One tus upload as a promise: resolves with the AudioJob id, rejects with the problem code. */
export function uploadFile(
  file: File,
  target: ({ topicId: string } | { sessionId: string }) & { title: string },
  onProgress: (sent: number, total: number) => void,
  onUploader?: (uploader: AudioUploader) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploader = new AudioUploader(file, target, {
      onProgress,
      onSuccess: resolve,
      onError: (code) => reject(Object.assign(new Error(code ?? 'UPLOAD_FAILED'), { code: code ?? null })),
    });
    onUploader?.(uploader);
    void uploader.start();
  });
}
