/**
 * Isometric projection — Visual Bible 5.7 and screen spec A.8.
 * A world point (c, r) at height h lands at
 *   x = cx + ((c − fc) − (r − fr)) × 32s
 *   y = cy + ((c − fc) + (r − fr)) × 16s − h × 32s
 * where (fc, fr) is the station's focus, shown at the viewport center (cx, cy).
 *
 * Scenes draw in *world space* (s = 1, origin at c = r = 0: one tile is 64 × 32, one height
 * unit is 32) inside a camera group; the camera maps world space to the frame.
 */
export interface Station {
  fc: number;
  fr: number;
  s: number;
  cx: number;
  cy: number;
}

export type Point = readonly [number, number];

export interface Footprint {
  c0: number;
  c1: number;
  r0: number;
  r1: number;
  h: number;
}

export const project = (st: Station, c: number, r: number, h = 0): Point => [
  st.cx + (c - st.fc - (r - st.fr)) * 32 * st.s,
  st.cy + (c - st.fc + (r - st.fr)) * 16 * st.s - h * 32 * st.s,
];

/** The identity station: projects straight into world space. */
export const WORLD_SPACE: Station = { fc: 0, fr: 0, s: 1, cx: 0, cy: 0 };

/** World-space point (s = 1). */
export const W = (c: number, r: number, h = 0): Point => project(WORLD_SPACE, c, r, h);

export const pts = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** SVG path data through projected points. */
export const dOf = (points: readonly Point[], close = false) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ") + (close ? "Z" : "");

/** SVG path through world points (c, r[, h]). */
export const pathOf = (points: ReadonlyArray<readonly number[]>, close = false) =>
  points.map((p, i) => `${i ? "L" : "M"}${W(p[0], p[1], p[2] ?? 0).map((v) => v.toFixed(2)).join(" ")}`).join(" ") + (close ? "Z" : "");

/** The three visible faces of a box: top, left (south face, base color), right (east face). */
export function boxFaces(st: Station, f: Footprint) {
  const P = (c: number, r: number, h: number) => project(st, c, r, h);
  return {
    top: [P(f.c0, f.r0, f.h), P(f.c1, f.r0, f.h), P(f.c1, f.r1, f.h), P(f.c0, f.r1, f.h)] as Point[],
    left: [P(f.c0, f.r1, 0), P(f.c1, f.r1, 0), P(f.c1, f.r1, f.h), P(f.c0, f.r1, f.h)] as Point[],
    right: [P(f.c1, f.r1, 0), P(f.c1, f.r0, 0), P(f.c1, f.r0, f.h), P(f.c1, f.r1, f.h)] as Point[],
    ground: [P(f.c0, f.r0, 0), P(f.c1, f.r0, 0), P(f.c1, f.r1, 0), P(f.c0, f.r1, 0)] as Point[],
  };
}

export const center = (f: Footprint): [number, number] => [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2];

/** Back-to-front draw order: smaller c + r of the footprint center first (screen spec A.8). */
export const depth = (f: Footprint) => f.c0 + f.c1 + f.r0 + f.r1;

/** Camera transform mapping world space into the frame for a station. */
export const cameraTransform = (st: Station) => {
  const [fx, fy] = W(st.fc, st.fr);
  return `translate(${(st.cx - st.s * fx).toFixed(3)} ${(st.cy - st.s * fy).toFixed(3)}) scale(${st.s})`;
};

/** Footprint shrunk by `d` tiles on every side (L0 bay fill blocks inset by 0.5 t). */
export const inset = (f: Footprint, d: number, h = f.h): Footprint => ({ c0: f.c0 + d, c1: f.c1 - d, r0: f.r0 + d, r1: f.r1 - d, h });

/** Interpolate between two stations (pan and zoom along the iso axes; never rotate). */
export const lerpStation = (a: Station, b: Station, k: number): Station => ({
  fc: a.fc + (b.fc - a.fc) * k,
  fr: a.fr + (b.fr - a.fr) * k,
  s: a.s * Math.pow(b.s / a.s, k),
  cx: a.cx + (b.cx - a.cx) * k,
  cy: a.cy + (b.cy - a.cy) * k,
});
