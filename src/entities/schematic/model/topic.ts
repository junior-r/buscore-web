import type { TimelineContent } from '../api/schematic.queries';

type Section = TimelineContent['sections'][number];

/** The class-timeline section playing at `ms` (null before the first one or without a timeline). */
export function sectionAt(sections: readonly Section[], ms: number): Section | null {
  let found: Section | null = null;
  for (const s of sections) {
    if (s.startMs > ms) break;
    if (ms < s.endMs || s === sections.at(-1)) found = s;
  }
  return found;
}
