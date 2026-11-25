'use client';

import { useEffect, useId, useState } from 'react';

/**
 * Renders Mermaid text produced by the backend's deterministic renderer. `securityLevel: strict`
 * (no HTML labels, no click handlers); the library loads only when a diagram is shown.
 */
export function MermaidDiagram({ source, title }: { source: string; title: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'neutral' });
        const out = await mermaid.render(`m${id}`, source);
        if (!cancelled) setSvg(out.svg);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, source]);

  if (failed) return <pre className="overflow-x-auto rounded-md bg-zinc-100 p-3 text-xs dark:bg-zinc-900">{source}</pre>;
  if (!svg) return <p className="text-sm text-zinc-500">Dibujando…</p>;
  // mermaid with securityLevel "strict" sanitizes its SVG output (DOMPurify).
  return <figure role="img" aria-label={title} className="overflow-x-auto" dangerouslySetInnerHTML={{ __html: svg }} />;
}
