'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { usePrefersReducedMotion } from '@/shared/ui';
import { buildBoard, pointAlong, polylineLength, type Board, type BoardTrace } from '../../model/board';
import type { GraphLayout, PlacedEdge } from '../../model/graph-layout';
import { PARTS, type PackageId } from '../../model/parts';
import type { LinkState, PieceState } from '../../model/power-sequence';
import { PartObject, StudioLights } from './PartObject';

/** Theme colour from the CSS tokens (hex), read when the scene mounts. */
function token(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
}

export interface BoardSceneProps {
  readonly layout: GraphLayout;
  readonly packageOf: (id: string) => PackageId;
  readonly labelOf: (id: string) => string;
  readonly describe: (id: string) => string;
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
  readonly states?: ReadonlyMap<string, PieceState>;
  readonly current?: string | null;
  readonly links?: (edge: PlacedEdge) => LinkState;
  readonly speed?: number;
  /** Straight down (like the schematic) or the 3/4 view. */
  readonly camera: 'angle' | 'top';
  /** Bumped to put the camera back. */
  readonly resetKey: number;
}

/**
 * The circuit built as a real board: a green PCB, each piece as its physical package where the
 * schematic puts it, copper traces for the wires (power traces wider). Orbit and zoom freely; tap
 * a part to inspect it. During a simulation active parts glow and charges run along the traces
 * that change in the step (still with reduced motion).
 */
export function BoardScene({ layout, packageOf, labelOf, describe, selected, onSelect, states, current = null, links, speed = 1, camera, resetKey }: BoardSceneProps) {
  const reduced = usePrefersReducedMotion();
  const board = useMemo(() => buildBoard(layout, packageOf), [layout, packageOf]);
  const colors = useMemo(
    () => ({
      accent: token('--accent', '#0a7c80'),
      warn: token('--warn', '#a8620a'),
      info: token('--info', '#1c74b8'),
    }),
    [],
  );
  const edgeById = useMemo(() => new Map(layout.edges.map((e) => [e.index, e])), [layout]);
  const linkOf = (t: BoardTrace): LinkState => {
    const e = edgeById.get(t.index);
    return e && links ? links(e) : 'idle';
  };
  const animating = !reduced && (board.traces.some((t) => linkOf(t) === 'flow') || current !== null);
  const span = Math.max(board.width, board.depth);
  // Screens are landscape: a top-to-bottom board is turned so its long side runs left to right.
  const turned = board.depth > board.width * 1.15;
  const [w, d] = turned ? [board.depth, board.width] : [board.width, board.depth];

  // Labels live in a plain HTML layer over the canvas (drei Html mounts extra React roots that
  // React 19 fails to unmount when the board closes); LabelLayer moves them every rendered frame.
  const labels = useRef(new Map<string, HTMLButtonElement>());

  return (
    <div className="relative h-full w-full overflow-hidden">
    <Canvas
      key={`${camera}-${resetKey}`}
      shadows
      frameloop={animating ? 'always' : 'demand'}
      camera={{ position: [0, span, span], fov: FOV, near: 0.1, far: 5000 }}
      onPointerMissed={() => selected && onSelect(selected)}
    >
      <color attach="background" args={[token('--surface-3', '#e3ebe9')]} />
      <StudioLights />
      <FitCamera width={w} depth={d} view={camera} />
      <group rotation-y={turned ? Math.PI / 2 : 0}>
      <Pcb board={board} />
      {board.traces.map((t) => (
        <Trace key={t.index} trace={t} state={linkOf(t)} dim={!!states} color={t.type === 'SIGNAL' || t.type === 'ENABLES' ? colors.info : colors.warn} speed={speed} animate={!reduced} />
      ))}
      {board.parts.map((p) => {
        const state = states?.get(p.id) ?? 'idle';
        const glow = state === 'pulse' ? colors.warn : state === 'high' || state === 'low' ? colors.accent : null;
        return (
          <group key={p.id}>
            <PartObject pkg={p.pkg} label={labelOf(p.id)} position={[p.x, 0, p.z]} scale={p.scale} glow={glow} onPick={() => onSelect(p.id)} />
            {(selected === p.id || current === p.id) && (
              <Halo
                x={p.x}
                z={p.z}
                r={(Math.max(PARTS.packages[p.pkg].bounds[0], PARTS.packages[p.pkg].bounds[2]) * p.scale) / 2 + 1.5}
                color={current === p.id && state === 'pulse' ? colors.warn : colors.accent}
                pulse={current === p.id && !reduced}
              />
            )}
          </group>
        );
      })}
      </group>
      <LabelLayer labels={labels} anchors={board.parts.map((p) => ({ id: p.id, x: p.x, y: p.top + 1.5, z: p.z }))} turned={turned} />
      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.15} minDistance={8} maxDistance={span * 3} target={[0, 0, 0]} />
    </Canvas>
      {board.parts.map((p) => {
        const state = states?.get(p.id) ?? 'idle';
        const lit = state === 'pulse' || state === 'high' || state === 'low';
        return (
          <button
            key={p.id}
            ref={(el) => {
              if (el) labels.current.set(p.id, el);
              else labels.current.delete(p.id);
            }}
            type="button"
            onClick={() => onSelect(p.id)}
            aria-label={describe(p.id)}
            // Hidden until LabelLayer places it (first rendered frame).
            style={{ visibility: 'hidden' }}
            className={`absolute left-0 top-0 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] shadow-card ${
              selected === p.id ? 'border-accent bg-accent text-accent-ink' : lit ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line bg-surface/90 text-ink'
            }`}
          >
            {labelOf(p.id)}
          </button>
        );
      })}
    </div>
  );
}

/** Projects each label's 3D anchor to the canvas and moves its HTML button there (no React render). */
function LabelLayer({ labels, anchors, turned }: { labels: RefObject<Map<string, HTMLButtonElement>>; anchors: readonly { id: string; x: number; y: number; z: number }[]; turned: boolean }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const a of anchors) {
      const el = labels.current.get(a.id);
      if (!el) continue;
      // Same turn as the board group (rotation about y by π/2: x' = z, z' = -x).
      v.set(turned ? a.z : a.x, a.y, turned ? -a.x : a.z).project(camera);
      const behind = v.z > 1;
      el.style.visibility = behind ? 'hidden' : 'visible';
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -100%)`;
    }
  });
  return null;
}

const FOV = 40;

/** Frames the whole board in the canvas, whatever its aspect (also after going full screen). */
function FitCamera({ width, depth, view }: { width: number; depth: number; view: 'angle' | 'top' }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    const v = (FOV * Math.PI) / 180;
    const h = 2 * Math.atan(Math.tan(v / 2) * (size.width / size.height));
    const fit = Math.max(depth / 2 / Math.tan(v / 2), width / 2 / Math.tan(h / 2)) * 1.12;
    if (view === 'top') camera.position.set(0, fit, 0.01);
    // 50° above the board; seen at an angle its depth shrinks, so width decides the distance.
    else camera.position.set(0, Math.sin(0.87) * fit, Math.cos(0.87) * fit);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [camera, size.width, size.height, width, depth, view, invalidate]);
  return null;
}

/** Green solder mask over FR-4, with gold mounting holes and a soft shadow catcher. */
function Pcb({ board }: { board: Board }) {
  const holes: [number, number][] = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  return (
    <group>
      <mesh position={[0, -0.8, 0]} receiveShadow>
        <boxGeometry args={[board.width, 1.6, board.depth]} />
        <meshStandardMaterial color="#1f5e3a" roughness={0.55} metalness={0.05} />
      </mesh>
      {holes.map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[(sx * board.width) / 2 - sx * 3.5, 0.01, (sz * board.depth) / 2 - sz * 3.5]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[1.1, 2, 24]} />
          <meshStandardMaterial color="#d8a93b" metalness={1} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** A copper trace: flat runs between pads; lit when live, with charges when it carries the step. */
function Trace({ trace, state, dim, color, speed, animate }: { trace: BoardTrace; state: LinkState; dim: boolean; color: string; speed: number; animate: boolean }) {
  const segments = useMemo(
    () =>
      trace.points.slice(1).map((b, i) => {
        const a = trace.points[i]!;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + trace.width;
        const horizontal = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
        return {
          x: (a[0] + b[0]) / 2,
          z: (a[1] + b[1]) / 2,
          sx: horizontal ? len : trace.width,
          sz: horizontal ? trace.width : len,
        };
      }),
    [trace],
  );
  const lit = state !== 'idle';
  return (
    <group>
      {segments.map((s, i) => (
        <mesh key={i} position={[s.x, 0.03, s.z]} receiveShadow>
          <boxGeometry args={[s.sx, 0.06, s.sz]} />
          <meshStandardMaterial
            color={lit ? color : '#c87a3e'}
            emissive={lit ? color : '#000000'}
            emissiveIntensity={lit ? 0.6 : 0}
            metalness={0.8}
            roughness={0.35}
            transparent={dim && !lit}
            opacity={dim && !lit ? 0.55 : 1}
          />
        </mesh>
      ))}
      {state === 'flow' && animate && <Charges points={trace.points} color={color} speed={speed} />}
    </group>
  );
}

function Charges({ points, color, speed }: { points: BoardTrace['points']; color: string; speed: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const length = useMemo(() => polylineLength(points), [points]);
  useFrame(({ clock }) => {
    refs.current.forEach((m, k) => {
      if (!m) return;
      const d = (clock.elapsedTime * 14 * speed + (k * length) / 3) % Math.max(length, 0.01) || 0;
      const [x, z] = pointAlong(points, d);
      m.position.set(x, 0.35, z);
    });
  });
  return (
    <>
      {[0, 1, 2].map((k) => (
        <mesh
          key={k}
          ref={(m) => {
            refs.current[k] = m;
          }}
        >
          <sphereGeometry args={[0.45, 12, 8]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
        </mesh>
      ))}
    </>
  );
}

/** Ring under the selected or current part; the current one breathes. */
function Halo({ x, z, r, color, pulse }: { x: number; z: number; r: number; color: string; pulse: boolean }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const [t0] = useState(() => performance.now());
  useFrame(() => {
    if (pulse && mat.current) mat.current.opacity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin((performance.now() - t0) / 220));
  });
  return (
    <mesh position={[x, 0.08, z]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[r, r + 0.7, 48]} />
      <meshBasicMaterial ref={mat} color={color} transparent opacity={0.8} />
    </mesh>
  );
}
