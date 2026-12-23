import { cn } from "@/lib/cn";

/**
 * Tooltip — small hover/focus label on `surface/raised` + `e2` (the stepper's hover card uses
 * the same surface). Wraps its trigger; shows on hover and keyboard focus.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: "top" | "bottom";
  className?: string;
}) {
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-2 bg-surface-raised px-2 py-1",
          "type-body-s text-text-primary opacity-0 shadow-e2 transition-opacity duration-160 ease-standard",
          "group-hover/tip:opacity-100 group-focus-within/tip:opacity-100",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
        )}
      >
        {content}
      </span>
    </span>
  );
}
