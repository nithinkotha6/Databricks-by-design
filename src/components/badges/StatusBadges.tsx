import { Hexagon, Zap } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Live badge — Visual Bible 10.2: `mono-xs`, info tint, a gentle 1.2 s pulse while the step
 * animates, then it disappears.
 */
export function LiveBadge({ className }: { className?: string }) {
  return (
    <span
      data-signal="info"
      className={cn(
        "inline-flex h-4 items-center gap-1 rounded-1 bg-tone-bg px-1 type-mono-xs text-tone motion-safe:animate-live-pulse",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-tone-fill" aria-hidden />
      Live
    </span>
  );
}

/**
 * Photon badge — cyan belongs to Photon alone, and the bolt is reserved for Photon
 * (Visual Bible 2.5, 6.3). Never used for "fast" or "serverless".
 */
export function PhotonBadge({ children = "Photon", className }: { children?: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-1 border border-photon-base bg-surface-panel px-1.5 type-mono-s text-text-primary",
        className,
      )}
    >
      <Zap size={14} strokeWidth={1.5} absoluteStrokeWidth className="text-photon-edge" aria-hidden />
      {children}
    </span>
  );
}

/**
 * Governance badge — indigo means "someone decided who may do this", and the hexagon is
 * reserved for governance (Visual Bible 2.6, 6.3). Granted/denied outcomes use signals instead.
 */
export function GovernanceBadge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn("inline-flex h-6 items-center gap-1 rounded-1 bg-gov-tint px-1.5 type-mono-s text-gov-tint-text", className)}
    >
      <Hexagon size={14} strokeWidth={1.5} absoluteStrokeWidth className="text-gov-base" aria-hidden />
      {children}
    </span>
  );
}

/**
 * Key tab — Visual Bible 2.9: Okabe–Ito color as a hint, the number as the identity.
 * At most 12 px, always with an ink outline and its number.
 */
export function KeyTab({ index, className }: { index: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex h-3 min-w-3 items-center justify-center rounded-[2px] px-0.5 font-mono text-[9px] leading-none font-medium text-navy-800", className)}
      style={{ background: `var(--key-p${index % 8})`, boxShadow: "inset 0 0 0 1px var(--key-outline)" }}
    >
      {index}
    </span>
  );
}
