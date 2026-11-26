import type { ConceptDetail, ConceptKind } from '../api/concept.queries';

/** Kinds in filter order; labels live in messages (`concepts.kind.<KIND>`). */
export const CONCEPT_KINDS: readonly ConceptKind[] = [
  'COMPONENT',
  'RAIL',
  'SIGNAL',
  'CIRCUIT_STAGE',
  'TOPOLOGY',
  'PROCEDURE',
  'MEASUREMENT_POINT',
  'FAILURE_MODE',
  'TOOL',
  'PRINCIPLE',
];

type RelationType = ConceptDetail['relations'][number]['type'];

/**
 * Message key for a relation read from the current concept's page: "A <out> B" for OUT relations,
 * "B <in> A" for IN relations (`concepts.relation.<TYPE>.out|in`).
 */
export const relationKey = (type: RelationType, direction: 'OUT' | 'IN') => `relation.${type}.${direction === 'OUT' ? 'out' : 'in'}` as const;

/** A quote counts as verified from 0.8 (grounding check against the transcript). */
export const isGrounded = (score: number): boolean => score >= 0.8;
