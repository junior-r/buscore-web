import * as THREE from 'three';
import { PARTS, type PackageId } from '../../model/parts';
import { buildPart, disposePart } from './build-part';

const SIZE = 256;
const cache = new Map<PackageId, string | null>();
let renderer: THREE.WebGLRenderer | null | undefined;

/** One offscreen renderer for every thumbnail (browsers cap live WebGL contexts at ~16). */
function getRenderer(): THREE.WebGLRenderer | null {
  if (renderer !== undefined) return renderer;
  try {
    const r = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      canvas: document.createElement('canvas'),
    });
    r.setSize(SIZE, SIZE, false);
    r.setClearColor(0x000000, 0);
    renderer = r;
  } catch {
    renderer = null; // No WebGL: callers show the schematic symbol instead.
  }
  return renderer;
}

/** A 3/4 picture of a package (PNG data URL), or null without WebGL. Cached per package. */
export function partSnapshot(pkg: PackageId): string | null {
  if (cache.has(pkg)) return cache.get(pkg)!;
  const r = getRenderer();
  if (!r) return null;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#3a4a44', 1.2));
  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(30, 60, 40);
  scene.add(sun);
  const part = buildPart(pkg);
  scene.add(part);
  const [w, h, d] = PARTS.packages[pkg].bounds;
  const span = Math.max(w, h, d);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 1000);
  camera.position.set(span * 1.25, span * 1.05, span * 1.45);
  camera.lookAt(0, h / 2, 0);
  r.render(scene, camera);
  const url = r.domElement.toDataURL('image/png');
  disposePart(part);
  cache.set(pkg, url);
  return url;
}
