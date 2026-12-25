'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Box, Layers, RotateCcw, ScanEye } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { usePrefersReducedMotion } from '@/shared/ui';
import { localized, PARTS, type PackageId } from '../../model/parts';
import { PartObject, StudioLights } from './PartObject';

/**
 * A component in 3D for study: orbit (drag), zoom (wheel / pinch), explode it into its parts,
 * look through the body (x-ray), and tap a part (or pick it in the list) to read what it is and
 * why it matters when diagnosing. Built from the parts catalog, nothing is downloaded.
 */
export function PartViewer({ pkg, label }: { pkg: PackageId; label?: string }) {
  const t = useTranslations('diagrams.part3d');
  const locale = useLocale();
  const reduced = usePrefersReducedMotion();
  const recipe = PARTS.packages[pkg];
  const [explode, setExplode] = useState(0);
  const [xray, setXray] = useState(false);
  const [spin, setSpin] = useState(!reduced);
  const [picked, setPicked] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [view, setView] = useState(0);
  const part = recipe.parts.find((p) => p.id === picked) ?? null;
  const tags = useRef(new Map<string, Callout>());
  // Inner parts only show when the body opens up.
  const shown = (p: (typeof recipe.parts)[number]) => !p.inner || explode >= 0.5 || xray;
  const pick = (id: string) => {
    setPicked(id);
    const p = recipe.parts.find((q) => q.id === id);
    if (p?.inner && explode < 0.5 && !xray) setExplode(0.8);
  };

  const [w, h, d] = recipe.bounds;
  const reach = Math.max(w, h, d) + Math.max(0, ...recipe.parts.map((p) => Math.hypot(...p.explode))) * explode;
  const target: [number, number, number] = [0, h / 2, 0];

  return (
    <div className="flex flex-col gap-3 md:grid md:grid-cols-[1fr_17rem]">
      <div className="flex flex-col gap-2">
        <div className="relative h-[52vh] min-h-72 overflow-hidden rounded-lg border border-line bg-[radial-gradient(circle_at_50%_35%,var(--surface)_0%,var(--surface-3)_100%)]">
          <Canvas
            key={view}
            shadows
            frameloop={spin ? 'always' : 'demand'}
            camera={{
              position: [reach * 1.3, reach * 1.1, reach * 1.5],
              fov: 38,
              near: 0.05,
              far: 2000,
            }}
            onPointerMissed={() => setPicked(null)}
            aria-label={t('canvas', { part: localized(recipe.name, locale) })}
          >
            <StudioLights />
            <PartObject pkg={pkg} label={label} explode={explode} xray={xray} highlight={hovered ?? picked} onPick={setPicked} onHover={setHovered} />
            <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
              <circleGeometry args={[Math.max(w, d) * 2.2, 48]} />
              <shadowMaterial opacity={0.18} />
            </mesh>
            <OrbitControls makeDefault target={target} autoRotate={spin} autoRotateSpeed={1.2} minDistance={Math.max(w, d) * 0.6} maxDistance={reach * 6} />
            <CalloutLayer pkg={pkg} tags={tags} visible={new Set(recipe.parts.filter(shown).map((p) => p.id))} />
          </Canvas>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            {recipe.parts.map((p) => (
              <g
                key={p.id}
                ref={(g) => {
                  const c = tags.current.get(p.id) ?? ({} as Callout);
                  c.leader = g;
                  tags.current.set(p.id, c);
                }}
                style={{ visibility: 'hidden' }}
                className={picked === p.id || hovered === p.id ? 'text-accent' : 'text-ink/50'}
              >
                <polyline fill="none" stroke="currentColor" strokeWidth={1.25} />
                <circle r={3} fill="currentColor" />
              </g>
            ))}
          </svg>
          {recipe.parts.map((p) => (
            <button
              key={p.id}
              type="button"
              tabIndex={-1}
              ref={(el) => {
                const c = tags.current.get(p.id) ?? ({} as Callout);
                c.tag = el;
                tags.current.set(p.id, c);
              }}
              onClick={() => pick(p.id)}
              onPointerEnter={() => setHovered(p.id)}
              onPointerLeave={() => setHovered(null)}
              style={{ visibility: 'hidden' }}
              className={`absolute left-0 top-0 max-w-40 truncate rounded-full border px-2 py-0.5 text-[11px] shadow-card ${
                picked === p.id ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-surface/95 text-ink hover:border-accent'
              }`}
            >
              {localized(p.name, locale)}
            </button>
          ))}
          <p className="pointer-events-none absolute bottom-2 left-3 text-[11px] text-muted">{t('hint')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex min-w-48 flex-1 items-center gap-2">
            <Layers className="size-4 text-accent" aria-hidden />
            <span className="shrink-0 text-muted">{t('explode')}</span>
            <input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </label>
          <Toggle on={xray} onClick={() => setXray((x) => !x)} icon={<ScanEye className="size-3.5" aria-hidden />} label={t('xray')} />
          <Toggle on={spin} onClick={() => setSpin((s) => !s)} icon={<Box className="size-3.5" aria-hidden />} label={t('spin')} />
          <button
            type="button"
            onClick={() => {
              setExplode(0);
              setXray(false);
              setPicked(null);
              setView((v) => v + 1);
            }}
            className="step inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-muted hover:text-ink"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            {t('reset')}
          </button>
        </div>
      </div>

      <aside className="flex flex-col gap-3">
        <div>
          <p className="text-sm font-semibold">{localized(recipe.name, locale)}</p>
          <p className="font-mono text-xs text-muted">{recipe.size}</p>
        </div>
        <ul className="flex flex-col gap-1" aria-label={t('parts')}>
          {recipe.parts.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={picked === p.id}
                onClick={() => pick(p.id)}
                onPointerEnter={() => setHovered(p.id)}
                onPointerLeave={() => setHovered(null)}
                className={`step flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-sm ${
                  picked === p.id ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line bg-surface hover:border-line-strong'
                }`}
              >
                {localized(p.name, locale)}
                {p.inner && <span className="text-[10px] uppercase tracking-wide text-muted">{t('inside')}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div aria-live="polite" className="rounded-lg bg-surface-2 p-3 text-sm">
          {part ? (
            <>
              <p className="font-medium">{localized(part.name, locale)}</p>
              <p className="mt-1 text-muted">{localized(part.about, locale)}</p>
            </>
          ) : (
            <p className="text-muted">{t('pickHint')}</p>
          )}
        </div>
      </aside>
    </div>
  );
}

function Toggle({ on, onClick, icon, label }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`step inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium ${on ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line bg-surface text-muted hover:text-ink'}`}
    >
      {icon}
      {label}
    </button>
  );
}

/** A part's callout: its tag (HTML) and leader line + dot (SVG), moved every rendered frame. */
interface Callout {
  tag: HTMLButtonElement | null;
  leader: SVGGElement | null;
}

/**
 * Exploded-view callouts: each visible part gets a tag in a column at the left or right edge
 * (the side its centre is on), with a leader line to the part. Tags in a column never overlap.
 */
function CalloutLayer({ pkg, tags, visible }: { pkg: PackageId; tags: RefObject<Map<string, Callout>>; visible: ReadonlySet<string> }) {
  const scene = useThree((s) => s.scene);
  const box = useMemo(() => new THREE.Box3(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const root = scene.getObjectByName(pkg);
    if (!root) return;
    const anchors: { id: string; x: number; y: number }[] = [];
    for (const g of root.children) {
      const id = (g.userData as { partId?: string }).partId;
      const c = id ? tags.current.get(id) : undefined;
      if (!id || !c) continue;
      const on = visible.has(id);
      if (c.tag) c.tag.style.visibility = on ? 'visible' : 'hidden';
      if (c.leader) c.leader.style.visibility = on ? 'visible' : 'hidden';
      if (!on) continue;
      box.setFromObject(g).getCenter(v).project(camera);
      anchors.push({ id, x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height });
    }
    const gap = 26;
    for (const left of [true, false]) {
      const column = anchors.filter((a) => a.x < size.width / 2 === left).sort((a, b) => a.y - b.y);
      let next = 14;
      for (const a of column) {
        const c = tags.current.get(a.id)!;
        const tag = c.tag;
        if (!tag) continue;
        const y = Math.max(next, Math.min(a.y - 10, size.height - 30));
        next = y + gap;
        const w = tag.offsetWidth;
        const x = left ? 10 : size.width - 10 - w;
        tag.style.transform = `translate(${x}px, ${y}px)`;
        const ex = left ? x + w : x;
        const ey = y + tag.offsetHeight / 2;
        const knee = left ? ex + 14 : ex - 14;
        c.leader?.querySelector('polyline')?.setAttribute('points', `${ex},${ey} ${knee},${ey} ${a.x},${a.y}`);
        c.leader?.querySelector('circle')?.setAttribute('transform', `translate(${a.x} ${a.y})`);
      }
    }
  });
  return null;
}
