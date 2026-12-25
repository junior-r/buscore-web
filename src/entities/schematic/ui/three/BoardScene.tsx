'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { RotateCw, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { usePrefersReducedMotion } from '@/shared/ui';
import { buildBoard, clampToBoard, pointAlong, polylineLength, type Board, type BoardPart, type BoardTrace, type Placement } from '../../model/board';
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
  const t = useTranslations('diagrams.stage');
  const reduced = usePrefersReducedMotion();
  // Pieces the student moved or turned; dropped when another graph comes in.
  const [moved, setMoved] = useState<{ layout: GraphLayout; map: ReadonlyMap<string, Placement> }>({ layout, map: new Map() });
  const placement = moved.layout === layout ? moved.map : NO_MOVES;
  const board = useMemo(() => buildBoard(layout, packageOf, placement), [layout, packageOf, placement]);
  const colors = useMemo(
    () => ({
      accent: token('--accent', '#0a7c80'),
      warn: token('--warn', '#a8620a'),
      info: token('--info', '#1c74b8'),
    }),
    [],
  );
  const edgeById = useMemo(() => new Map(layout.edges.map((e) => [e.index, e])), [layout]);
  const linkOf = (tr: BoardTrace): LinkState => {
    const e = edgeById.get(tr.index);
    return e && links ? links(e) : 'idle';
  };
  const animating = !reduced && (board.traces.some((tr) => linkOf(tr) !== 'idle') || current !== null);
  const span = Math.max(board.width, board.depth);
  // Screens are landscape: a top-to-bottom board is turned so its long side runs left to right.
  const turned = board.depth > board.width * 1.15;
  const [w, d] = turned ? [board.depth, board.width] : [board.width, board.depth];

  const place = (id: string, change: (p: BoardPart) => Placement) => {
    const part = board.parts.find((p) => p.id === id);
    if (!part) return;
    const next = change(part);
    const [x, z] = clampToBoard(board, next.x, next.z);
    setMoved({ layout, map: new Map(placement).set(id, { x, z, rot: ((next.rot % 4) + 4) % 4 }) });
  };
  const rotate = (id: string) => place(id, (p) => ({ x: p.x, z: p.z, rot: p.rot + 1 }));
  /** Arrow keys move the focused piece 2 mm the way the arrow points on screen. */
  const nudge = (id: string, key: string) => {
    const [right, down] = ({ ArrowRight: [2, 0], ArrowLeft: [-2, 0], ArrowDown: [0, 2], ArrowUp: [0, -2] } as const)[key as 'ArrowUp'] ?? [0, 0];
    // Screen → board: the turned board maps screen right to +z and screen down to −x.
    const [dx, dz] = turned ? [-down, right] : [right, down];
    place(id, (p) => ({ x: p.x + dx, z: p.z + dz, rot: p.rot }));
  };

  // Labels live in a plain HTML layer over the canvas (drei Html mounts extra React roots that
  // React 19 fails to unmount when the board closes); LabelLayer moves them every rendered frame.
  const labels = useRef(new Map<string, HTMLButtonElement>());
  // Screen point → board mm, set by BoardProjector inside the canvas (labels drag their part).
  const toBoard = useRef<((clientX: number, clientY: number) => THREE.Vector3 | null) | null>(null);
  const labelDrag = useRef<{ id: string; dx: number; dz: number; x0: number; y0: number; moved: boolean } | null>(null);
  const selectedPart = board.parts.find((p) => p.id === selected) ?? null;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        key={`${camera}-${resetKey}`}
        shadows
        // Sharp on high-density screens without paying for 3× pixels.
        dpr={[1, 2]}
        frameloop={animating ? 'always' : 'demand'}
        camera={{ position: [0, span, span], fov: FOV, near: 0.1, far: 5000 }}
        onPointerMissed={() => selected && onSelect(selected)}
      >
        <color attach="background" args={[token('--surface-3', '#e3ebe9')]} />
        <StudioLights />
        <FitCamera width={w} depth={d} view={camera} />
        <group rotation-y={turned ? Math.PI / 2 : 0}>
          <BoardProjector into={toBoard} />
          <Pcb board={board} />
          {board.traces.map((tr) => (
            <Trace key={tr.index} trace={tr} state={linkOf(tr)} dim={!!states} color={tr.type === 'SIGNAL' || tr.type === 'ENABLES' ? colors.info : colors.warn} speed={speed} animate={!reduced} />
          ))}
          {board.parts.map((p) => {
            const state = states?.get(p.id) ?? 'idle';
            const glow = state === 'pulse' ? colors.warn : state === 'high' || state === 'low' ? colors.accent : null;
            return (
              <group key={p.id}>
                <DraggablePart part={p} label={labelOf(p.id)} glow={glow} onSelect={() => onSelect(p.id)} onMove={(x, z) => place(p.id, () => ({ x, z, rot: p.rot }))} />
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
            onClick={() => {
              // The click that ends a label drag only drops the part.
              if (labelDrag.current?.moved) labelDrag.current = null;
              else onSelect(p.id);
            }}
            onPointerDown={(e) => {
              const at = toBoard.current?.(e.clientX, e.clientY);
              if (!at) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              labelDrag.current = { id: p.id, dx: p.x - at.x, dz: p.z - at.z, x0: e.clientX, y0: e.clientY, moved: false };
            }}
            onPointerMove={(e) => {
              const drag = labelDrag.current;
              if (!drag || drag.id !== p.id) return;
              if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
              drag.moved = true;
              const at = toBoard.current?.(e.clientX, e.clientY);
              if (at) place(p.id, () => ({ x: at.x + drag.dx, z: at.z + drag.dz, rot: p.rot }));
            }}
            onPointerUp={() => {
              if (labelDrag.current && !labelDrag.current.moved) labelDrag.current = null;
            }}
            onKeyDown={(e) => {
              if (e.key === 'r' || e.key === 'R') rotate(p.id);
              else if (e.key.startsWith('Arrow')) nudge(p.id, e.key);
              else return;
              e.preventDefault();
            }}
            aria-label={describe(p.id)}
            aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight R"
            // Hidden until LabelLayer places it (first rendered frame).
            style={{ visibility: 'hidden' }}
            className={`absolute left-0 top-0 cursor-grab touch-none select-none whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] shadow-card ${
              selected === p.id ? 'border-accent bg-accent text-accent-ink' : lit ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line bg-surface/90 text-ink'
            }`}
          >
            {labelOf(p.id)}
          </button>
        );
      })}
      <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
        {selectedPart && (
          <button
            type="button"
            onClick={() => rotate(selectedPart.id)}
            className="step inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3 py-1.5 text-xs text-ink shadow-card"
          >
            <RotateCw className="size-3.5" aria-hidden />
            {t('rotatePiece', { piece: labelOf(selectedPart.id) })}
          </button>
        )}
        {placement.size > 0 && (
          <button
            type="button"
            onClick={() => setMoved({ layout, map: NO_MOVES })}
            className="step inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3 py-1.5 text-xs text-muted shadow-card hover:text-ink"
          >
            <Undo2 className="size-3.5" aria-hidden />
            {t('resetPieces')}
          </button>
        )}
      </div>
    </div>
  );
}

/** Hands the labels a screen → board (mm) mapping through the board group, as it is turned. */
function BoardProjector({ into }: { into: RefObject<((clientX: number, clientY: number) => THREE.Vector3 | null) | null> }) {
  const get = useThree((s) => s.get);
  const ref = useRef<THREE.Group>(null);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  useImperativeHandle(
    into,
    () => (clientX: number, clientY: number) => {
      const { camera, gl } = get();
      const board = ref.current?.parent;
      const rect = gl.domElement.getBoundingClientRect();
      if (!board || !rect.width) return null;
      ray.setFromCamera(new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), camera);
      const hit = ray.ray.intersectPlane(FLOOR, new THREE.Vector3());
      return hit ? board.worldToLocal(hit) : null;
    },
    [get, ray],
  );
  return <group ref={ref} />;
}

const NO_MOVES: ReadonlyMap<string, Placement> = new Map();
const FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/**
 * A part the student can drag across the board (orbit pauses while dragging) and tap to
 * inspect. Its position and quarter turn come from the board, so traces follow it.
 */
function DraggablePart({ part, label, glow, onSelect, onMove }: { part: BoardPart; label: string; glow: string | null; onSelect: () => void; onMove: (x: number, z: number) => void }) {
  const get = useThree((s) => s.get);
  /** Orbit pauses while a part is dragged (the drag would also turn the camera). */
  const orbit = (on: boolean) => {
    const controls = get().controls as unknown as { enabled: boolean } | null;
    if (controls) controls.enabled = on;
  };
  const ref = useRef<THREE.Group>(null);
  const drag = useRef<{ dx: number; dz: number } | null>(null);
  /** Pointer ray on the board surface, in board coordinates (the parent group may be turned). */
  const onBoard = (e: ThreeEvent<PointerEvent>) => {
    const parent = ref.current?.parent;
    const hit = parent && e.ray.intersectPlane(FLOOR, new THREE.Vector3());
    return parent && hit ? parent.worldToLocal(hit) : null;
  };
  return (
    <group
      ref={ref}
      position={[part.x, 0, part.z]}
      rotation-y={(part.rot * Math.PI) / 2}
      onPointerDown={(e) => {
        const at = onBoard(e);
        if (!at) return;
        e.stopPropagation();
        (e.target as Element).setPointerCapture(e.pointerId);
        drag.current = { dx: part.x - at.x, dz: part.z - at.z };
        orbit(false);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const at = onBoard(e);
        if (at) onMove(at.x + drag.current.dx, at.z + drag.current.dz);
      }}
      onPointerUp={(e) => {
        if (!drag.current) return;
        drag.current = null;
        (e.target as Element).releasePointerCapture(e.pointerId);
        orbit(true);
      }}
    >
      <PartObject pkg={part.pkg} label={label} scale={part.scale} glow={glow} onPick={onSelect} />
    </group>
  );
}

/**
 * Projects each label's 3D anchor to the canvas and moves its HTML button there (no React
 * render). Labels that would cover one already placed are lifted above it, nearest first.
 */
function LabelLayer({ labels, anchors, turned }: { labels: RefObject<Map<string, HTMLButtonElement>>; anchors: readonly { id: string; x: number; y: number; z: number }[]; turned: boolean }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    const items = anchors
      .map((a) => {
        // Same turn as the board group (rotation about y by π/2: x' = z, z' = -x).
        v.set(turned ? a.z : a.x, a.y, turned ? -a.x : a.z).project(camera);
        return { id: a.id, x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, depth: v.z };
      })
      .sort((p, q) => p.depth - q.depth);
    for (const it of items) {
      const el = labels.current.get(it.id);
      if (!el) continue;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      let y = it.y;
      for (let tries = 0; tries < 6; tries++) {
        const clash = placed.find((r) => Math.abs(r.x - it.x) < (r.w + w) / 2 + 2 && Math.abs(r.y - y) < h + 2);
        if (!clash) break;
        y = clash.y - h - 3;
      }
      placed.push({ x: it.x, y, w, h });
      el.style.visibility = it.depth > 1 ? 'hidden' : 'visible';
      el.style.transform = `translate(${it.x}px, ${y}px) translate(-50%, -100%)`;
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

/** A copper trace: flat runs between pads, merged into one mesh; lit when live, charges run when it carries current. */
function Trace({ trace, state, dim, color, speed, animate }: { trace: BoardTrace; state: LinkState; dim: boolean; color: string; speed: number; animate: boolean }) {
  const geometry = useMemo(() => {
    const runs = trace.points.slice(1).map((b, i) => {
      const a = trace.points[i]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + trace.width;
      const horizontal = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
      return new THREE.BoxGeometry(horizontal ? len : trace.width, 0.06, horizontal ? trace.width : len).translate((a[0] + b[0]) / 2, 0.03, (a[1] + b[1]) / 2);
    });
    const merged = runs.length ? mergeGeometries(runs) : null;
    for (const r of runs) r.dispose();
    return merged;
  }, [trace]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  const lit = state !== 'idle';
  if (!geometry) return null;
  return (
    <group>
      <mesh geometry={geometry} receiveShadow>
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
      {/* The step's own wire carries a fast stream; other live wires a slow, steady one. */}
      {lit && animate && <Charges points={trace.points} color={color} speed={state === 'flow' ? speed : speed * 0.35} />}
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
