/** Backend rejection codes on tus creation (backend contracts/CONVENTIONS.md "Audio uploads"). */
const MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: 'Tu sesión expiró. Vuelve a iniciar sesión.',
  CSRF_FAILED: 'La sesión no es válida. Recarga la página.',
  FORBIDDEN: 'No tienes permiso para subir audio a este tema.',
  TOPIC_NOT_FOUND: 'El tema ya no existe o no tienes acceso.',
  INVALID_METADATA: 'Faltan datos de la subida.',
  UPLOAD_SIZE_REQUIRED: 'No se pudo leer el tamaño del archivo.',
  EMPTY_FILE: 'El archivo está vacío.',
  FILE_TOO_LARGE: 'El archivo es demasiado grande (máximo 4 GB).',
  UNSUPPORTED_FILE_TYPE: 'Solo se aceptan archivos de audio o video.',
  DUPLICATE_CONTENT: 'Este audio ya se subió antes.',
  ALREADY_UPLOADED: 'Esta subida ya terminó.',
};

export function uploadErrorMessage(code: string | undefined): string {
  return (code && MESSAGES[code]) || 'No se pudo subir el archivo. Se reintentará si vuelves a intentarlo.';
}

/** Problem code from a tus error response body (application/problem+json). */
export function problemCode(body: string | undefined | null): string | undefined {
  if (!body) return undefined;
  try {
    const parsed = JSON.parse(body) as { code?: unknown };
    return typeof parsed.code === 'string' ? parsed.code : undefined;
  } catch {
    return undefined;
  }
}

const BY_EXTENSION: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  flac: 'audio/flac',
  webm: 'audio/webm',
  amr: 'audio/amr',
  mp4: 'video/mp4',
  mkv: 'video/x-matroska',
  mov: 'video/quicktime',
};

/** Browsers leave `file.type` empty for some formats (e.g. .opus); fall back to the extension. */
export function mediaTypeOf(file: { name: string; type: string }): string {
  if (/^(audio|video)\//.test(file.type)) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return BY_EXTENSION[ext] ?? (file.type || 'application/octet-stream');
}
