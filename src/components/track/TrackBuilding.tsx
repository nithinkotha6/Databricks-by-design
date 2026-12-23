import { boxFaces, project, pts, type Footprint, type Station } from "@/lib/iso";

/**
 * Track building (`track-building`) — Visual Bible 15.5 and screen spec A.8: a block in machine
 * material at its fixed footprint (5.5), an open slab for the Assembly Floor, one window per
 * lesson along the south-west face (lessons left to right), and a rooftop `andon-beacon` at
 * the back-right corner. States: dark · lit windows (lessons complete) · complete (beacon lit).
 */
export interface BuildingSpec {
  trackId: string;
  f: Footprint;
  slab?: boolean;
  /** Security Office: machine with governance trim. */
  gov?: boolean;
}

export const CAMPUS_BUILDINGS: BuildingSpec[] = [
  { trackId: "07", f: { c0: 1, c1: 6, r0: 2, r1: 5, h: 1.5 } },
  { trackId: "10", f: { c0: 13, c1: 15, r0: 4, r1: 6, h: 4 } },
  { trackId: "13", f: { c0: 35, c1: 40, r0: 3, r1: 7, h: 2 } },
  { trackId: "04", f: { c0: 17, c1: 23, r0: 8.5, r1: 11.5, h: 2.5 } },
  { trackId: "06", f: { c0: 2, c1: 10, r0: 11, r1: 14, h: 1 } },
  { trackId: "03", f: { c0: 11, c1: 27, r0: 12, r1: 20, h: 0.25 }, slab: true },
  { trackId: "09", f: { c0: 28, c1: 33, r0: 11, r1: 15, h: 1.5 } },
  { trackId: "08", f: { c0: 3, c1: 8, r0: 15.5, r1: 18, h: 1 } },
  { trackId: "11", f: { c0: 28, c1: 32, r0: 16, r1: 20, h: 1.5 } },
  { trackId: "12", f: { c0: 35, c1: 39, r0: 15, r1: 18, h: 2 } },
  { trackId: "05", f: { c0: 14, c1: 18, r0: 30, r1: 34, h: 2 }, gov: true },
  { trackId: "02", f: { c0: 22, c1: 27, r0: 31, r1: 35, h: 1.5 } },
  { trackId: "01", f: { c0: 3, c1: 8, r0: 33, r1: 37, h: 1.5 } },
  { trackId: "14", f: { c0: 35, c1: 40, r0: 31, r1: 35, h: 1.5 } },
].sort((a, b) => a.f.c0 + a.f.c1 + a.f.r0 + a.f.r1 - (b.f.c0 + b.f.c1 + b.f.r0 + b.f.r1));

/** Plain machine block (off-campus fixtures such as the Head Office), same faces and edges. */
export function MachineBlock({ st, f, opacity = 1 }: { st: Station; f: Footprint; opacity?: number }) {
  const faces = boxFaces(st, f);
  return (
    <g className="lf-iso" opacity={opacity}>
      <polygon points={pts(faces.ground)} fill="var(--shadow-contact)" filter="url(#lf-contact)" />
      <polygon className="lf-side" points={pts(faces.left)} fill="var(--mat-machine-base)" />
      <polygon className="lf-side" points={pts(faces.right)} fill="var(--mat-machine-right)" />
      <polygon className="lf-top" points={pts(faces.top)} fill="var(--mat-machine-top)" />
    </g>
  );
}

export function TrackBuilding({
  st,
  spec,
  lessons,
  lit,
  highlighted,
}: {
  st: Station;
  spec: BuildingSpec;
  /** Lesson count = window count. */
  lessons: number;
  /** Completed lessons light their windows, left to right in lesson order. */
  lit: boolean[];
  highlighted?: boolean;
}) {
  const { f } = spec;
  const faces = boxFaces(st, f);
  const complete = lessons > 0 && lit.filter(Boolean).length === lessons;
  const spacing = (f.c1 - f.c0) / lessons;
  const ww = Math.min(0.5, spacing * 0.6);
  const windows = Array.from({ length: lessons }, (_, i) => {
    const c = f.c0 + (i + 0.5) * spacing;
    const fill = lit[i] ? "var(--mat-paper-top)" : "var(--mat-belt-base)";
    if (spec.slab) {
      // An open slab has no wall: its lesson lights sit in a row along the south-west edge.
      const r = f.r1 - 0.9;
      const corners = [project(st, c - ww / 2, r - 0.3, f.h), project(st, c + ww / 2, r - 0.3, f.h), project(st, c + ww / 2, r + 0.3, f.h), project(st, c - ww / 2, r + 0.3, f.h)];
      return <polygon key={i} points={pts(corners)} fill={fill} />;
    }
    const hm = f.h / 2;
    const hh = Math.min(0.375, f.h * 0.35);
    const corners = [project(st, c - ww / 2, f.r1, hm - hh), project(st, c + ww / 2, f.r1, hm - hh), project(st, c + ww / 2, f.r1, hm + hh), project(st, c - ww / 2, f.r1, hm + hh)];
    return <polygon key={i} points={pts(corners)} fill={fill} />;
  });
  const [bx, by] = project(st, f.c1 - 0.35, f.r0 + 0.35, f.h);
  const bw = Math.max(4, 0.15 * 64 * st.s);
  const bh = Math.max(8, 0.3 * 32 * st.s * 2);

  return (
    <g className="lf-iso" data-track={spec.trackId}>
      <polygon points={pts(faces.ground)} fill="var(--shadow-contact)" filter="url(#lf-contact)" />
      <polygon className="lf-side" points={pts(faces.left)} fill="var(--mat-machine-base)" />
      <polygon className="lf-side" points={pts(faces.right)} fill="var(--mat-machine-right)" />
      <polygon
        className="lf-top"
        points={pts(faces.top)}
        fill="var(--mat-machine-top)"
        style={spec.gov ? { stroke: "var(--gov-base)" } : undefined}
      />
      {windows}
      <rect
        x={bx - bw / 2}
        y={by - bh}
        width={bw}
        height={bh}
        rx={bw / 2}
        fill={complete ? "var(--success-fill)" : "#90A5B1"}
        stroke={complete ? "var(--success-text)" : "none"}
        strokeWidth={0.75}
      />
      {highlighted && <polygon points={pts(faces.ground)} fill="none" stroke="var(--focus-ring)" strokeWidth={2} />}
    </g>
  );
}

/** SVG defs shared by iso scenes: the soft contact shadow (Visual Bible 5.1) and the Technical View schematic filter (3.2). */
export function IsoDefs() {
  return (
    <defs>
      <filter id="lf-contact" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
      <filter id="lf-schematic">
        <feColorMatrix type="saturate" values="0.25" />
      </filter>
    </defs>
  );
}
