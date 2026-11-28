'use client';

import { Skeleton } from '@/shared/ui';
import { useMermaidSvg } from './use-mermaid-svg';

/**
 * Inline Mermaid diagram (backend's deterministic renderer). Scales to the card width; the
 * full-size, zoomable view is `DiagramViewer`.
 */
export function MermaidDiagram({ source, title, className = '' }: { source: string; title: string; className?: string }) {
  const { svg, failed } = useMermaidSvg(source);
  if (failed) return <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-xs">{source}</pre>;
  if (!svg) return <Skeleton className="h-56 w-full rounded-lg" />;
  // mermaid with securityLevel "strict" sanitizes its SVG output (DOMPurify).
  return (
    <figure
      role="img"
      aria-label={title}
      className={`animate-fade overflow-hidden [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-h-[28rem] [&_svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
