import { useTranslations } from 'next-intl';

/** Release notes are plain text from the backend: rendered as text with line breaks, never as HTML. */
export function ReleaseNotes({ text }: { text: string }) {
  const t = useTranslations('downloads');
  if (!text.trim()) return <p className="text-sm text-muted">{t('noNotes')}</p>;
  return <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{text}</p>;
}
