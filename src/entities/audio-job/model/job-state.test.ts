import { describe, expect, it } from 'vitest';
import { hasTranscript, isSettled, pollInterval } from './job-state';

describe('pollInterval', () => {
  it('never polls while SSE is connected', () => {
    expect(pollInterval('PREPARING', true)).toBe(false);
  });

  it('follows the state when SSE is down', () => {
    expect(pollInterval('WAITING_TRANSCRIPTION_API', false)).toBe(30_000);
    expect(pollInterval('TRANSCRIBING_REMOTE', false)).toBe(10_000);
    expect(pollInterval('SUBMITTING', false)).toBe(3_000);
  });

  it('stops on settled states', () => {
    for (const s of ['COMPLETED', 'COMPLETED_PARTIAL', 'FAILED_PERMANENT', 'CANCELLED', undefined]) {
      expect(pollInterval(s, false)).toBe(false);
      expect(isSettled(s)).toBe(true);
    }
  });

  it('keeps following the job after the transcript (indexing, enrichment, AI quota wait)', () => {
    expect(pollInterval('TRANSCRIPT_RECEIVED', false)).toBe(3_000);
    expect(pollInterval('INDEXING', false)).toBe(3_000);
    expect(pollInterval('ENRICHING', false)).toBe(10_000);
  });
});

describe('hasTranscript', () => {
  it('is true from TRANSCRIPT_RECEIVED on', () => {
    expect(['TRANSCRIPT_RECEIVED', 'INDEXING', 'ENRICHING', 'COMPLETED', 'COMPLETED_PARTIAL'].every(hasTranscript)).toBe(true);
    expect(['TRANSCRIBING_REMOTE', 'FAILED_PERMANENT', undefined].some(hasTranscript)).toBe(false);
  });
});
