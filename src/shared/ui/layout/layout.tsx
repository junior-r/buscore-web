import type { HTMLAttributes, ReactNode } from 'react';

type CardTag = 'div' | 'li' | 'article' | 'section' | 'form';

/**
 * Surface card. `interactive` cards lift 2px on hover (use only when the whole card is a link or
 * button); static cards do not move.
 */
export function Card({
  as: Tag = 'div',
  interactive,
  className = '',
  children,
  ...rest
}: { as?: CardTag; interactive?: boolean; className?: string; children: ReactNode } & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`rounded-xl border border-line bg-surface shadow-card ${interactive ? 'lift' : ''} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** Page title block: optional eyebrow and description, actions on the right (below on phones). */
export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow && <p className="text-xs font-medium uppercase tracking-[0.08em] text-accent">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description && <p className="max-w-2xl text-sm text-muted sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{children}</h2>
      {action}
    </div>
  );
}
