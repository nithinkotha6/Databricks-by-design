import type { SVGProps } from "react";
import { ConciergeBell, DraftingCompass, Network, RadioTower, Signpost, Truck, type LucideIcon } from "lucide-react";
import { iconStroke } from "@/lib/step-kinds";

/**
 * Track icons — Visual Bible 6.5. Lucide where Lucide has the object; custom glyphs on the
 * same construction (24 grid, 2 px padding, round caps and joins, currentColor) otherwise.
 */

type GlyphProps = { size: number } & Omit<SVGProps<SVGSVGElement>, "children">;

function Glyph({ size, children, ...rest }: GlyphProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={(iconStroke(size) * 24) / size}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {children}
    </svg>
  );
}

const custom: Record<string, (p: GlyphProps) => React.ReactElement> = {
  // 02 Ledger Room — ring binder
  "02": (p) => (
    <Glyph {...p}>
      <rect x="6" y="3" width="13" height="18" rx="2" />
      <path d="M10 3v18M4 7.5h4M4 12h4M4 16.5h4" />
    </Glyph>
  ),
  // 03 Assembly Floor — workstation with two bots
  "03": (p) => (
    <Glyph {...p}>
      <rect x="6" y="5" width="4" height="9" rx="2" />
      <rect x="14" y="5" width="4" height="9" rx="2" />
      <path d="M3 17h18M5 17v4M19 17v4M8 8h.01M16 8h.01" />
    </Glyph>
  ),
  // 05 Security Office — hexagon shield
  "05": (p) => (
    <Glyph {...p}>
      <path d="M12 2.5 20.5 7.25v9.5L12 21.5l-8.5-4.75v-9.5Z" />
      <path d="M12 7.5c1.4.9 2.8 1.2 4 1.2V12c0 2.3-1.6 3.9-4 4.7-2.4-.8-4-2.4-4-4.7V8.7c1.2 0 2.6-.3 4-1.2Z" />
    </Glyph>
  ),
  // 06 Conveyor Hall — belt with chevrons
  "06": (p) => (
    <Glyph {...p}>
      <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" />
      <path d="m7 10.5 1.5 1.5L7 13.5M11.25 10.5l1.5 1.5-1.5 1.5M15.5 10.5 17 12l-1.5 1.5" />
    </Glyph>
  ),
  // 07 Receiving Docks — dock door with truck
  "07": (p) => (
    <Glyph {...p}>
      <path d="M3 21V4h18v17M6 7h12M6 10h12" />
      <rect x="7" y="13" width="10" height="6" rx="1" />
      <path d="M9 21v-2M15 21v-2" />
    </Glyph>
  ),
  // 08 Change-Order Desk — slip with Δ
  "08": (p) => (
    <Glyph {...p}>
      <path d="M6 3h9l4 4v14H6Z" />
      <path d="M15 3v4h4M12.5 10.5 16 17H9Z" />
    </Glyph>
  ),
  // 09 Self-Building Line — robot arm
  "09": (p) => (
    <Glyph {...p}>
      <path d="M4 21h9M8.5 21v-3" />
      <circle cx="8.5" cy="16.5" r="1.5" />
      <path d="m9.5 15.4 4-5" />
      <circle cx="14.5" cy="9" r="1.5" />
      <path d="M16 9.6 19 11M19 11l1.5-2M19 11l.5 2.5" />
    </Glyph>
  ),
  // 11 Tuning Shop — gauge with wrench
  "11": (p) => (
    <Glyph {...p}>
      <path d="M3.5 15a8.5 8.5 0 1 1 17 0" />
      <path d="M12 15l3-4.5" />
      <circle cx="12" cy="15" r="1" />
      <path d="M14.5 20.5l3-3M17.5 17.5a2 2 0 1 0 2.6-2.6l-1 1-1-.2-.2-1 1-1" />
    </Glyph>
  ),
  // 14 Repair Bay — wrench in a ring
  "14": (p) => (
    <Glyph {...p}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M14.6 7.4a3 3 0 0 0-3.9 3.9l-3.9 3.9a1.35 1.35 0 0 0 1.9 1.9l3.9-3.9a3 3 0 0 0 3.9-3.9l-1.8 1.8-1.7-.2-.2-1.7Z" />
    </Glyph>
  ),
};

const lucide: Record<string, LucideIcon> = {
  "00": Truck, // Moving Day — moving truck
  "01": Signpost, // Visitor Center — signpost
  "04": Network, // Planning Office — plan tree
  "10": RadioTower, // Dispatch Tower — tower with antenna
  "12": ConciergeBell, // Service Counter — counter bell
  "13": DraftingCompass, // Architect's Office — drafting compass
};

export function TrackIcon({ trackId, size = 20, className }: { trackId: string; size?: number; className?: string }) {
  const Lucide = lucide[trackId];
  if (Lucide) {
    return <Lucide size={size} strokeWidth={iconStroke(size)} absoluteStrokeWidth className={className} aria-hidden />;
  }
  const Custom = custom[trackId];
  return Custom ? <Custom size={size} className={className} /> : null;
}
