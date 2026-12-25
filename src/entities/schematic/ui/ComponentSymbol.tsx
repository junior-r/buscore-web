import type { ComponentSymbolKind } from '../model/glyph';
import { SYMBOL_PATHS } from '../model/symbols';

export type { ComponentSymbolKind };

/** One schematic symbol (paths in `model/symbols.ts`), stroke = currentColor. */
export function ComponentSymbol({ kind, className = '' }: { kind: ComponentSymbolKind; className?: string }) {
  return (
    <svg viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={SYMBOL_PATHS[kind] ?? SYMBOL_PATHS.OTHER} />
    </svg>
  );
}
