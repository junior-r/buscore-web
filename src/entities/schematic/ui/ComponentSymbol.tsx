import type { ComponentsContent } from '../api/schematic.queries';

export type ComponentSymbolKind = ComponentsContent['components'][number]['symbol'];

/**
 * Schematic symbols drawn inline (IEC/ANSI style, stroke = currentColor), so component cards need
 * no images from the internet. viewBox 64×40; leads end at x = 4 and x = 60.
 */
const PATHS: Record<ComponentSymbolKind, string> = {
  RESISTOR: 'M4 20h12l3-6 6 12 6-12 6 12 6-12 3 6h14',
  CAPACITOR: 'M4 20h24M28 8v24M36 8v24M36 20h24',
  CAPACITOR_POLARIZED: 'M4 20h24M28 8v24M38 8q-4 12 0 24M36 20h24M18 10h6M21 7v6',
  INDUCTOR: 'M4 20h10a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0h10',
  DIODE: 'M4 20h20M24 8v24l16-12zM40 8v24M40 20h20',
  ZENER: 'M4 20h20M24 8v24l16-12zM36 6l4 2v24l4 2M40 20h20',
  SCHOTTKY: 'M4 20h20M24 8v24l16-12zM44 10h-4v20h-4M40 20h20M44 10v3M36 30v-3',
  LED: 'M4 20h20M24 8v24l16-12zM40 8v24M40 20h20M44 6l6-5M48 9l6-5',
  FUSE: 'M4 20h12M16 13h32v14H16zM16 20h32M48 20h12',
  CRYSTAL: 'M4 20h18M22 10v20M42 10v20M27 8h10v24H27zM42 20h18',
  TRANSFORMER: 'M4 10h12a4 4 0 0 1 0 8a4 4 0 0 1 0 8a4 4 0 0 1 0 8H4M28 6v30M34 6v30M60 10H48a4 4 0 0 0 0 8a4 4 0 0 0 0 8a4 4 0 0 0 0 8h12',
  MOSFET_N: 'M4 28h18M22 12v18M27 10v4M27 18v4M27 26v4M27 12h17V4M27 28h17v8M27 20h9M31 17l5 3-5 3M44 20h16',
  MOSFET_P: 'M4 28h18M22 12v18M27 10v4M27 18v4M27 26v4M27 12h17V4M27 28h17v8M27 20h9M33 17l-5 3 5 3M44 20h16',
  BJT_NPN: 'M4 20h18M22 8v24M22 14l18-10M22 26l18 10M34 30l6 6-8 0M40 4v-2M40 36v2',
  BJT_PNP: 'M4 20h18M22 8v24M22 14l18-10M22 26l18 10M28 10l-6 4 8 1M40 4v-2M40 36v2',
  IC: 'M18 6h28v28H18zM4 12h14M4 20h14M4 28h14M46 12h14M46 20h14M46 28h14M28 6a4 4 0 0 0 8 0',
  CONNECTOR: 'M14 6h20v28H14zM34 12h26M34 20h26M34 28h26M20 12h8M20 20h8M20 28h8',
  OTHER: 'M4 20h14M18 8h28v24H18zM46 20h14M28 20h8',
};

export function ComponentSymbol({ kind, className = '' }: { kind: ComponentSymbolKind; className?: string }) {
  return (
    <svg viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={PATHS[kind] ?? PATHS.OTHER} />
    </svg>
  );
}
