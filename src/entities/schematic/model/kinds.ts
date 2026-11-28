import type { Schematic } from '../api/schematic.queries';

export type VisualKind = Schematic['kind'];

/** Study visuals first (they suit any class), then circuit graphs. Labels: `diagrams.kind.<KIND>`. */
export const STUDY_KINDS = ['MIND_MAP', 'KEY_COMPONENTS', 'SIMULATION', 'DIAGNOSTIC_FLOW', 'CLASS_TIMELINE'] as const satisfies readonly VisualKind[];
export const CIRCUIT_KINDS = ['POWER_TREE', 'POWER_SEQUENCE', 'BLOCK', 'SIGNAL_FLOW', 'STAGE_TOPOLOGY'] as const satisfies readonly VisualKind[];
export const VISUAL_KINDS: readonly VisualKind[] = [...STUDY_KINDS, ...CIRCUIT_KINDS];

/** Kinds drawn from Mermaid text (zoomable SVG); the others have their own views. */
export const isMermaidKind = (kind: VisualKind): boolean => kind !== 'CLASS_TIMELINE' && kind !== 'KEY_COMPONENTS' && kind !== 'SIMULATION';
