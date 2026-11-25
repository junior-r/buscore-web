/**
 * Reduces audiowaveform min/max pairs (8-bit: -128…127) to `buckets` bar heights in 0…1,
 * keeping the loudest value per bucket so short peaks stay visible at any width.
 */
export function bucketPeaks(pairs: readonly number[], buckets: number): number[] {
  const bins = Math.floor(pairs.length / 2);
  if (bins === 0 || buckets <= 0) return [];
  const out = new Array<number>(buckets).fill(0);
  for (let b = 0; b < buckets; b += 1) {
    const from = Math.floor((b * bins) / buckets);
    const to = Math.max(from + 1, Math.floor(((b + 1) * bins) / buckets));
    let peak = 0;
    for (let i = from; i < to && i < bins; i += 1) {
      peak = Math.max(peak, Math.abs(pairs[2 * i]!), Math.abs(pairs[2 * i + 1]!));
    }
    out[b] = Math.min(1, peak / 128);
  }
  return out;
}
