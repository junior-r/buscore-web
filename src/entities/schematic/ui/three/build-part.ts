import * as THREE from 'three';
import { PARTS, type PackageId, type PartShape } from '../../model/parts';

/** What a mesh belongs to (for picking and highlighting). */
export interface PartMeshData {
  readonly partId: string;
  readonly inner: boolean;
}

/** One built part: its group sits at `explode × t` from its rest place. */
interface PartGroupData {
  readonly partId: string;
  readonly inner: boolean;
  readonly explode: THREE.Vector3;
}

/**
 * Geometries are shared by every built part with the same shape (a board with 12 capacitors
 * uploads one cylinder). Flagged `shared` so `disposePart` keeps them; the catalog is small and
 * fixed, so the cache stays bounded.
 */
const geometries = new Map<string, THREE.BufferGeometry>();

function geometry(s: PartShape): THREE.BufferGeometry {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- placement and look are not part of the form
  const { at, material, repeat, ...form } = s;
  const key = JSON.stringify(form);
  let g = geometries.get(key);
  if (!g) {
    g = newGeometry(s);
    g.userData.shared = true;
    geometries.set(key, g);
  }
  return g;
}

function newGeometry(s: PartShape): THREE.BufferGeometry {
  switch (s.kind) {
    case 'box':
      return new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]);
    case 'cylinder': {
      const g = new THREE.CylinderGeometry(s.r2 ?? s.r, s.r, s.h, 28);
      if (s.axis === 'x') g.rotateZ(Math.PI / 2);
      if (s.axis === 'z') g.rotateX(Math.PI / 2);
      return g;
    }
    case 'sphere':
      return new THREE.SphereGeometry(s.r, 14, 10);
    case 'torus': {
      // TorusGeometry lies in the XY plane (axis z).
      const g = new THREE.TorusGeometry(s.r, s.tube, 12, 36);
      if (s.axis === 'y') g.rotateX(Math.PI / 2);
      if (s.axis === 'x') g.rotateY(Math.PI / 2);
      return g;
    }
  }
}

function material(id: string): THREE.MeshStandardMaterial {
  const spec = PARTS.materials[id] ?? {
    color: '#888888',
    metalness: 0.2,
    roughness: 0.6,
    opacity: 1,
  };
  return new THREE.MeshStandardMaterial({
    color: spec.color,
    metalness: spec.metalness,
    roughness: spec.roughness,
    transparent: spec.opacity < 1,
    opacity: spec.opacity,
  });
}

/** The part's printed label (marking) as a texture; null where there is no 2D canvas (tests). */
function markingMesh(text: string, width: number): THREE.Mesh | null {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return null;
  canvas.width = 512;
  canvas.height = 128;
  ctx.fillStyle = '#d7dadf';
  ctx.font = '600 64px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.length > 12 ? `${text.slice(0, 11)}…` : text, 256, 64, 490);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width / 4),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/**
 * Builds a package from the catalog as a three.js group (one child group per part, meshes tagged
 * with their part id). `label` is printed on parts that have a marking spot.
 */
export function buildPart(pkg: PackageId, label?: string): THREE.Group {
  const recipe = PARTS.packages[pkg];
  const root = new THREE.Group();
  root.name = pkg;
  for (const p of recipe.parts) {
    const group = new THREE.Group();
    group.userData = {
      partId: p.id,
      inner: p.inner,
      explode: new THREE.Vector3(...p.explode),
    } satisfies PartGroupData;
    // One material per part, so highlighting or see-through applies to that part only.
    const mats = new Map<string, THREE.MeshStandardMaterial>();
    for (const s of p.shapes) {
      const mat = mats.get(s.material) ?? material(s.material);
      mats.set(s.material, mat);
      const geo = geometry(s);
      const n = s.repeat?.count ?? 1;
      const step = s.repeat?.step ?? [0, 0, 0];
      // Repeated shapes (pins, pads, fins) are one instanced draw call instead of n meshes.
      const mesh = n > 1 ? new THREE.InstancedMesh(geo, mat, n) : new THREE.Mesh(geo, mat);
      if (mesh instanceof THREE.InstancedMesh) {
        const m = new THREE.Matrix4();
        for (let i = 0; i < n; i++) mesh.setMatrixAt(i, m.makeTranslation(s.at[0] + step[0] * i, s.at[1] + step[1] * i, s.at[2] + step[2] * i));
        mesh.computeBoundingSphere();
      } else {
        mesh.position.set(...s.at);
      }
      mesh.userData = { partId: p.id, inner: p.inner } satisfies PartMeshData;
      mesh.castShadow = true;
      group.add(mesh);
    }
    root.add(group);
  }
  if (recipe.marking && label) {
    const mark = markingMesh(label, recipe.marking.width);
    if (mark) {
      mark.position.set(...recipe.marking.at);
      mark.position.y += 0.01;
      // The marking travels with the body when exploded.
      const body = root.children.find((c) => !(c.userData as PartGroupData).inner);
      body?.add(mark);
    }
  }
  return root;
}

export interface PartView {
  /** 0 = assembled, 1 = fully exploded. */
  readonly explode: number;
  /** Outer parts see-through, so the inside shows. */
  readonly xray: boolean;
  /** Part to highlight (tapped or hovered). */
  readonly highlight: string | null;
  /** Glow of the whole part (simulation state), null = none. */
  readonly glow: string | null;
}

/** Applies explode / see-through / highlight to a built part (mutates it, no rebuild). */
export function applyPartView(root: THREE.Group, view: PartView): void {
  for (const child of root.children) {
    const data = child.userData as PartGroupData;
    child.position.copy(data.explode).multiplyScalar(view.explode);
    child.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial)) return;
      const mat = o.material;
      const base = (mat.userData.baseOpacity as number | undefined) ?? mat.opacity;
      mat.userData.baseOpacity = base;
      const seeThrough = view.xray && !data.inner;
      mat.transparent = seeThrough || base < 1;
      mat.opacity = seeThrough ? Math.min(base, 0.18) : base;
      mat.depthWrite = !seeThrough;
      const lit = view.highlight === data.partId ? '#2dd4bf' : view.glow;
      mat.emissive.set(lit ?? '#000000');
      mat.emissiveIntensity = view.highlight === data.partId ? 0.55 : lit ? 0.35 : 0;
    });
  }
}

/** Frees GPU memory of a built part (geometries, materials, marking textures). */
export function disposePart(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (!(o.geometry as THREE.BufferGeometry).userData.shared) o.geometry.dispose();
    if (o instanceof THREE.InstancedMesh) o.dispose();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
      m.dispose();
    }
  });
}
