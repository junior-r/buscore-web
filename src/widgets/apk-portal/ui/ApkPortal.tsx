'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { DownloadApkButton } from '@/features/apk-download';
import { PublishApkForm, ReleaseAdminRow } from '@/features/apk-publish';
import { adminApkReleasesQuery, apkReleasesQuery, ReleaseNotes, type ApkRelease } from '@/entities/apk-release';
import { viewerQuery } from '@/entities/viewer';
import { formatBytes } from '@/shared/lib';
import { Badge, Card, EmptyState, Notice, PageHeader, SkeletonList } from '@/shared/ui';
import { Check, ChevronDown, Copy, Smartphone } from 'lucide-react';

function Checksum({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted">SHA-256 del archivo</span>
      <div className="flex items-center gap-2 rounded-lg bg-surface-2 p-2 pl-3">
        <code className="min-w-0 flex-1 break-all font-mono text-xs text-ink">{value}</code>
        <button
          type="button"
          onClick={() =>
            void navigator.clipboard?.writeText(value).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            })
          }
          aria-label={copied ? 'Copiado' : 'Copiar SHA-256'}
          className={`step flex size-9 shrink-0 items-center justify-center rounded-md ${copied ? 'bg-success-soft text-success' : 'text-muted hover:bg-surface hover:text-ink'}`}
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        </button>
      </div>
    </div>
  );
}

function ReleaseCard({ release, highlight }: { release: ApkRelease; highlight?: boolean }) {
  return (
    <Card as="article" className={`flex flex-col gap-4 p-5 sm:p-6 ${highlight ? 'border-accent/50 ring-4 ring-accent/10' : ''}`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-fresh text-accent-ink">
            <Smartphone className="size-6" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-semibold">
              BusCore {release.versionName} <span className="text-sm font-normal text-muted">({release.versionCode})</span>
            </h2>
            <p className="text-sm text-muted">
              {new Date(release.publishedAt).toLocaleDateString('es')} · {formatBytes(release.sizeBytes)}
              {release.minSdk ? ` · Android ${release.minSdk >= 29 ? '10' : release.minSdk}+` : ''}
            </p>
          </div>
        </div>
        {highlight ? <Badge tone="success" dot>Última versión</Badge> : release.channel === 'BETA' ? <Badge tone="info">Beta</Badge> : null}
      </header>
      <ReleaseNotes text={release.releaseNotes} />
      <Checksum value={release.sha256} />
      <DownloadApkButton releaseId={release.id} />
    </Card>
  );
}

/** /downloads: private APK portal (no Play Store). Admins also publish and manage releases here. */
export function ApkPortal() {
  const viewer = useQuery(viewerQuery());
  const releases = useQuery(apkReleasesQuery());
  const canPublish = viewer.data?.permissions.includes('apk:publish') ?? false;
  const admin = useQuery(adminApkReleasesQuery(canPublish));

  const stable = releases.data?.filter((r) => r.channel === 'STABLE') ?? [];
  const beta = releases.data?.filter((r) => r.channel === 'BETA') ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Descargas" title="App de Android" description="Al instalar, Android pedirá permitir instalaciones de esta fuente. Después la app se actualiza sola desde aquí." />
      {releases.isPending && <SkeletonList rows={1} className="h-64" label="Cargando versiones…" />}
      {releases.isError && <Notice tone="danger">No tienes acceso a las descargas o no se pudieron cargar.</Notice>}
      {releases.data?.length === 0 && (
        <EmptyState icon={<Smartphone />} title="Todavía no hay versiones publicadas" />
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {stable[0] && <ReleaseCard release={stable[0]} highlight />}
        {beta[0] && <ReleaseCard release={beta[0]} />}
      </div>
      {stable.length > 1 && (
        <details className="group rounded-xl border border-line bg-surface p-4 text-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
            Versiones anteriores ({stable.length - 1})
            <ChevronDown className="size-4 text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden />
          </summary>
          <div className="mt-4 flex flex-col gap-3">
            {stable.slice(1).map((r) => (
              <ReleaseCard key={r.id} release={r} />
            ))}
          </div>
        </details>
      )}
      {canPublish && (
        <section className="flex flex-col gap-4 border-t border-line pt-8" aria-labelledby="apk-admin">
          <h2 id="apk-admin" className="text-lg font-semibold">
            Administración
          </h2>
          <PublishApkForm />
          <ul className="flex flex-col gap-2">
            {admin.data?.map((r) => (
              <ReleaseAdminRow key={r.id} release={r} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
