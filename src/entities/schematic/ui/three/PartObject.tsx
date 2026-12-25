'use client';

import { useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import type { PackageId } from '../../model/parts';
import { applyPartView, buildPart, disposePart, type PartMeshData } from './build-part';

/** A catalog package in a scene; parts are pickable (tap) and hoverable. */
export function PartObject({
  pkg,
  label,
  explode = 0,
  xray = false,
  highlight = null,
  glow = null,
  onPick,
  onHover,
  position,
  scale = 1,
}: {
  pkg: PackageId;
  label?: string;
  explode?: number;
  xray?: boolean;
  highlight?: string | null;
  glow?: string | null;
  /** Tapped part id (the whole piece on a board). */
  onPick?: (partId: string) => void;
  onHover?: (partId: string | null) => void;
  position?: [number, number, number];
  scale?: number;
}) {
  const group = useMemo(() => buildPart(pkg, label), [pkg, label]);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => () => disposePart(group), [group]);
  useLayoutEffect(() => {
    applyPartView(group, { explode, xray, highlight, glow });
    invalidate();
  }, [group, explode, xray, highlight, glow, invalidate]);

  const partOf = (e: ThreeEvent<PointerEvent | MouseEvent>) => (e.object.userData as Partial<PartMeshData>).partId ?? null;
  return (
    <primitive
      object={group}
      position={position}
      scale={scale}
      onClick={
        onPick &&
        ((e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          const id = partOf(e);
          if (id) onPick(id);
        })
      }
      onPointerOver={
        onHover &&
        ((e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover(partOf(e));
          document.body.style.cursor = 'pointer';
        })
      }
      onPointerOut={
        onHover &&
        (() => {
          onHover(null);
          document.body.style.cursor = '';
        })
      }
    />
  );
}

/** Soft studio light that needs no downloaded environment map. */
export function StudioLights() {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#3a4a44', 1.1]} />
      <directionalLight position={[30, 60, 40]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-40, 25, -30]} intensity={0.7} />
    </>
  );
}
