import { cn } from "@/lib/cn";

/**
 * Scene ground — Visual Bible 4.5, 5.1 and 9.2 row 16. `bg/scene` with a 1 px `scene/grid` line
 * per 64 × 32 tile, and the default 14 × 14 zone floor centered on the viewport. Without a
 * simulation (or while one loads) the floor shows only its outline — never a spinner.
 * Coordinates are the 910 × 716 reference viewport (Visual Bible 9.5); the SVG covers any size.
 */
const VIEW_W = 910;
const VIEW_H = 716;
const CX = VIEW_W / 2;
const CY = VIEW_H / 2;
/** Floor corners for 14 × 14 tiles at L2 (s = 1) focused on the floor's center. */
const FLOOR = [
  [CX, CY - 7 * 32],
  [CX + 14 * 32, CY],
  [CX, CY + 7 * 32],
  [CX - 14 * 32, CY],
]
  .map(([x, y]) => `${x},${y}`)
  .join(" ");

export function SceneGround({ className, floor = "outline" }: { className?: string; floor?: "outline" | "none" }) {
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("lf-ground absolute inset-0 h-full w-full", className)}
      aria-hidden
    >
      <defs>
        <pattern id="lf-iso-grid" x={(CX - 32) % 64} y={CY % 32} width="64" height="32" patternUnits="userSpaceOnUse">
          <path d="M0 16 32 0 64 16 32 32Z" fill="none" stroke="var(--scene-grid)" strokeWidth="1" />
        </pattern>
        <filter id="lf-schematic">
          <feColorMatrix type="saturate" values="0.25" />
        </filter>
      </defs>
      <rect width={VIEW_W} height={VIEW_H} fill="var(--bg-scene)" />
      <rect width={VIEW_W} height={VIEW_H} fill="url(#lf-iso-grid)" />
      {floor === "outline" && (
        <g className="lf-world">
          <polygon points={FLOOR} fill="color-mix(in srgb, var(--mat-machine-base) var(--zone-tint), transparent)" />
          <polygon points={FLOOR} fill="none" stroke="var(--scene-lane)" strokeWidth="1.25" strokeDasharray="8 6" />
        </g>
      )}
    </svg>
  );
}
