import { cn } from "@/lib/cn";

/**
 * Layer badge — Visual Bible 2.4: a 16 px rounded square in the layer's top-face color with its
 * initial in the badge-letter color. Order is sacred: raw → bronze → silver → gold.
 */
export type Layer = "raw" | "bronze" | "silver" | "gold";

export const LAYER_ORDER: Layer[] = ["raw", "bronze", "silver", "gold"];

export function LayerBadge({ layer, size = 16, className }: { layer: Layer; size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`${layer} layer`}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-1 font-sign font-bold", className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.69),
        lineHeight: 1,
        background: `var(--mat-${layer}-top)`,
        color: `var(--mat-${layer}-letter)`,
        boxShadow: `inset 0 0 0 1px var(--mat-${layer}-edge)`,
      }}
    >
      {layer[0].toUpperCase()}
    </span>
  );
}
