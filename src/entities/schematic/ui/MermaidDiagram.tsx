'use client';

import { useEffect, useId, useState } from 'react';
import { useTheme } from '@/shared/lib';
import { Skeleton } from '@/shared/ui';

/**
 * Renders Mermaid text produced by the backend's deterministic renderer. `securityLevel: strict`
 * (no HTML labels, no click handlers); the library loads only when a diagram is shown.
 */
export function MermaidDiagram({ source, title }: { source: string; title: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const { resolved } = useTheme();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        const css = getComputedStyle(document.documentElement);
        const v = (name: string) => css.getPropertyValue(name).trim();
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          themeVariables: {
            darkMode: resolved === 'dark',
            fontFamily: 'Host Grotesk Variable, system-ui, sans-serif',
            background: v('--surface'),
            primaryColor: v('--accent-soft'),
            primaryTextColor: v('--ink'),
            primaryBorderColor: v('--accent'),
            secondaryColor: v('--info-soft'),
            tertiaryColor: v('--surface-2'),
            lineColor: v('--muted'),
            textColor: v('--ink'),
          },
        });
        const out = await mermaid.render(`m${id}`, source);
        if (!cancelled) setSvg(out.svg);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, source, resolved]);

  if (failed) return <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-xs">{source}</pre>;
  if (!svg) return <Skeleton className="h-48 w-full rounded-lg" />;
  // mermaid with securityLevel "strict" sanitizes its SVG output (DOMPurify).
  return <figure role="img" aria-label={title} className="animate-fade overflow-x-auto [&_svg]:mx-auto" dangerouslySetInnerHTML={{ __html: svg }} />;
}
