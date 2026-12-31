/**
 * Minimal architectural monochrome SVG crosshair/sketch placeholder
 * rendered when a media slot does not yet have an uploaded asset.
 */
export function SketchPlaceholder({
  label,
  title,
  footer,
}: {
  label: string;
  title?: string;
  footer?: string;
}) {
  return (
    <div className="editorial-frame relative flex h-full w-full flex-col justify-between overflow-hidden p-5">
      <svg
        aria-hidden="true"
        viewBox="0 0 240 300"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
      >
        <line x1="0" y1="0" x2="240" y2="300" stroke="var(--placeholder-muted)" strokeWidth="0.6" strokeDasharray="3 5" />
        <line x1="240" y1="0" x2="0" y2="300" stroke="var(--placeholder-muted)" strokeWidth="0.6" strokeDasharray="3 5" />
        <line x1="120" y1="0" x2="120" y2="300" stroke="var(--placeholder-stroke)" strokeWidth="0.4" />
        <line x1="0" y1="150" x2="240" y2="150" stroke="var(--placeholder-stroke)" strokeWidth="0.4" />
        <rect x="18" y="18" width="204" height="264" fill="none" stroke="var(--placeholder-muted)" strokeWidth="0.6" />
        <path d="M108 150 L132 150 M120 138 L120 162" stroke="var(--fg)" strokeWidth="1" />
      </svg>

      <div className="relative z-10 flex items-center justify-between editorial-index text-[9px] text-[var(--muted)]">
        <span>{label}</span>
        <span>MONO</span>
      </div>

      {title && (
        <div className="relative z-10 my-auto text-center">
          <span className="font-display text-2xl font-bold uppercase text-[var(--fg-soft)] sm:text-3xl">
            {title}
          </span>
        </div>
      )}

      {footer && (
        <div className="relative z-10 flex items-center justify-between border-t border-[var(--border)] pt-2 editorial-index text-[9px] text-[var(--muted)]">
          <span>{footer}</span>
          <span>■</span>
        </div>
      )}
    </div>
  );
}
