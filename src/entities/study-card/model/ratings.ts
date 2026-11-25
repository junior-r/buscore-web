/** FSRS grades as the backend expects them (1 Again … 4 Easy). */
export const RATINGS = [
  { value: 1, label: 'Otra vez', hint: 'No la recordé', key: '1' },
  { value: 2, label: 'Difícil', hint: 'Con mucho esfuerzo', key: '2' },
  { value: 3, label: 'Bien', hint: 'La recordé', key: '3' },
  { value: 4, label: 'Fácil', hint: 'Sin pensar', key: '4' },
] as const;

export type RatingValue = (typeof RATINGS)[number]['value'];

export const CARD_TYPE_LABELS = { DEFINITION: 'Definición', CLOZE: 'Completar', QA: 'Pregunta' } as const;

/**
 * Cards rated "Otra vez" come back at the end of the current session (FSRS also schedules them
 * minutes later on the server); everything else leaves the session queue.
 */
export function nextQueue<T extends { id: string }>(queue: readonly T[], current: T, rating: RatingValue): T[] {
  const rest = queue.filter((c) => c.id !== current.id);
  return rating === 1 ? [...rest, current] : rest;
}
