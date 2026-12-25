'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Box, Layers, RotateCcw, ScanEye } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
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
          </Canvas>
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
                onClick={() => {
                  setPicked(p.id);
                  // Inner parts only show when the body opens up.
                  if (p.inner && explode < 0.5 && !xray) setExplode(0.8);
                }}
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
