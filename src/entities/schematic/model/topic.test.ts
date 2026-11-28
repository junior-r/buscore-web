import { describe, expect, it } from 'vitest';
import { sectionAt } from './topic';

const section = (title: string, startMs: number, endMs: number) => ({ title, summary: 's', segmentFrom: 0, segmentTo: 0, keyTerms: [], startMs, endMs });
const sections = [section('Intro', 0, 60_000), section('Fases', 90_000, 200_000), section('Mediciones', 200_000, 300_000)];

describe('sectionAt', () => {
  it('finds the section playing at a time', () => {
    expect(sectionAt(sections, 0)?.title).toBe('Intro');
    expect(sectionAt(sections, 120_000)?.title).toBe('Fases');
    expect(sectionAt(sections, 200_000)?.title).toBe('Mediciones');
  });
  it('is null in a gap and keeps the last section after the end', () => {
    expect(sectionAt(sections, 70_000)).toBeNull();
    expect(sectionAt(sections, 999_000)?.title).toBe('Mediciones');
    expect(sectionAt([], 10)).toBeNull();
  });
});
