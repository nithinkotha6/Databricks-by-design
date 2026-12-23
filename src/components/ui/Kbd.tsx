import { cn } from "@/lib/cn";

/** Keycap — `mono-xs` on a `border/subtle` keycap (screen spec A.3 search hint). */
export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-1 border border-border-subtle bg-surface-panel px-1",
        "type-mono-xs text-text-secondary",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
