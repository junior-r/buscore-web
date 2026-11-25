/** Push-to-talk limits (PROJECT_PROPOSAL §5.10): ≤ 15 s, Opus, ≤ 2 MB. */
export const MAX_CLIP_MS = 15_000;

/** First container the browser can record that the backend accepts (Opus preferred). */
export function pickMimeType(isSupported: (type: string) => boolean): string | null {
  for (const type of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm', 'audio/mp4']) {
    if (isSupported(type)) return type;
  }
  return null;
}

/** Removes the backend's highlight markers (U+E000/U+E001) for speech. */
export const plainSnippet = (s: string): string => s.replace(/[]/g, '');
