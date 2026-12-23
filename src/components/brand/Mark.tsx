import { cn } from "@/lib/cn";
import { PRODUCT_NAME } from "@/lib/brand";

/**
 * The Sawtooth — Visual Bible "Brand at a glance".
 * Three ascending isometric slabs (bronze, silver, gold) form a factory's sawtooth roofline,
 * with one lava dot (the query token) above the tallest slab. Never all-red, never flat layers.
 * Geometry: 2:1 isometric projection on a 24-unit grid; faces use the theme's material tokens.
 */
const SLABS = [
  {
    layer: "gold",
    left: "10.25,15.68 17.25,19.18 17.25,10.78 10.25,7.28",
    right: "20.75,17.43 17.25,19.18 17.25,10.78 20.75,9.03",
    top: "13.75,5.53 20.75,9.03 17.25,10.78 10.25,7.28",
  },
  {
    layer: "silver",
    left: "6.75,17.43 13.75,20.93 13.75,14.8 6.75,11.3",
    right: "17.25,19.18 13.75,20.93 13.75,14.8 17.25,13.05",
    top: "10.25,9.55 17.25,13.05 13.75,14.8 6.75,11.3",
  },
  {
    layer: "bronze",
    left: "3.25,19.18 10.25,22.68 10.25,18.83 3.25,15.33",
    right: "13.75,20.93 10.25,22.68 10.25,18.83 13.75,17.08",
    top: "6.75,13.58 13.75,17.08 10.25,18.83 3.25,15.33",
  },
] as const;

export function Mark({ size = 24, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={Math.max(20, size)}
      height={Math.max(20, size)}
      className={cn("lf-mark shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {SLABS.map((slab) => (
        <g key={slab.layer} stroke={`var(--mat-${slab.layer}-edge)`}>
          <polygon points={slab.left} fill={`var(--mat-${slab.layer}-base)`} />
          <polygon points={slab.right} fill={`var(--mat-${slab.layer}-right)`} />
          <polygon points={slab.top} fill={`var(--mat-${slab.layer}-top)`} />
        </g>
      ))}
      <circle cx="15.5" cy="2.93" r="1.6" fill="var(--token-lava)" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-sans text-[16px] leading-6 font-semibold tracking-[-0.015em] whitespace-nowrap text-navy-800 dark:text-oat-100",
        className,
      )}
    >
      {PRODUCT_NAME}
    </span>
  );
}
