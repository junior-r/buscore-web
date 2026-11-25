/** BusCore mark: a chip with bus traces on the accent → fresh gradient (CSS, so every copy renders). */
export function BrandMark({ className = 'size-8' }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-[28%] bg-gradient-to-br from-accent to-fresh text-accent-ink ${className}`}>
      <svg viewBox="0 0 32 32" className="size-full">
        <rect x="10" y="10" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M4 13h6M4 19h6M22 13h6M22 19h6M13 4v6M19 22v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="16" cy="16" r="1.8" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark />
      <span className="text-lg font-semibold tracking-tight">
        Bus<span className="text-accent">Core</span>
      </span>
    </span>
  );
}
