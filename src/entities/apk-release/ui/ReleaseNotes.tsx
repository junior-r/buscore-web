/** Release notes are plain text from the backend: rendered as text with line breaks, never as HTML. */
export function ReleaseNotes({ text }: { text: string }) {
  if (!text.trim()) return <p className="text-sm text-muted">Sin notas de versión.</p>;
  return <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{text}</p>;
}
