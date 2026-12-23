// The campus as the product draws it: exact grid footprints from CampusMap.tsx / TrackBuilding.tsx / factory-tour spec.ts,
// re-projected through the Visual Bible isometric (x = cx + (u - v) 32 s, y = cy + (u + v) 16 s - h 32 s), with an optional camera yaw
// (the film's single quarter-turn). Everything is flat vector: posterized light, no blur except the one cyan glow.
import { clamp, lerp, mix, sstep } from "./math";
import type { BoardFace, Cam, Footprint, Form, Grade, LitState, Mat, Sun, Vec2 } from "./types";

// ------------------------------------------------------------------ the world (tiles; h in height units)
export interface Building {
  id: string;
  name: string;
  f: Footprint;
  n: number;
  slab: boolean;
  gov: boolean;
}
type BuildingRow = [string, string, number, number, number, number, number, number, string?];
const BLD_ROWS: BuildingRow[] = [
  ["07", "Receiving Docks", 1, 6, 2, 5, 1.5, 3], ["10", "Dispatch Tower", 13, 15, 4, 6, 4, 4], ["13", "Architect's Office", 35, 40, 3, 7, 2, 4],
  ["04", "Planning Office", 17, 23, 8.5, 11.5, 2.5, 4], ["06", "Conveyor Hall", 2, 10, 11, 14, 1, 3], ["03", "Assembly Floor", 11, 27, 12, 20, 0.25, 5, "slab"],
  ["09", "Self-Building Line", 28, 33, 11, 15, 1.5, 4], ["08", "Change-Order Desk", 3, 8, 15.5, 18, 1, 4], ["11", "Tuning Shop", 28, 32, 16, 20, 1.5, 4],
  ["12", "Service Counter", 35, 39, 15, 18, 2, 4], ["05", "Security Office", 14, 18, 30, 34, 2, 6, "gov"], ["02", "Ledger Room", 22, 27, 31, 35, 1.5, 5],
  ["01", "Visitor Center", 3, 8, 33, 37, 1.5, 4], ["14", "Repair Bay", 35, 40, 31, 35, 1.5, 5],
];
export const BLD: Building[] = BLD_ROWS.map(([id, name, c0, c1, r0, r1, h, n, flag]) => ({ id, name, f: { c0, c1, r0, r1, h }, n, slab: flag === "slab", gov: flag === "gov" }));

export interface Placed {
  id: string;
  name: string;
  f: Footprint;
  n?: number;
}
export const FIX: Placed[] = [
  { id: "head", name: "Head Office", f: { c0: -8, c1: -5, r0: 1, r1: 4, h: 2 } }, { id: "turnkey", name: "Turnkey Hall", f: { c0: -8, c1: -4, r0: 6, r1: 9, h: 2 } },
  { id: "depot-web", name: "Web store depot", f: { c0: -7, c1: -5, r0: 16, r1: 18, h: 1 } }, { id: "depot-ship", name: "Shipping depot", f: { c0: -7, c1: -5, r0: 23, r1: 25, h: 1 } },
];
// four plain function blocks beyond the east fence (Operations, Supply, Finance, Commercial); same machine material, no industry-specific imagery
export const BLOCKS: Placed[] = [
  { id: "ops", name: "Operations", f: { c0: 48, c1: 50.4, r0: 7, r1: 9.2, h: 1.7 }, n: 2 }, { id: "sup", name: "Supply", f: { c0: 51.4, c1: 53.6, r0: 5.2, r1: 7.2, h: 1.2 }, n: 2 },
  { id: "fin", name: "Finance", f: { c0: 50.8, c1: 53.2, r0: 10.2, r1: 12.2, h: 2.1 }, n: 2 }, { id: "com", name: "Commercial", f: { c0: 54.4, c1: 56.6, r0: 8.2, r1: 10.2, h: 1.4 }, n: 3 },
];
export const YARD: Footprint = { c0: 0, c1: 44, r0: 0, r1: 40, h: 0 };
export const SHOWROOM: Footprint = { c0: 39, c1: 43, r0: 11, r1: 19, h: 0 };
export const STRIP = { c0: 12, c1: 26, r: 16 };
export const FENCE: Vec2[][] = [[[0, 19.5], [0, 0], [44, 0], [44, 40], [7, 40]], [[4, 40], [0, 40], [0, 22.5]]];
export const centerOf = (f: Footprint): Vec2 => [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2];

// ------------------------------------------------------------------ camera
const rot = (u: number, v: number, yaw: number): Vec2 => {
  const a = (yaw * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [c * u - s * v, s * u + c * v];
};
export function makeCam({ fc, fr, s, cx, cy, yaw = 0 }: { fc: number; fr: number; s: number; cx: number; cy: number; yaw?: number }): Cam {
  const P = (c: number, r: number, h = 0): Vec2 => {
    const [u, v] = rot(c - fc, r - fr, yaw);
    return [cx + (u - v) * 32 * s, cy + (u + v) * 16 * s - h * 32 * s];
  };
  const depth = (c: number, r: number): number => {
    const [u, v] = rot(c - fc, r - fr, yaw);
    return u + v;
  };
  // screen -> ground (h = 0)
  const inv = (x: number, y: number): Vec2 => {
    const a = (x - cx) / (32 * s), b = (y - cy) / (16 * s), u = (a + b) / 2, v = (b - a) / 2, [uu, vv] = rot(u, v, -yaw);
    return [uu + fc, vv + fr];
  };
  return { fc, fr, s, cx, cy, yaw, P, depth, inv, rot: (u, v) => rot(u, v, yaw) };
}

// ------------------------------------------------------------------ palettes (product tokens), and grades as effective palettes
type Palette = Omit<Grade, "winOn" | "dark">;
const DARK: Palette = { top: "#8ba7b0", base: "#6a8e9a", right: "#4a636c", edge: "#bcccd2", belt: "#4a626d", paper: "#eee8db", ground: "#0f262c", grid: "#1a353c", ok: "#2fc48a", off: "#90a5b1", lane: "#4d6b75" };
const LIGHT: Palette = { top: "#90abb4", base: "#618794", right: "#4e707c", edge: "#2f4b54", belt: "#34444c", paper: "#f9f5ed", ground: "#eeede9", grid: "#e2dfd8", ok: "#00a972", off: "#90a5b1", lane: "#90a5b1" };
const grade = (pal: Palette, k: number, tint: string, a: number, over: { ground?: string; grid?: string; winOn?: string; dark?: number } = {}): Grade => {
  const g = (c: string) => mix(mix(c, "#02070A", 1 - k), tint, a);
  return {
    top: g(pal.top), base: g(pal.base), right: g(pal.right), edge: g(pal.edge), belt: g(pal.belt), paper: g(pal.paper), off: g(pal.off),
    ground: over.ground ?? mix(mix(pal.ground, "#02070A", 1 - k), tint, a * 0.6),
    grid: over.grid ?? mix(pal.grid, tint, a * 0.4),
    ok: pal.ok, lane: pal.lane, winOn: over.winOn ?? "#F5F2EA", dark: over.dark ?? 0,
  };
};
type GradeName = "gold" | "day" | "dawn" | "blue" | "mist" | "night" | "dusk" | "lit";
// the colour script (F3): same art, only the light changes
export const E: Record<GradeName, Grade> = {
  gold: grade(LIGHT, 1, "#FFC47C", 0.2, { ground: "#F1E2C6", grid: "#E3D2B2", winOn: "#F9F5ED" }),
  day: grade(LIGHT, 1, "#FFFFFF", 0, { winOn: "#F9F5ED" }),
  dawn: grade(LIGHT, 0.97, "#F0C19A", 0.3, { ground: "#EBDDC5", grid: "#DCCBB0", winOn: "#F9F5ED" }),
  blue: grade(DARK, 0.62, "#2E6479", 0.24, { ground: "#143A49", grid: "#21505F" }),
  mist: grade(LIGHT, 0.82, "#6E97AA", 0.34, { ground: "#8DA6B0", grid: "#7C98A3", winOn: "#F9F5ED" }),
  night: grade(DARK, 0.34, "#06121A", 0.2, { ground: "#0A1D23", grid: "#16313A" }),
  dusk: grade(DARK, 0.74, "#E89A6E", 0.2, { ground: "#274760", grid: "#335B75" }),
  lit: grade(DARK, 0.94, "#050E16", 0.04, { ground: "#0F262C", grid: "#1A353C" }),
};
export const lerpE = (a: Grade, b: Grade, t: number): Grade => ({
  top: mix(a.top, b.top, t), base: mix(a.base, b.base, t), right: mix(a.right, b.right, t), edge: mix(a.edge, b.edge, t),
  belt: mix(a.belt, b.belt, t), paper: mix(a.paper, b.paper, t), off: mix(a.off, b.off, t), ground: mix(a.ground, b.ground, t), grid: mix(a.grid, b.grid, t),
  ok: mix(a.ok, b.ok, t), lane: mix(a.lane, b.lane, t), winOn: mix(a.winOn, b.winOn, t), dark: lerp(a.dark, b.dark, t),
});
// film time -> grade (the in-world clock is mapped in camera.ts)
const GRADE_STOPS: [number, GradeName][] = [
  [0, "gold"], [2, "gold"], [3.2, "blue"], [4.5, "night"], [14.5, "night"], [15.8, "blue"], [16.5, "mist"], [17.2, "dawn"], [19.0, "day"], [21.6, "day"], [22.6, "dusk"], [24.4, "night"], [24.6, "night"], [26.5, "lit"], [30, "lit"],
];
export function gradeAt(t: number): Grade {
  const S = GRADE_STOPS;
  if (t <= S[0][0]) return E[S[0][1]];
  for (let i = 0; i < S.length - 1; i++) if (t <= S[i + 1][0]) return lerpE(E[S[i][1]], E[S[i + 1][1]], sstep((t - S[i][0]) / (S[i + 1][0] - S[i][0])));
  return E[S[S.length - 1][1]];
}

// ------------------------------------------------------------------ geometry helpers
export const pts = (a: Vec2[]): string => a.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
const hull = (P: Vec2[]): Vec2[] => {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Vec2[] = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  const up: Vec2[] = []; for (const q of [...p].reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
export const ellipse = (cam: Cam, c: number, r: number, R: number, extra = ""): string => {
  const [x, y] = cam.P(c, r, 0);
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(R * 45.25 * cam.s).toFixed(1)}" ry="${(R * 22.63 * cam.s).toFixed(1)}" ${extra}/>`;
};
export const bands = (cam: Cam, c: number, r: number, R: number, rgb: string, a: number, n = 6): string => Array.from({ length: n }, (_, i) => ellipse(cam, c, r, R * (1 - i / n), `fill="rgba(${rgb},${a})"`)).join("");
export const planPoly = (cam: Cam, poly: Vec2[], h: number, extra: string): string => `<polygon points="${pts(poly.map(([c, r]) => cam.P(c, r, h)))}" ${extra}/>`;

interface Side {
  n: Vec2;
  a: (f: Footprint) => Vec2;
  b: (f: Footprint) => Vec2;
  span: "c" | "r";
}
const SIDES: Side[] = [
  { n: [0, 1], a: (f) => [f.c0, f.r1], b: (f) => [f.c1, f.r1], span: "c" }, // +r (the product's left face)
  { n: [1, 0], a: (f) => [f.c1, f.r0], b: (f) => [f.c1, f.r1], span: "r" }, // +c (the product's right face)
  { n: [0, -1], a: (f) => [f.c0, f.r0], b: (f) => [f.c1, f.r0], span: "c" }, // -r
  { n: [-1, 0], a: (f) => [f.c0, f.r0], b: (f) => [f.c0, f.r1], span: "r" }, // -c
];

interface LeftFace {
  sd: Side;
  c0: number;
  r0: number;
  c1: number;
  r1: number;
  lat: number;
}
interface PrismOpts extends Partial<Mat> {
  k?: number;
  stroke?: string;
}
// a prism with per-face colour; returns { svg, left } where left = the visible face that reads as the left face
export function prism(cam: Cam, f: Footprint, Ex: Mat, o: PrismOpts = {}): { svg: string; left: LeftFace | null } {
  const k = o.k ?? 1, top = o.top ?? Ex.top, base = o.base ?? Ex.base, right = o.right ?? Ex.right, edge = o.edge ?? Ex.edge, stroke = o.stroke ?? edge;
  let svg = "", left: LeftFace | null = null, leftLat = 9;
  const faces: { sd: Side; lat: number; c0: number; r0: number; c1: number; r1: number; col: string }[] = [];
  for (const sd of SIDES) {
    const [nu, nv] = cam.rot(sd.n[0], sd.n[1]);
    if (nu + nv <= 1e-6) continue;
    const lat = nu - nv, [c0, r0] = sd.a(f), [c1, r1] = sd.b(f);
    const col = mix(base, right, clamp(0.5 + lat / 2));
    faces.push({ sd, lat, c0, r0, c1, r1, col });
    if (lat < leftLat) { leftLat = lat; left = { sd, c0, r0, c1, r1, lat }; }
  }
  for (const F of faces) svg += `<polygon points="${pts([cam.P(F.c0, F.r0, 0), cam.P(F.c1, F.r1, 0), cam.P(F.c1, F.r1, f.h), cam.P(F.c0, F.r0, f.h)])}" fill="${mix(F.col, "#02070A", clamp(1 - k) * 0.7)}"/>`;
  svg += `<polygon points="${pts([cam.P(f.c0, f.r0, f.h), cam.P(f.c1, f.r0, f.h), cam.P(f.c1, f.r1, f.h), cam.P(f.c0, f.r1, f.h)])}" fill="${mix(top, "#02070A", clamp(1 - k) * 0.7)}" stroke="${stroke}" stroke-width="${Math.max(0.9, 1.5 * cam.s).toFixed(2)}" stroke-linejoin="round"/>`;
  return { svg, left };
}

// the visible faces of a footprint, as flat polygons in one fill (for light that sits on a building: the flash when it wakes)
export function litFaces(cam: Cam, f: Footprint, fill: string): string {
  let s = "";
  for (const sd of SIDES) {
    const [nu, nv] = cam.rot(sd.n[0], sd.n[1]);
    if (nu + nv <= 1e-6) continue;
    const [c0, r0] = sd.a(f), [c1, r1] = sd.b(f);
    s += `<polygon points="${pts([cam.P(c0, r0, 0), cam.P(c1, r1, 0), cam.P(c1, r1, f.h), cam.P(c0, r0, f.h)])}" fill="${fill}"/>`;
  }
  return s + `<polygon points="${pts([cam.P(f.c0, f.r0, f.h), cam.P(f.c1, f.r0, f.h), cam.P(f.c1, f.r1, f.h), cam.P(f.c0, f.r1, f.h)])}" fill="${fill}"/>`;
}

// ------------------------------------------------------------------ the world
export interface WorldOptions {
  E: Grade;
  // lit: { id: { w: 0..1 windows, b: 0..1 beacon, k: brightness } }, litDefault applies to ids not listed
  lit?: Record<string, LitState>;
  litDefault?: LitState;
  sun?: Sun | null;
  extraBefore?: string;
  extraAfter?: string;
  screens?: number;
  blockLit?: number | number[];
  blockK?: number;
  strip?: number;
  screenList: Footprint[];
  boardFace?: BoardFace | null;
  gate?: boolean;
}
interface WorldObj {
  kind: "slab" | "bld" | "fix" | "block" | "screen";
  id: string;
  f: Footprint;
  n?: number;
  gov?: boolean;
}
const BOARD_PRISM: Mat = { top: "#C9D6DB", base: "#2B4048", right: "#1B2B32", edge: "#9DB1B9" };
export function worldSVG(cam: Cam, W: number, H: number, { E: e, lit = {}, litDefault = { w: 1, b: 1, k: 1 }, sun = null, extraBefore = "", extraAfter = "", screens = 1, blockLit = 0, blockK = 1, strip = 0, screenList, boardFace = null, gate = false }: WorldOptions): string {
  let s = "";
  // ground grid: one tile per cell, as the product's pattern
  {
    const corners = [cam.inv(0, 0), cam.inv(W, 0), cam.inv(0, H), cam.inv(W, H)];
    const cs = corners.map((p) => p[0]), rs = corners.map((p) => p[1]);
    const c0 = Math.floor(Math.min(...cs)) - 1, c1 = Math.ceil(Math.max(...cs)) + 1, r0 = Math.floor(Math.min(...rs)) - 1, r1 = Math.ceil(Math.max(...rs)) + 1;
    let d = "";
    for (let c = c0; c <= c1; c++) { const [x0, y0] = cam.P(c, r0), [x1, y1] = cam.P(c, r1); d += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`; }
    for (let r = r0; r <= r1; r++) { const [x0, y0] = cam.P(c0, r), [x1, y1] = cam.P(c1, r); d += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`; }
    s += `<path d="${d}" stroke="${e.grid}" stroke-width="${Math.max(0.6, 0.75 * cam.s * 2).toFixed(2)}" fill="none"/>`;
  }
  s += planPoly(cam, [[YARD.c0, YARD.r0], [YARD.c1, YARD.r0], [YARD.c1, YARD.r1], [YARD.c0, YARD.r1]], 0, `fill="${e.base}" fill-opacity=".04"`);
  s += planPoly(cam, [[SHOWROOM.c0, SHOWROOM.r0], [SHOWROOM.c1, SHOWROOM.r0], [SHOWROOM.c1, SHOWROOM.r1], [SHOWROOM.c0, SHOWROOM.r1]], 0, `fill="${e.base}" fill-opacity=".1" stroke="${e.lane}" stroke-width="${Math.max(1, 1.2 * cam.s * 2).toFixed(2)}" stroke-dasharray="${(4 * cam.s * 2).toFixed(1)} ${(3 * cam.s * 2).toFixed(1)}"`);
  {
    const fence: Vec2[][] = gate ? [[[0, 19.5], [0, 0], [44, 0], [44, 12]], [[44, 16], [44, 40], [7, 40]], FENCE[1]] : FENCE;
    for (const line of fence) s += `<polyline points="${pts(line.map(([c, r]) => cam.P(c, r, 0)))}" fill="none" stroke="${e.edge}" stroke-opacity=".9" stroke-width="${Math.max(1, 1.25 * cam.s * 2.2).toFixed(2)}" stroke-linejoin="round"/>`;
    s += `<polyline points="${pts(([[-5, 3.5], [0, 6.5], [11, 12]] as Vec2[]).map(([c, r]) => cam.P(c, r, 0)))}" fill="none" stroke="#90A5B1" stroke-opacity=".55" stroke-width="${Math.max(1, 1.25 * cam.s * 2).toFixed(2)}" stroke-dasharray="${(4 * cam.s * 2.2).toFixed(1)} ${(3 * cam.s * 2.2).toFixed(1)}"/>`;
  }
  // objects, back to front
  const objs: WorldObj[] = [];
  for (const b of BLD) objs.push({ kind: b.slab ? "slab" : "bld", id: b.id, f: b.f, n: b.n, gov: b.gov });
  for (const b of FIX) objs.push({ kind: "fix", id: b.id, f: b.f, n: b.n });
  for (const b of BLOCKS) objs.push({ kind: "block", id: b.id, f: b.f, n: b.n });
  screenList.forEach((f, i) => objs.push({ kind: "screen", id: "scr" + i, f }));
  objs.sort((a, b) => (a.kind === "slab" ? -1 : b.kind === "slab" ? 1 : 0) || cam.depth(...centerOf(a.f)) - cam.depth(...centerOf(b.f)));
  const ww = (spacing: number) => Math.min(0.5, spacing * 0.6);
  // shadows first, so they never lie over a neighbour
  for (const o of objs) {
    const f = o.f;
    if (o.kind === "slab") continue;
    if (sun) {
      const base: Vec2[] = [[f.c0, f.r0], [f.c1, f.r0], [f.c1, f.r1], [f.c0, f.r1]], pr: Vec2[] = [];
      for (const [c, r] of base) { pr.push(cam.P(c, r, 0)); pr.push(cam.P(c + sun.dc * f.h, r + sun.dr * f.h, 0)); }
      s += `<polygon points="${pts(hull(pr))}" fill="#02070A" fill-opacity="${sun.a}"/>`;
    } else if (o.kind !== "screen") {
      s += planPoly(cam, [[f.c0 - 0.2, f.r0 - 0.2], [f.c1 + 0.2, f.r0 - 0.2], [f.c1 + 0.2, f.r1 + 0.2], [f.c0 - 0.2, f.r1 + 0.2]], 0, `fill="#000" fill-opacity="${(0.2 * (e.dark ? 1 : 0.8)).toFixed(2)}"`);
    }
  }
  s += extraBefore;
  for (const o of objs) {
    const f = o.f, L: LitState = lit[o.id] ?? (o.kind === "bld" || o.kind === "slab" ? litDefault : { w: 0, b: 0, k: 1 }), s0 = s.length;
    const k = o.kind === "block" ? blockK : L.k;
    if (o.kind === "screen") {
      const { svg } = prism(cam, f, e, BOARD_PRISM);
      s += svg;
      if (boardFace) { s += boardFace(cam, f); continue; }
      if (screens > 0) { // both faces carry the answer (the Showroom boards are two-sided in the finale)
        const q = (c0: number, r0: number, c1: number, r1: number) => `<polygon points="${pts([cam.P(c0, r0, 0.12), cam.P(c1, r1, 0.12), cam.P(c1, r1, f.h - 0.1), cam.P(c0, r0, f.h - 0.1)])}" fill="#E8F2F7" fill-opacity="${(0.08 + 0.92 * screens).toFixed(2)}"/>`;
        const [nu, nv] = cam.rot(0, 1);
        s += nu + nv > 0 ? q(f.c0 + 0.08, f.r1, f.c1 - 0.08, f.r1) : q(f.c0 + 0.08, f.r0, f.c1 - 0.08, f.r0);
      }
      continue;
    }
    const mats: Partial<Mat> = o.kind === "block" ? { top: mix(e.top, "#02070A", 0.16), base: mix(e.base, "#02070A", 0.16), right: mix(e.right, "#02070A", 0.16) } : {};
    const { svg, left } = prism(cam, f, e, { k, ...mats, stroke: o.gov ? "#6565D8" : undefined });
    s += svg;
    // windows (one per lesson) on the face that reads as the left face; slab lights sit on the slab
    if (o.kind === "slab") {
      const n = o.n ?? 0, sp = (f.c1 - f.c0) / n, w2 = ww(sp), r = f.r1 - 0.9;
      for (let i = 0; i < n; i++) { const c = f.c0 + (i + 0.5) * sp, a = clamp(L.w * n - i); s += `<polygon points="${pts(([[c - w2 / 2, r - 0.3], [c + w2 / 2, r - 0.3], [c + w2 / 2, r + 0.3], [c - w2 / 2, r + 0.3]] as Vec2[]).map(([cc, rr]) => cam.P(cc, rr, f.h)))}" fill="${mix(e.belt, e.winOn, a)}"/>`; }
      if (strip > 0) {
        const [x0, y0] = cam.P(STRIP.c0, STRIP.r, f.h + 0.02), [x1, y1] = cam.P(STRIP.c1, STRIP.r, f.h + 0.02);
        s += `<g opacity="${strip}"><line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#44C8EA" stroke-width="${(7 * cam.s * 1.4).toFixed(1)}" stroke-linecap="round" filter="url(#cy)"/><line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#7BE6FF" stroke-width="${(3.2 * cam.s * 1.4).toFixed(1)}" stroke-linecap="round"/><line x1="${x0 + (x1 - x0) * 0.04}" y1="${y0 + (y1 - y0) * 0.04}" x2="${x0 + (x1 - x0) * 0.96}" y2="${y0 + (y1 - y0) * 0.96}" stroke="#E8FBFF" stroke-width="${(1.2 * cam.s * 1.4).toFixed(1)}" stroke-linecap="round"/></g>`;
      }
    } else if (left && o.n) {
      const sd = left.sd, along = sd.span === "c" ? [f.c0, f.c1] : [f.r0, f.r1], sp = (along[1] - along[0]) / o.n, w2 = ww(sp);
      const hm = f.h / 2, hh = Math.min(0.375, f.h * 0.35), win: { x: number; pa: Vec2; pb: Vec2; poly: Vec2[] }[] = [];
      for (let i = 0; i < o.n; i++) {
        const a = along[0] + (i + 0.5) * sp;
        const pc = (d: number): Vec2 => (sd.span === "c" ? [a + d, left.r0] : [left.c0, a + d]);
        const [pa, pb] = [pc(-w2 / 2), pc(w2 / 2)];
        const xs = cam.P(pa[0], pa[1], 0)[0];
        win.push({ x: xs, pa, pb, poly: [cam.P(pa[0], pa[1], hm - hh), cam.P(pb[0], pb[1], hm - hh), cam.P(pb[0], pb[1], hm + hh), cam.P(pa[0], pa[1], hm + hh)] });
      }
      win.sort((p, q) => p.x - q.x);
      const wl = o.kind === "block" ? (Array.isArray(blockLit) ? blockLit[BLOCKS.findIndex((x) => x.id === o.id)] : blockLit) : L.w;
      const nWin = o.n;
      // each window fills from its bottom edge to its top, left to right: the tide
      win.forEach((wd, i) => {
        const a = clamp(wl * nWin - i);
        s += `<polygon points="${pts(wd.poly)}" fill="${e.belt}"/>`;
        if (a > 0.004) { const top = hm - hh + 2 * hh * a; s += `<polygon points="${pts([wd.poly[0], wd.poly[1], cam.P(wd.pb[0], wd.pb[1], top), cam.P(wd.pa[0], wd.pa[1], top)])}" fill="${e.winOn}"/>`; }
      });
    }
    // rooftop beacon at the back-right corner of the footprint
    if (o.kind === "bld" || o.kind === "slab") {
      const [bx, by] = cam.P(f.c1 - 0.35, f.r0 + 0.35, f.h), bw = Math.max(4, 0.15 * 64 * cam.s), bh = Math.max(8, 0.3 * 32 * cam.s * 2), a = clamp(L.b);
      s += `<rect x="${(bx - bw / 2).toFixed(1)}" y="${(by - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${(bw / 2).toFixed(1)}" fill="${mix(e.off, e.ok, a)}"/>`;
    }
    // X-ray: a building the packet is inside turns translucent (the Visual Bible's interior reveal)
    if (L.o !== undefined && L.o < 1 && o.kind !== "slab") s = s.slice(0, s0) + `<g opacity="${L.o.toFixed(2)}">` + s.slice(s0) + "</g>";
  }
  s += extraAfter;
  const defs = `<defs><filter id="cy" x="-50%" y="-300%" width="200%" height="700%"><feGaussianBlur stdDeviation="${(8 * cam.s * 1.4).toFixed(1)}"/></filter></defs>`;
  return `<svg style="position:absolute;left:0;top:0;overflow:visible" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}${s}</svg>`;
}

// ------------------------------------------------------------------ packet forms (the lifecycle, as iso primitives)
export const MAT: Record<"paper" | "kraft" | "bronze" | "silver" | "gold" | "belt" | "gov", Mat> = {
  paper: { top: "#F9F5ED", base: "#E9E1D1", right: "#A39E92", edge: "#F5F2EA" },
  kraft: { top: "#D3BCA1", base: "#C6A986", right: "#8B765E", edge: "#E5D8C9" },
  bronze: { top: "#c8916f", base: "#b97247", right: "#825032", edge: "#e0c0ac" },
  silver: { top: "#b5bfc8", base: "#a0adb9", right: "#707982", edge: "#d4dae0" },
  gold: { top: "#e3bd63", base: "#dbab37", right: "#997826", edge: "#efd9a5" },
  belt: { top: "#72858d", base: "#4a626d", right: "#34454c", edge: "#aeb8bd" },
  gov: { top: "#8787E1", base: "#6565D8", right: "#474797", edge: "#BABAED" },
};
const bx = (cam: Cam, c: number, r: number, w: number, d: number, ht: number, m: Mat, z = 0, a = 1): string => {
  const f: Footprint = { c0: c - w / 2, c1: c + w / 2, r0: r - d / 2, r1: r + d / 2, h: z + ht };
  return `<g opacity="${a}">${prism(cam, f, m, { ...m, stroke: m.edge }).svg}</g>`;
};
export function actor(cam: Cam, form: Form, c: number, r: number, { a = 1, u = 1, lift = 0, axis = "r" }: { a?: number; u?: number; lift?: number; axis?: "c" | "r" } = {}): string {
  const B = (cc: number, rr: number, w: number, d: number, ht: number, m: Mat, z = 0, al = a) => bx(cam, cc, rr, w, d, ht, m, z + lift, al);
  switch (form) {
    case "cube": return B(c, r, 0.8 * u, 0.8 * u, 0.8 * u, MAT.paper);
    case "parcel": return B(c, r, 1.1 * u, 0.8 * u, 0.16 * u, MAT.kraft) + B(c + 0.3, r, 0.3, 0.3, 0.02, MAT.paper, 0.16 * u);
    case "tray": return B(c, r, 1.3 * u, 1.3 * u, 0.12, MAT.belt) + B(c, r, 0.7 * u, 0.7 * u, 0.7 * u, MAT.paper, 0.12);
    case "bronze": case "silver": case "gold": return B(c, r, 1.1 * u, 1.1 * u, 0.85 * u, MAT[form]);
    case "governed": return B(c, r, 1.1 * u, 1.1 * u, 0.85 * u, MAT.gold) + B(c, r, 1.16 * u, 1.16 * u, 0.14 * u, MAT.gov, 0.5 * u);
    case "cells": { let s = ""; for (let i = 0; i < 7; i++) { const o = -1.4 + i * 0.46; s += axis === "c" ? B(c + o, r, 0.34, 0.34, 0.34, MAT.paper, 0.1) : B(c, r + o, 0.34, 0.34, 0.34, MAT.paper, 0.1); } return s; }
    case "pallet": return B(c, r, 1.6 * u, 1.6 * u, 0.2, MAT.gold) + B(c, r, 0.9 * u, 0.9 * u, 0.5 * u, MAT.paper, 0.2);
    case "sheet": return B(c, r, 1.3, 0.9, 0.22, MAT.belt) + B(c, r, 0.9, 0.6, 0.06, MAT.paper, 0.22);
  }
}

// ------------------------------------------------------------------ frame wrapper (a W x H stage with letterbox, vignette, light layers)
const vigBands = (a = 0.4): string => `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 0 60%,rgba(0,0,0,${a * 0.3}) 60% 72%,rgba(0,0,0,${a * 0.62}) 72% 86%,rgba(0,0,0,${a}) 86% 100%)"></div>`;
export const lightLayer = (W: number, H: number, inner: string): string => `<svg style="position:absolute;left:0;top:0;mix-blend-mode:screen" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${inner}</svg>`;
const letterbox = (H: number, visH: number): string => {
  const bar = Math.max(0, (H - visH) / 2);
  return bar > 0.5 ? `<div style="position:absolute;left:0;right:0;top:0;height:${bar}px;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:${bar}px;background:#000"></div>` : "";
};
export function stage(W: number, H: number, e: Grade, inner: string, { vig = 0.4, bars = 0 }: { vig?: number; bars?: number } = {}): string {
  return `<div style="position:relative;width:${W}px;height:${H}px;overflow:hidden;background:${e.ground};isolation:isolate">${inner}${vig ? vigBands(vig) : ""}${bars ? letterbox(H, bars) : ""}</div>`;
}
