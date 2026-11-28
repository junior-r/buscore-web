'use client';

import { useEffect, useId, useState } from 'react';
import { useTheme } from '@/shared/lib';

/**
 * Mermaid text → sanitized SVG string. `securityLevel: strict` (no HTML labels, no click
 * handlers; DOMPurify on the output); the library loads only when a diagram is shown. Colors come
 * from the design tokens, so diagrams follow light/dark theme.
 */
export function useMermaidSvg(source: string): { svg: string | null; failed: boolean } {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [state, setState] = useState<{ svg: string | null; failed: boolean }>({ svg: null, failed: false });
  const { resolved } = useTheme();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        const css = getComputedStyle(document.documentElement);
        const v = (name: string) => css.getPropertyValue(name).trim();
        // Mind map branches cycle through these (cScale0…5); text stays readable on each.
        const scale = [v('--accent-soft'), v('--info-soft'), v('--success-soft'), v('--warn-soft'), v('--surface-3'), v('--danger-soft')];
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          flowchart: { curve: 'basis', nodeSpacing: 34, rankSpacing: 48, padding: 12, wrappingWidth: 240, useMaxWidth: true },
          mindmap: { padding: 12, useMaxWidth: true },
          themeVariables: {
            darkMode: resolved === 'dark',
            fontFamily: 'Host Grotesk Variable, system-ui, sans-serif',
            fontSize: '15px',
            background: v('--surface'),
            mainBkg: v('--accent-soft'),
            primaryColor: v('--accent-soft'),
            primaryTextColor: v('--ink'),
            primaryBorderColor: v('--accent'),
            nodeBorder: v('--accent'),
            secondaryColor: v('--info-soft'),
            tertiaryColor: v('--surface-2'),
            clusterBkg: v('--surface-2'),
            clusterBorder: v('--line-strong'),
            edgeLabelBackground: v('--surface'),
            lineColor: v('--muted'),
            textColor: v('--ink'),
            ...Object.fromEntries(scale.flatMap((color, i) => [[`cScale${i}`, color], [`cScaleLabel${i}`, v('--ink')], [`cScale${i + 6}`, color], [`cScaleLabel${i + 6}`, v('--ink')]])),
          },
        });
        const out = await mermaid.render(`m${id}${Math.random().toString(36).slice(2, 8)}`, source);
        if (!cancelled) setState({ svg: out.svg, failed: false });
      } catch {
        if (!cancelled) setState({ svg: null, failed: true });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, source, resolved]);

  return state;
}
