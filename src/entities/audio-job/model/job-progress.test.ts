import { describe, expect, it } from 'vitest';
import { progressDetail, progressPercent } from './job-progress';

describe('job progress', () => {
  it('turns the overall fraction into a percent and hides the bar when done or failed', () => {
    expect(progressPercent({ state: 'TRANSCRIBING_REMOTE', progress: 0.4751 })).toBe(48);
    expect(progressPercent({ state: 'COMPLETED', progress: 1 })).toBeNull();
    expect(progressPercent({ state: 'FAILED_PERMANENT', progress: null })).toBeNull();
    expect(progressPercent({ state: 'INDEXING', progress: 7 })).toBe(100);
  });

  it('says the place in line first, then the GPU queue, then the step', () => {
    expect(progressDetail({ state: 'READY_FOR_TRANSCRIPTION', queueAhead: 2 })).toEqual({ key: 'queueAhead', count: 2 });
    expect(progressDetail({ state: 'READY_FOR_TRANSCRIPTION', queueAhead: 0 })).toEqual({ key: 'nextInLine' });
    expect(progressDetail({ state: 'PREPARING', queueAhead: 0 })).toEqual({ key: 'hint', state: 'PREPARING' });
    expect(progressDetail({ state: 'TRANSCRIBING_REMOTE', queueAhead: null, remoteStatus: 'QUEUED' })).toEqual({ key: 'gpuQueued' });
    expect(progressDetail({ state: 'ENRICHING' })).toEqual({ key: 'hint', state: 'ENRICHING' });
    expect(progressDetail({ state: 'COMPLETED' })).toBeNull();
  });
});
