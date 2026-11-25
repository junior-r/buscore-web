import type { ConceptDetail, ConceptKind } from '../api/concept.queries';

export const CONCEPT_KIND_LABELS: Record<ConceptKind, string> = {
  COMPONENT: 'Componente',
  RAIL: 'Línea de alimentación',
  SIGNAL: 'Señal',
  CIRCUIT_STAGE: 'Etapa',
  TOPOLOGY: 'Topología',
  PROCEDURE: 'Procedimiento',
  MEASUREMENT_POINT: 'Punto de medición',
  FAILURE_MODE: 'Falla',
  TOOL: 'Herramienta',
  PRINCIPLE: 'Principio',
};

type RelationType = ConceptDetail['relations'][number]['type'];

/** "A <verb> B" for OUT relations, "B <verb> A" read from A's page for IN relations. */
export const RELATION_LABELS: Record<RelationType, { out: string; in: string }> = {
  PART_OF: { out: 'es parte de', in: 'incluye' },
  POWERS: { out: 'alimenta a', in: 'es alimentado por' },
  ENABLES: { out: 'habilita', in: 'es habilitado por' },
  DRIVES: { out: 'excita a', in: 'es excitado por' },
  CONTROLS: { out: 'controla', in: 'es controlado por' },
  FEEDS_BACK: { out: 'realimenta a', in: 'recibe realimentación de' },
  PRECEDES: { out: 'va antes de', in: 'va después de' },
  MEASURED_AT: { out: 'se mide en', in: 'es punto de medición de' },
  FAILS_AS: { out: 'falla como', in: 'es falla de' },
  DIAGNOSED_BY: { out: 'se diagnostica con', in: 'sirve para diagnosticar' },
  SIMILAR_TO: { out: 'se parece a', in: 'se parece a' },
  IS_A: { out: 'es un(a)', in: 'tipo:' },
};

export const relationLabel = (type: RelationType, direction: 'OUT' | 'IN'): string => RELATION_LABELS[type][direction === 'OUT' ? 'out' : 'in'];

/** Grounding score as the viewer reads it. */
export const groundingLabel = (score: number): string => (score >= 0.8 ? 'Cita verificada' : 'Cita sin verificar');
