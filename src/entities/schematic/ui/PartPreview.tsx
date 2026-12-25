'use client';

import { Box } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Dialog, Skeleton } from '@/shared/ui';
import { localized, PARTS, type PackageId } from '../model/parts';

// three.js loads only when a 3D view or thumbnail is shown.
const PartViewer = dynamic(() => import('./three/PartViewer').then((m) => m.PartViewer), { ssr: false, loading: () => <Skeleton className="h-[52vh] w-full" /> });

/** Picture of a package (rendered once per package in the browser), or a box icon without WebGL. */
export function PartThumb({ pkg, className = 'size-20' }: { pkg: PackageId; className?: string }) {
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void import('./three/snapshot').then((m) => live && setSrc(m.partSnapshot(pkg)));
    return () => {
      live = false;
    };
  }, [pkg]);
  if (src === undefined) return <Skeleton className={`${className} rounded-md`} />;
  if (src === null)
    return (
      <span className={`${className} flex items-center justify-center rounded-md bg-surface-2 text-muted`}>
        <Box className="size-1/2" aria-hidden />
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser, nothing to optimize
  return <img src={src} alt="" className={`${className} object-contain`} />;
}

/** Hover card of a piece: what it looks like on a real board. */
export function PartHoverCard({ pkg, label }: { pkg: PackageId; label: string }) {
  const locale = useLocale();
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <PartThumb pkg={pkg} className="size-28" />
      <p className="text-xs font-semibold">{label}</p>
      <p className="text-[11px] text-muted">{localized(PARTS.packages[pkg].name, locale)}</p>
    </div>
  );
}

/** "Ver en 3D": opens the part in the 3D study viewer. */
export function Part3dButton({ pkg, label, className = '' }: { pkg: PackageId; label: string; className?: string }) {
  const t = useTranslations('diagrams.part3d');
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`step inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent-strong ${className}`}
      >
        <Box className="size-3.5" aria-hidden />
        {t('open')}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`${label} · ${localized(PARTS.packages[pkg].name, locale)}`} closeLabel={t('close')} wide="xl">
        {open && <PartViewer pkg={pkg} label={label} />}
      </Dialog>
    </>
  );
}
