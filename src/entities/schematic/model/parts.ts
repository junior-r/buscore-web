import catalogJson from '../../../../contracts/parts.v1.json';
import type { GraphContent } from '../api/schematic.queries';
import { symbolOf, type ComponentSymbolKind } from './glyph';

/**
 * The backend's 3D parts catalog (contracts/parts.v1.json, pulled with `pnpm contracts:pull`):
 * how each physical package is built from boxes, cylinders, spheres and tori in mm (board top at
 * y = 0), with named parts the student can tap, exploded offsets and board pads. Read-only data.
 */
export type PackageId = NonNullable<GraphContent['nodes'][number]['package']>;
type Vec3 = readonly [number, number, number];
type Text = { readonly es: string; readonly en: string };
type Repeat = { readonly count: number; readonly step: Vec3 } | null;
export type MaterialId = string;
export type PartShape =
  | {
      readonly kind: 'box';
      readonly material: MaterialId;
      readonly at: Vec3;
      readonly size: Vec3;
      readonly repeat: Repeat;
    }
  | {
      readonly kind: 'cylinder';
      readonly material: MaterialId;
      readonly at: Vec3;
      readonly r: number;
      readonly r2: number | null;
      readonly h: number;
      readonly axis: 'x' | 'y' | 'z';
      readonly repeat: Repeat;
    }
  | {
      readonly kind: 'sphere';
      readonly material: MaterialId;
      readonly at: Vec3;
      readonly r: number;
      readonly repeat: Repeat;
    }
  | {
      readonly kind: 'torus';
      readonly material: MaterialId;
      readonly at: Vec3;
      readonly r: number;
      readonly tube: number;
      readonly axis: 'x' | 'y' | 'z';
      readonly repeat: Repeat;
    };
export interface PackagePart {
  readonly id: string;
  readonly name: Text;
  readonly about: Text;
  readonly inner: boolean;
  readonly explode: Vec3;
  readonly shapes: readonly PartShape[];
}
export interface PackageRecipe {
  readonly name: Text;
  readonly size: string;
  readonly bounds: Vec3;
  readonly parts: readonly PackagePart[];
  readonly marking: { readonly at: Vec3; readonly width: number } | null;
  readonly pads: readonly (readonly [number, number])[];
}
export interface MaterialSpec {
  readonly color: string;
  readonly metalness: number;
  readonly roughness: number;
  readonly opacity: number;
}
export interface PartsCatalog {
  readonly schema: 'parts.v1';
  readonly materials: Readonly<Record<MaterialId, MaterialSpec>>;
  readonly packages: Readonly<Record<PackageId, PackageRecipe>>;
  readonly bySymbol: Readonly<Record<ComponentSymbolKind, PackageId>>;
  readonly byNodeType: Readonly<Record<GraphContent['nodes'][number]['type'], PackageId>>;
}

export const PARTS = catalogJson as unknown as PartsCatalog;

/** Package to draw: the one the AI named, else the symbol's default, else the node type's. */
export function packageFor(p: { readonly package?: PackageId | null; readonly symbol?: ComponentSymbolKind | null; readonly type: GraphContent['nodes'][number]['type']; readonly label?: string }): PackageId {
  const symbol = symbolOf(p);
  return p.package ?? (symbol ? PARTS.bySymbol[symbol] : PARTS.byNodeType[p.type]);
}

/** Text in the UI language (the catalog has es and en). */
export const localized = (text: Text, locale: string): string => (locale.startsWith('es') ? text.es : text.en);
