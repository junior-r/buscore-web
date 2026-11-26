/** FSRS grades as the backend expects them (1 Again … 4 Easy); labels in `study.rating.<value>`. */
export const RATINGS = [
  { value: 1, key: '1' },
  { value: 2, key: '2' },
  { value: 3, key: '3' },
  { value: 4, key: '4' },
] as const;

export type RatingValue = (typeof RATINGS)[number]['value'];


/**
 * Cards rated "Otra vez" come back at the end of the current session (FSRS also schedules them
 * minutes later on the server); everything else leaves the session queue.
 */
export function nextQueue<T extends { id: string }>(queue: readonly T[], current: T, rating: RatingValue): T[] {
  const rest = queue.filter((c) => c.id !== current.id);
  return rating === 1 ? [...rest, current] : rest;
}
