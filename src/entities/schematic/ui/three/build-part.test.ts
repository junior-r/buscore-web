// @vitest-environment node
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PARTS, packageFor, type PackageId } from '../../model/parts';
import { applyPartView, buildPart, disposePart } from './build-part';

const ids = Object.keys(PARTS.packages) as PackageId[];

describe('parts catalog contract', () => {
  it('is parts.v1 with a recipe whose materials exist for every package', () => {
    expect(PARTS.schema).toBe('parts.v1');
    expect(ids.length).toBeGreaterThan(15);
    for (const id of ids) for (const p of PARTS.packages[id].parts) for (const s of p.shapes) expect(PARTS.materials[s.material], `${id}.${p.id}`).toBeDefined();
  });

  it('falls back from package to symbol to node type', () => {
    expect(packageFor({ package: 'BGA', symbol: 'IC', type: 'IC' })).toBe('BGA');
    expect(packageFor({ package: null, symbol: 'INDUCTOR', type: 'COMPONENT' })).toBe('POWER_INDUCTOR');
    expect(packageFor({ package: null, symbol: null, type: 'RAIL' })).toBe('TEST_POINT');
  });
});

describe('buildPart', () => {
  it('builds every package with one group per part and meshes tagged with their part', () => {
    for (const id of ids) {
      const root = buildPart(id, 'U1');
      expect(root.children).toHaveLength(PARTS.packages[id].parts.length);
      let meshes = 0;
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          meshes++;
          expect(typeof o.userData.partId).toBe('string');
        }
      });
      expect(meshes, id).toBeGreaterThan(0);
    }
  });

  it('draws repeated shapes (pins, balls) as one instanced mesh', () => {
    const header = buildPart('HEADER');
    const pins = header.children.find((c) => c.userData.partId === 'pins')!;
    const inst = pins.children.find((c) => c instanceof THREE.InstancedMesh) as THREE.InstancedMesh;
    expect(inst.count).toBe(4);
  });

  it('shares geometry between built parts and keeps it on dispose', () => {
    const a = buildPart('CHIP_RESISTOR');
    const b = buildPart('CHIP_RESISTOR');
    const geoOf = (g: THREE.Object3D) => (g.children[0]!.children[0] as THREE.Mesh).geometry;
    expect(geoOf(a)).toBe(geoOf(b));
    disposePart(a);
    expect(geoOf(b).attributes.position).toBeDefined();
  });

  it('explodes, makes outer parts see-through and highlights one part', () => {
    const root = buildPart('TO_252');
    applyPartView(root, {
      explode: 1,
      xray: true,
      highlight: 'die',
      glow: null,
    });
    const body = root.children.find((c) => c.userData.partId === 'body')!;
    expect(body.position.y).toBe(4);
    const bodyMat = (body.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
    expect(bodyMat.opacity).toBeLessThan(0.5);
    const die = root.children.find((c) => c.userData.partId === 'die')!;
    expect(((die.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity).toBeGreaterThan(0);
    applyPartView(root, {
      explode: 0,
      xray: false,
      highlight: null,
      glow: null,
    });
    expect(body.position.y).toBe(0);
    expect(bodyMat.opacity).toBe(1);
  });
});
