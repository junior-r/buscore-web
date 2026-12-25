import type { ComponentsContent, GraphContent } from '../api/schematic.queries';

export type ComponentSymbolKind = ComponentsContent['components'][number]['symbol'];
type NodeType = GraphContent['nodes'][number]['type'];

/**
 * How a piece is drawn in the schematic view, like a real schematic: a discrete part is its
 * symbol (resistor, MOSFET…), an IC is a chip with pins, a rail is a power tag, a signal a net
 * label, a connector its pin symbol; only stages and blocks stay boxes (they are blocks).
 */
export type Glyph =
  | { readonly kind: 'part'; readonly symbol: ComponentSymbolKind }
  | { readonly kind: 'ic' }
  | { readonly kind: 'rail' }
  | { readonly kind: 'signal' }
  | { readonly kind: 'connector' }
  | { readonly kind: 'block' };

/** Words in a part's name that say which symbol it is (es/en), most specific first. */
const NAME_HINTS: readonly (readonly [RegExp, ComponentSymbolKind])[] = [
  [/mosfet|\bfet\b/, 'MOSFET_N'],
  [/transistor|\bbjt\b/, 'BJT_NPN'],
  [/schottky/, 'SCHOTTKY'],
  [/zener/, 'ZENER'],
  [/\bled\b/, 'LED'],
  [/diod/, 'DIODE'],
  [/bobina|inductor|choke/, 'INDUCTOR'],
  [/transformador|transformer/, 'TRANSFORMER'],
  [/capacitor|condensador/, 'CAPACITOR'],
  [/resist/, 'RESISTOR'],
  [/fusible|fuse/, 'FUSE'],
  [/cristal|crystal|oscilador/, 'CRYSTAL'],
  [/conector|connector/, 'CONNECTOR'],
];

/**
 * The piece's symbol; for a component without one, guessed from its name.
 * shortcut: name guess only covers visuals made before the AI returned `symbol`; drop it once they are regenerated.
 */
export function symbolOf(p: { readonly type: NodeType; readonly symbol?: ComponentSymbolKind | null; readonly label?: string }): ComponentSymbolKind | null {
  if (p.symbol) return p.symbol;
  if (p.type !== 'COMPONENT' || !p.label) return null;
  const name = p.label.toLowerCase();
  return NAME_HINTS.find(([re]) => re.test(name))?.[1] ?? null;
}

export function glyphOf(p: { readonly type: NodeType; readonly symbol?: ComponentSymbolKind | null; readonly label?: string }): Glyph {
  const symbol = symbolOf(p);
  if (symbol === 'IC') return { kind: 'ic' };
  if (symbol === 'CONNECTOR') return { kind: 'connector' };
  if (symbol) return { kind: 'part', symbol };
  switch (p.type) {
    case 'RAIL':
      return { kind: 'rail' };
    case 'SIGNAL':
      return { kind: 'signal' };
    case 'IC':
      return { kind: 'ic' };
    case 'CONNECTOR':
      return { kind: 'connector' };
    case 'COMPONENT':
      return { kind: 'part', symbol: 'OTHER' };
    default:
      return { kind: 'block' };
  }
}
