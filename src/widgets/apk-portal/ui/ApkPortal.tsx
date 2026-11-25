'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { DownloadApkButton } from '@/features/apk-download';
import { PublishApkForm, ReleaseAdminRow } from '@/features/apk-publish';
import { adminApkReleasesQuery, apkReleasesQuery, ReleaseNotes, type ApkRelease } from '@/entities/apk-release';
import { viewerQuery } from '@/entities/viewer';
import { formatBytes } from '@/shared/lib';

function Checksum({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-zinc-500">SHA-256 del archivo</span>
      <div className="flex items-center gap-2">
        <code className="break-all rounded bg-zinc-100 px-2 py-1 font-mono text-xs dark:bg-zinc-900">{value}</code>
        <button
          type="button"
          onClick={() => void navigator.clipboard?.writeText(value).then(() => setCopied(true))}
          className="shrink-0 text-xs text-zinc-500 hover:underline"
        >
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
    </div>
  );
}

function ReleaseCard({ release, highlight }: { release: ApkRelease; highlight?: boolean }) {
  return (
    <article className={`flex flex-col gap-3 rounded-lg border p-4 ${highlight ? 'border-amber-400' : 'border-zinc-200 dark:border-zinc-800'}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">
          BusCore {release.versionName} <span className="text-sm font-normal text-zinc-500">({release.versionCode})</span>
        </h2>
        <span className="text-sm text-zinc-500">
          {release.channel === 'BETA' ? 'Beta · ' : ''}
          {new Date(release.publishedAt).toLocaleDateString('es')} · {formatBytes(release.sizeBytes)}
          {release.minSdk ? ` · Android ${release.minSdk >= 29 ? '10' : release.minSdk}+` : ''}
        </span>
      </header>
      <ReleaseNotes text={release.releaseNotes} />
      <Checksum value={release.sha256} />
      <DownloadApkButton releaseId={release.id} />
    </article>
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Descargas</h1>
        <p className="text-sm text-zinc-500">
          App de Android de BusCore. Al instalar, Android pedirá permitir instalaciones de esta fuente. La app se actualiza sola desde aquí.
        </p>
      </div>
      {releases.isPending && <p className="text-sm text-zinc-500">Cargando versiones…</p>}
      {releases.isError && <p className="text-sm text-red-600">No tienes acceso a las descargas o no se pudieron cargar.</p>}
      {releases.data?.length === 0 && <p className="text-sm text-zinc-500">Todavía no hay versiones publicadas.</p>}
      {stable[0] && <ReleaseCard release={stable[0]} highlight />}
      {beta[0] && <ReleaseCard release={beta[0]} />}
      {stable.length > 1 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-zinc-600 dark:text-zinc-300">Versiones anteriores ({stable.length - 1})</summary>
          <div className="mt-3 flex flex-col gap-3">
            {stable.slice(1).map((r) => (
              <ReleaseCard key={r.id} release={r} />
            ))}
          </div>
        </details>
      )}
      {canPublish && (
        <section className="flex flex-col gap-3 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h2 className="text-lg font-semibold">Administración</h2>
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
