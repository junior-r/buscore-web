import { Activity, Brain, CircuitBoard, Clock3, GitBranch, Layers, ListOrdered, Network, Route, Waypoints, type LucideIcon } from 'lucide-react';
import type { VisualKind } from '../model/kinds';

const ICONS: Record<VisualKind, LucideIcon> = {
  MIND_MAP: Brain,
  KEY_COMPONENTS: CircuitBoard,
  SIMULATION: Activity,
  DIAGNOSTIC_FLOW: GitBranch,
  CLASS_TIMELINE: ListOrdered,
  POWER_TREE: Network,
  POWER_SEQUENCE: Clock3,
  BLOCK: Layers,
  SIGNAL_FLOW: Route,
  STAGE_TOPOLOGY: Waypoints,
};

export function VisualKindIcon({ kind, className = 'size-5' }: { kind: VisualKind; className?: string }) {
  const Icon = ICONS[kind] ?? Network;
  return <Icon className={className} aria-hidden />;
}
