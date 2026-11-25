/**
 * WaveDrom wave string ("01..0.") → levels per column, for a dependency-free timing view.
 * "." repeats the previous level; any other character is read as 0/1.
 */
export function waveLevels(wave: string): (0 | 1)[] {
  const out: (0 | 1)[] = [];
  for (const c of wave) {
    if (c === '.') out.push(out.at(-1) ?? 0);
    else out.push(c === '1' || c === 'h' || c === 'H' ? 1 : 0);
  }
  return out;
}

/** SVG polyline points for one signal row (x step `w`, row height `h`). */
export function wavePoints(levels: readonly (0 | 1)[], w: number, h: number): string {
  const points: string[] = [];
  levels.forEach((level, i) => {
    const y = level ? 2 : h - 2;
    if (i > 0 && levels[i - 1] !== level) points.push(`${i * w},${levels[i - 1] ? 2 : h - 2}`);
    points.push(`${i * w},${y}`, `${(i + 1) * w},${y}`);
  });
  return points.join(' ');
}

export const SCHEMATIC_KIND_LABELS = {
  POWER_TREE: 'Árbol de alimentación',
  POWER_SEQUENCE: 'Secuencia de encendido',
  BLOCK: 'Bloques',
  SIGNAL_FLOW: 'Flujo de señales',
  STAGE_TOPOLOGY: 'Topología de la etapa',
} as const;
