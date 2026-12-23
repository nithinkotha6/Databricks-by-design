// Prisms on arbitrary ground polygons, and the hex gate (the pieces of the hand-off layer that the frame uses).
import { clamp, mix } from "./math";
import { MAT, pts } from "./world";
import type { Cam, Mat, Vec2 } from "./types";

// a convex prism on an arbitrary ground polygon, with the same face shading as the campus
export function polyPrism(cam: Cam, poly: Vec2[], h: number, m: Mat, { z = 0, a = 1, stroke }: { z?: number; a?: number; stroke?: string } = {}): string {
  let area = 0; poly.forEach(([x, y], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; area += x * y2 - x2 * y; });
  const sgn = area > 0 ? 1 : -1; let s = "";
  poly.forEach(([x, y], i) => {
    const [x2, y2] = poly[(i + 1) % poly.length], dx = x2 - x, dy = y2 - y, len = Math.hypot(dx, dy) || 1, n: Vec2 = sgn > 0 ? [dy / len, -dx / len] : [-dy / len, dx / len], [nu, nv] = cam.rot(n[0], n[1]);
    if (nu + nv <= 1e-6) return;
    s += `<polygon points="${pts([cam.P(x, y, z), cam.P(x2, y2, z), cam.P(x2, y2, z + h), cam.P(x, y, z + h)])}" fill="${mix(m.base, m.right, clamp(0.5 + (nu - nv) / 2))}"/>`;
  });
  s += `<polygon points="${pts(poly.map(([x, y]) => cam.P(x, y, z + h)))}" fill="${m.top}" stroke="${stroke ?? m.edge}" stroke-width="${Math.max(0.9, 1.4 * cam.s).toFixed(2)}" stroke-linejoin="round"/>`;
  return `<g opacity="${a}">${s}</g>`;
}
export const rectPoly = (c: number, r: number, w: number, d: number, ang = 0): Vec2[] => {
  const k = Math.cos(ang), n = Math.sin(ang);
  return ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as Vec2[]).map(([u, v]): Vec2 => [c + u * k - v * n, r + u * n + v * k]);
};
export const hexGate = (cam: Cam, c: number, r: number, ang: number, a = 1): string => {
  const Rg = 1.5, ap = Rg * Math.cos(Math.PI / 6), segs: { cc: number; rr: number; t: number; d: number }[] = [];
  for (let j = 0; j < 6; j++) { const t = ang + (j * Math.PI) / 3, cc = c + ap * Math.cos(t), rr = r + ap * Math.sin(t); segs.push({ cc, rr, t, d: cam.depth(cc, rr) }); }
  return segs.sort((x, y) => x.d - y.d).map((g) => polyPrism(cam, rectPoly(g.cc, g.rr, Rg, 0.22, g.t + Math.PI / 2), 1.6, MAT.gov, { a })).join("");
};
