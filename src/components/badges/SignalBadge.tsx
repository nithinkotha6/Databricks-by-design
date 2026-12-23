import { cn } from "@/lib/cn";

/**
 * Signals — Visual Bible 2.3. Each signal has one fixed glyph. In the light theme a badge is
 * always fill + glyph + 1 px outline in the text color; the outline lifts low-contrast fills.
 */
export type Signal = "success" | "warning" | "danger" | "info" | "skipped";

const LABEL: Record<Signal, string> = {
  success: "Success",
  warning: "Warning",
  danger: "Danger",
  info: "Info",
  skipped: "Skipped",
};

/** The signal's fixed glyph, drawn in currentColor on a 16-unit grid. */
export function SignalGlyph({ signal, size = 16, className }: { signal: Signal | "hold"; size?: number; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className={className} aria-hidden>
      {signal === "success" && <path d="m3.5 8.5 3 3 6-7" {...common} />}
      {signal === "warning" && <path d="M8 2.5 14 13H2Z" fill="currentColor" />}
      {signal === "danger" && (
        <>
          <path d="M5.5 1.75h5l3.75 3.75v5l-3.75 3.75h-5L1.75 10.5v-5Z" fill="currentColor" />
          <path d="m5.75 5.75 4.5 4.5m0-4.5-4.5 4.5" stroke="var(--surface-panel)" strokeWidth={1.5} strokeLinecap="round" />
        </>
      )}
      {signal === "info" && <circle cx="8" cy="8" r="4" fill="currentColor" />}
      {signal === "skipped" && (
        <>
          <circle cx="8" cy="8" r="5.5" {...common} />
          <path d="m4.2 11.8 7.6-7.6" {...common} />
        </>
      )}
      {signal === "hold" && <path d="M6 4v8M10 4v8" {...common} strokeWidth={2} />}
    </svg>
  );
}

/**
 * Signal badge.
 * - `fill`: a filled disc with the glyph, outlined in the text color (andon-style status dot).
 * - `tint`: tint background, 1 px outline and glyph in the text color, optional `mono-s` text
 *   (the check-ring caption badge, screen spec A.7).
 */
export function SignalBadge({
  signal,
  children,
  variant = "tint",
  size = 16,
  className,
}: {
  signal: Signal;
  children?: React.ReactNode;
  variant?: "fill" | "tint";
  size?: number;
  className?: string;
}) {
  if (variant === "fill") {
    return (
      <span
        data-signal={signal}
        role="img"
        aria-label={typeof children === "string" ? children : LABEL[signal]}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full border border-tone bg-tone-fill",
          signal === "skipped" && "opacity-(--ghost-opacity)",
          className,
        )}
        style={{ width: size, height: size }}
      >
        <SignalGlyph signal={signal} size={size - 4} className={signal === "warning" ? "text-tone" : "text-oat-0"} />
      </span>
    );
  }
  return (
    <span
      data-signal={signal}
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-1 border border-tone bg-tone-bg px-1.5 type-mono-s text-tone",
        className,
      )}
    >
      <SignalGlyph signal={signal} size={14} />
      {children ?? <span className="sr-only">{LABEL[signal]}</span>}
    </span>
  );
}
