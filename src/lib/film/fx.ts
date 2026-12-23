// The ignition and afterglow. Beats and times (in the pre-shift clock): 24.4, 25.0, 25.5, 26.0, 26.8, 27.6, 28.4, 29.0.
// The Learning Completion Record is not a screen overlay; it is a slab set into the apron, built from the same
// prisms as everything else, lit by the campus's own light, and it arrives the way the world's other things do (it rises, an edge is drawn, the lettering is lit).
import { FONT } from "./fonts";
import { PRODUCT_NAME } from "../brand";
import { bump, clamp, easeOut, lerp, sstep } from "./math";
import { BOARD, boardFace, groundAxes } from "./decals";
import { polyPrism, rectPoly } from "./transitions";
import { BLD, BLOCKS, FIX, SHOWROOM, actor, bands, centerOf, ellipse, lightLayer, litFaces, planPoly, stage, worldSVG } from "./world";
import type { BoardState, Cam, FilmFacts, Grade, LitState, Vec2 } from "./types";

export const T = { inhale: 24.4, silence: 25.0, drop: 25.5, touch: 26.0, fwd: 26.8, echo: 27.6, sync: 28.4, exhale: 29.0 };
const TOUCH: Vec2 = [22, 20];
const warm = "255,240,205";
const rnd = (i: number): number => (i * 0.6180339887) % 1;

const byId = <X extends { id: string }>(list: X[], id: string): X => {
  const found = list.find((x) => x.id === id);
  if (!found) throw new Error(`film: unknown id ${id}`);
  return found;
};

// ------------------------------------------------------------ the schedule: two phrases of seven
const INNER = ["03", "11", "04", "09", "02", "05", "12"]; // the ring wakes the yard, nearest first, 0.1 s apart
const OUTER = ["07", "08", "01", "06", "10", "13", "14"]; // the forward wave wakes the rest, west to east
const T_IN = 26.12, STEP = 0.1, WIN = 0.6;
const crossT = (c: number): number => T.fwd + ((c + 10) / 72) * 0.95;
const tWinOf: Record<string, number> = {};
INNER.forEach((id, i) => (tWinOf[id] = T_IN + i * STEP));
{ let prev = 0; for (const id of OUTER) { const [c] = centerOf(byId(BLD, id).f); tWinOf[id] = Math.max(crossT(c) + 0.06, prev + STEP); prev = tWinOf[id]; } }
interface Sched {
  id: string;
  name: string;
  c: number;
  r: number;
  d: number;
  n: number;
  block: boolean;
  fix: boolean;
  bld: boolean;
  tWin: number;
  tBeacon: number;
  tEcho: number;
  phase: number;
}
const SCHED: Sched[] = [...BLD, ...FIX, ...BLOCKS].map((b, i) => {
  const [c, r] = centerOf(b.f), d = Math.hypot(c - TOUCH[0], r - TOUCH[1]), block = !!BLOCKS.find((x) => x.id === b.id), fix = !!FIX.find((x) => x.id === b.id);
  const tWin = tWinOf[b.id] ?? crossT(c) + 0.06, te = T.echo + ((60 - c) / 70) * 0.8;
  return { id: b.id, name: b.name, c, r, d, n: b.n ?? 0, block, fix, bld: !fix && !block, tWin, tBeacon: tWin + WIN, tEcho: te + 0.15, phase: rnd(i + 1) };
});
// the ring crosses the yard through the seven inner buildings and fades at their edge
const RING_PTS: [number, number][] = [[T.touch, 0], ...INNER.map((id): [number, number] => [tWinOf[id], byId(SCHED, id).d]), [tWinOf[INNER[6]] + 0.28, 17]];
function ringR(t: number): number {
  if (t <= RING_PTS[0][0]) return 0;
  for (let i = 0; i < RING_PTS.length - 1; i++) { const [t0, d0] = RING_PTS[i], [t1, d1] = RING_PTS[i + 1]; if (t <= t1) return lerp(d0, d1, (t - t0) / (t1 - t0)); }
  return 17;
}
const RING_END = RING_PTS[RING_PTS.length - 1][0];
const pop = (s: Sched, t: number): number => (t >= s.tWin ? bump((t - s.tWin - 0.04) / 0.17) : 0);

function level(t: number): number {
  if (t < T.touch) return 0;
  if (t < T.exhale) return sstep((t - T.touch) / (T.exhale - T.touch));
  const relax = sstep((t - T.exhale) / 0.9), beat = t > T.exhale + 0.9 ? 0.08 * Math.sin((2 * Math.PI * (t - T.exhale)) / 1.2) : 0;
  return 1 * (1 - relax) + 0.78 * relax + beat;
}
// afterglow reactions
const SIGHS = [29.55, 41.55, 53.55];
const sighPos = (t: number): { cw: number; a: number } | null => { for (const s0 of SIGHS) if (t >= s0 && t < s0 + 3.0) return { cw: lerp(-8, 58, sstep((t - s0) / 3.0)), a: Math.sin(Math.PI * clamp((t - s0) / 3.0)) }; return null; };
const FLUTTERS = [29.9, 34.2, 38.4, 42.9, 47.2];
const flutterAt = (t: number): number => FLUTTERS.reduce((m, f) => Math.max(m, bump((t - f) / 0.16)), 0);
const heart = (t: number): number => 0.5 + 0.5 * Math.cos((2 * Math.PI * (t - T.exhale)) / 1.2); // 1 on each beat
const reactAmp = (t: number): number => 1 - sstep((t - T.exhale) / 3.4);

function beacon(s: Sched, t: number): number {
  if (t < s.tBeacon) return 0;
  let a = clamp((t - s.tBeacon) / 0.15);
  a *= 1 - 0.65 * bump((t - s.tEcho) / 0.12) * (t > T.echo - 0.2 ? 1 : 0);
  if (t > T.sync) { const k = sstep((t - T.sync) / 0.6), ph = s.phase * (1 - k); a *= 0.7 + 0.3 * Math.cos(2 * Math.PI * (t / 1.2 - ph)); }
  return clamp(a);
}
// extra strength of a beacon's glow: the echo's flick, and the single click when they fall into step at 29.0
const beaconGlow = (s: Sched, t: number): number => {
  let g = 1;
  if (t >= s.tEcho) g += 1.6 * bump((t - s.tEcho - 0.05) / 0.14);
  if (t >= T.exhale - 0.05) g += (3.2 * bump((t - T.exhale - 0.04) / 0.1) + 0.9 * heart(t) * (0.35 + 0.65 * reactAmp(t)));
  return g;
};
function litStates(t: number): Record<string, LitState> {
  const out: Record<string, LitState> = {};
  for (const s of SCHED) {
    if (s.block) continue;
    const w = clamp((t - s.tWin) / WIN), wave = bump((t - (T.fwd + ((s.c + 10) / 72) * 0.95)) / 0.22) * (t >= T.fwd ? 1 : 0), echo = bump((t - s.tEcho) / 0.18) * (t >= T.echo ? 0.6 : 0);
    out[s.id] = { w: s.fix ? 0 : w, b: s.fix ? 0 : beacon(s, t), k: lerp(0.42, 1, sstep((t - s.tWin) / 0.35)) * (1 + 0.1 * (wave + echo)) };
  }
  return out;
}
const blockArrAt = (t: number): number[] => BLOCKS.map((b) => { const s = byId(SCHED, b.id); return t < s.tWin ? 0.12 : lerp(0.12, 1, sstep((t - s.tWin) / 0.7)); });

// ------------------------------------------------------------ the afterglow's small life
// four lanes of trays, two hopping bots, the puck, and a cart: all of it starts at the exhale
function life(cam: Cam, t: number): string {
  if (t < T.exhale) return "";
  let s = "";
  const wake = sstep((t - T.exhale) / 0.5);
  const lane = (c0: number, r0: number, c1: number, r1: number, n: number, speed: number, off: number): string => {
    let o = `<g opacity="${wake.toFixed(2)}">` + polyPrism(cam, rectPoly((c0 + c1) / 2, (r0 + r1) / 2, Math.abs(c1 - c0) + 1, Math.abs(r1 - r0) + 1), 0.03, { top: "#34444C", base: "#2B3C44", right: "#1C2F36", edge: "#4A626D" }, { a: 0.9 });
    const L = Math.hypot(c1 - c0, r1 - r0);
    for (let i = 0; i < n; i++) { const k = ((((t - T.exhale) * speed) / L + i / n + off) % 1 + 1) % 1, a = Math.min(1, k * 8, (1 - k) * 8); o += actor(cam, "cube", lerp(c0, c1, k), lerp(r0, r1, k), { u: 0.9, lift: 0.04, a: a * wake }); }
    return o + "</g>";
  };
  s += lane(3.5, 6.2, 4.5, 10.4, 3, 2.6, 0.0);
  s += lane(8.8, 36.9, 21.0, 36.9, 4, 2.8, 0.2);
  s += lane(29.5, 21.8, 29.5, 29.6, 3, 2.4, 0.5);
  s += lane(12.0, 22.5, 12.0, 28.5, 3, 2.2, 0.7);
  // bots hop onto their pads (every 2.6 s, 0.7 s in the air)
  const hop = (c: number, r: number, off: number): string => { const tt = t - T.exhale - off; if (tt < 0) return ""; const step = Math.floor(tt / 2.6), ph = tt - step * 2.6, k = ph < 0.7 ? ph / 0.7 : 1, air = ph < 0.7 ? Math.sin(Math.PI * k) : 0, cc = c + lerp((step % 2) * 1.2, ((step + 1) % 2) * 1.2, sstep(k)); return actor(cam, "cube", cc, r, { u: 1.1, lift: 0.04 + air * 1.1, a: wake }); };
  s += hop(31.5, 22.4, 0.3) + hop(36.5, 28.8, 1.1);
  return s;
}
// the puck walks to the counter and back; a cart brings the next sheet to the board
function walkers(cam: Cam, t: number): string {
  if (t < T.exhale + 0.4) return "";
  let s = "";
  const k1 = clamp((t - 29.9) / 1.5), k2 = clamp((t - 33.0) / 1.5), pk = k1 < 1 ? sstep(k1) : 1 - sstep(k2);
  s += polyPrism(cam, rectPoly(41.4, lerp(13.7, 17.2, pk), 0.5, 0.5), 0.8, { top: "#EEE8DB", base: "#E9E1D1", right: "#A39E92", edge: "#F5F2EA" }, { a: sstep((t - 29.4) / 0.4) });
  const cm = clamp((t - 30.2) / 1.7); if (cm > 0 && cm < 1) s += actor(cam, "sheet", lerp(40.0, 41.1, sstep(cm)), lerp(16.4, 13.9, sstep(cm)), { a: Math.min(1, cm * 6, (1 - cm) * 6) });
  return s;
}

// ------------------------------------------------------------ the Learning Completion Record: a slab set into the apron
// It lies in the open strip at the near edge of the campus. In the far-corner view the long axis (-c) runs left to right,
// so the lettering reads along it. Text space is hundredths of a tile: x along -c, y along -r.
const REC = { c1: 32.2, rTop: 7.2, len: 16.2, dep: 5.0, h: 0.1 }; // c1: the left (high-c) end
const REC_MAT = { top: "#1B3944", base: "#12292F", right: "#0B1D23", edge: "#3B6674" };
// the first fraction f of an outline, as a point list
const partial = (pts: Vec2[], f: number): Vec2[] => {
  const L: number[] = []; let tot = 0;
  for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); L.push(d); tot += d; }
  let want = tot * f; const out: Vec2[] = [pts[0]];
  for (let i = 0; i < L.length && want > 0; i++) { const k = Math.min(1, want / L[i]); out.push([lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]); want -= L[i]; }
  return out;
};
// a count as the record prints it: a whole, non-negative number
const countText = (n: number): string => String(Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);
function recordPlate(cam: Cam, t: number, facts: FilmFacts): string {
  const unroll = easeOut((t - 30.7) / 0.9); if (unroll <= 0.002) return "";
  const edge = sstep((t - 31.5) / 1.2), title = sstep((t - 32.3) / 1.1), l2 = sstep((t - 33.0) / 0.7), l3 = sstep((t - 33.3) / 0.7), seal = sstep((t - 33.6) / 0.6), hb = heart(t);
  const W = REC.len * 100, H = REC.dep * 100, Lk = REC.len * unroll, cMid = REC.c1 - Lk / 2, rMid = REC.rTop - REC.dep / 2;
  let s = polyPrism(cam, rectPoly(cMid, rMid, Lk, REC.dep), REC.h, REC_MAT, { a: Math.min(1, unroll * 3) });
  if (t < 31.4) return s;
  const gold = "#DBAB37", m = 14, outline: Vec2[] = [[m, m], [W - m, m], [W - m, H - m], [m, H - m], [m, m]];
  const soft = 150, ex = -soft + (W + soft) * title;
  const defs = `<defs><linearGradient id="rpg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="rpm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect x="0" y="0" width="${Math.max(0, ex).toFixed(0)}" height="${H}" fill="#fff"/><rect x="${ex.toFixed(0)}" y="0" width="${soft}" height="${H}" fill="url(#rpg)"/></mask></defs>`;
  const T0 = 60, tx = (y: number, size: number, fill: string, txt: string, extra = ""): string => `<text x="${T0 + 20}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${txt}</text>`;
  const monoAttrs = `style="font-family:${FONT.mono}" font-weight="500"`;
  const inner = defs +
    `<polyline points="${partial(outline, edge).map((p) => p.map((v) => v.toFixed(0)).join(",")).join(" ")}" fill="none" stroke="${gold}" stroke-opacity="${(0.62 + 0.22 * hb).toFixed(2)}" stroke-width="7" stroke-linejoin="round"/>` +
    `<g mask="url(#rpm)"><text x="${T0 + 20}" y="196" style="font-family:${FONT.barlow}" font-weight="700" font-size="88" fill="#CBDADF" textLength="1380" lengthAdjust="spacing">LEARNING COMPLETION RECORD</text><rect x="${T0 + 20}" y="226" width="1380" height="4" fill="${gold}" fill-opacity=".6"/></g>` +
    `<g opacity="${l2.toFixed(2)}">${tx(312, 58, "#A2B9C1", PRODUCT_NAME, monoAttrs)}</g>` +
    `<g opacity="${l3.toFixed(2)}">${tx(388, 52, "#869FA8", `${countText(facts.tracks)} tracks \u00b7 ${countText(facts.lessons)} lessons \u00b7 ${countText(facts.steps)} steps`, monoAttrs)}</g>` +
    `<g opacity="${seal.toFixed(2)}"><circle cx="${W - 150}" cy="330" r="58" fill="#0B1D23" stroke="${gold}" stroke-opacity=".8" stroke-width="7"/><circle cx="${W - 150}" cy="330" r="${(16 + 3 * hb).toFixed(1)}" fill="${gold}" fill-opacity=".85"/></g>`;
  s += groundAxes(cam, REC.c1, REC.rTop, REC.h + 0.012, [-1, 0], [0, -1], inner);
  return s;
}

// ------------------------------------------------------------ light: two layers, ground (under the buildings) and over
function lightsFor(cam: Cam, t: number): { ground: string; over: string } {
  let g = "", o = "";
  const L = level(t), st = litStates(t), sg = sighPos(t);
  const dropK = sstep((t - T.drop) / (T.touch - T.drop)), lampH = lerp(9, 0, dropK), hang = t >= T.inhale - 0.8 && t < T.touch + 0.25;
  if (hang) {
    const [lx, ly] = cam.P(TOUCH[0], TOUCH[1], lampH), [gx, gy] = cam.P(TOUCH[0], TOUCH[1], 0), pulse = 1 + 0.12 * Math.sin((2 * Math.PI * t) / 1.2), k = cam.s / 0.56;
    g += bands(cam, TOUCH[0], TOUCH[1], 5 + lampH * 0.3, warm, 0.07 * (1 - dropK * 0.2), 5);
    o += `<polygon points="${lx - 5 * k},${ly} ${lx + 5 * k},${ly} ${gx + 2 * k},${gy} ${gx - 2 * k},${gy}" fill="rgba(${warm},.3)"/>`;
    o += `<circle cx="${lx}" cy="${ly}" r="${(30 * pulse * k).toFixed(0)}" fill="rgba(${warm},.08)"/><circle cx="${lx}" cy="${ly}" r="${(18 * pulse * k).toFixed(0)}" fill="rgba(${warm},.16)"/><circle cx="${lx}" cy="${ly}" r="${(9 * pulse * k).toFixed(1)}" fill="#FFF8E6"/>`;
  }
  if (t > T.touch && t < RING_END + 0.25) {
    const R = ringR(t), a = clamp(1 - (t - (RING_END - 0.1)) / 0.35), sw = Math.max(1.6, (2.2 * cam.s) / 0.56);
    if (R > 0.2 && a > 0) {
      g += ellipse(cam, TOUCH[0], TOUCH[1], R, `fill="none" stroke="rgba(${warm},${(0.2 * a).toFixed(2)})" stroke-width="${(sw * 5).toFixed(1)}"`) + ellipse(cam, TOUCH[0], TOUCH[1], R, `fill="none" stroke="rgba(${warm},${(0.95 * a).toFixed(2)})" stroke-width="${sw.toFixed(1)}"`);
      for (const [k, al] of [[0.93, 0.28], [0.84, 0.13], [0.74, 0.06]]) g += ellipse(cam, TOUCH[0], TOUCH[1], R * k, `fill="none" stroke="rgba(${warm},${(al * a).toFixed(2)})" stroke-width="${(sw * 1.4).toFixed(1)}"`);
      g += bands(cam, TOUCH[0], TOUCH[1], Math.min(R, 7), warm, 0.05, 4);
    }
  }
  if (t >= T.fwd && t < T.fwd + 1.1) {
    const cw = lerp(-10, 62, (t - T.fwd) / 0.95), fade = 1 - clamp((t - (T.fwd + 0.8)) / 0.3);
    for (const [w0, w1, al] of [[0, 0.6, 0.2], [0.6, 1.8, 0.1], [1.8, 3.4, 0.05], [3.4, 5.6, 0.025]]) g += planPoly(cam, [[cw - w1, -4], [cw - w0, -4], [cw - w0, 44], [cw - w1, 44]], 0, `fill="rgba(${warm},${(al * fade).toFixed(3)})"`);
  }
  if (t >= T.echo && t < T.echo + 0.95) {
    const cw = lerp(62, -10, (t - T.echo) / 0.8), fade = 1 - clamp((t - (T.echo + 0.65)) / 0.3);
    for (const [w0, w1, al] of [[0, 0.5, 0.13], [0.5, 1.5, 0.06], [1.5, 2.8, 0.03]]) g += planPoly(cam, [[cw + w0, -4], [cw + w1, -4], [cw + w1, 44], [cw + w0, 44]], 0, `fill="rgba(${warm},${(al * fade).toFixed(3)})"`);
  }
  // each building's spill, and the flash when it wakes
  const ampSpill = t > T.exhale ? 1 + 1.5 * reactAmp(t) * heart(t) : 1;
  for (const b of BLD) {
    const l = st[b.id], s = byId(SCHED, b.id); if (!l || b.slab) continue;
    const [c, r] = centerOf(b.f), R = Math.max(b.f.c1 - b.f.c0, b.f.r1 - b.f.r0) * 0.5 + 2.6, lift = sg ? 1 + 2.4 * sg.a * bump((sg.cw - c) / 8) : 1, p = pop(s, t);
    g += bands(cam, c, r, R * (1 + 0.25 * p), warm, 0.028 * L * clamp(l.w * 2) * lift * ampSpill * (1 + 3.2 * p), 5);
    if (p > 0.01) o += litFaces(cam, b.f, `rgba(255,243,208,${(0.36 * p).toFixed(3)})`);
  }
  if (t > T.exhale + 0.9) { const ramp = sstep((t - T.exhale - 0.9) / 1.5); g += bands(cam, 22, 20, 30, warm, (0.012 + 0.022 * heart(t) * (1 + 1.2 * reactAmp(t))) * ramp, 7); }
  if (sg) for (const [w0, w1, al] of [[0, 2, 0.12], [2, 5, 0.07], [5, 9, 0.034]]) g += planPoly(cam, [[sg.cw - w1, -4], [sg.cw - w0, -4], [sg.cw - w0, 44], [sg.cw - w1, 44]], 0, `fill="rgba(${warm},${(al * sg.a).toFixed(3)})"`);
  // the Showroom: the answer as cool light, brightest where the board is
  const sh = clamp((t - 26.3) / 0.5) * Math.max(0.6, L);
  if (sh > 0) {
    for (const [pad, al] of [[0, 0.34], [1.0, 0.2], [2.2, 0.12], [3.6, 0.06]]) g += planPoly(cam, [[SHOWROOM.c0 - pad, SHOWROOM.r0 - pad], [SHOWROOM.c1 + pad, SHOWROOM.r0 - pad], [SHOWROOM.c1 + pad, SHOWROOM.r1 + pad], [SHOWROOM.c0 - pad, SHOWROOM.r1 + pad]], 0, `fill="rgba(205,232,248,${(al * sh).toFixed(3)})"`);
    const pulse = t > T.exhale + 0.5 ? 0.8 + 0.2 * heart(t) : 1;
    g += bands(cam, 41.4, 12.6, 4.2, "205,232,248", 0.08 * sh * pulse, 6);
  }
  const cy = clamp((t - 26.4) / 0.4);
  o += bands(cam, 19, 16, 9, "15,185,228", 0.03 * (0.5 + 0.5 * cy) * L * (1 + 1.4 * flutterAt(t)), 6);
  if (t > T.echo - 0.4) {
    const k = cam.s / 0.6;
    for (const s of SCHED) { if (!s.bld) continue; const b = byId(BLD, s.id), l = st[s.id], bb = l ? l.b : 0; if (!bb) continue; const gl = beaconGlow(s, t), [bx, by] = cam.P(b.f.c1 - 0.35, b.f.r0 + 0.35, b.f.h + 0.3); o += `<ellipse cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" rx="${(15 * k * Math.min(2.2, 0.7 + 0.5 * gl)).toFixed(1)}" ry="${(11 * k * Math.min(2.2, 0.7 + 0.5 * gl)).toFixed(1)}" fill="rgba(47,196,138,${Math.min(0.5, 0.1 * bb * gl).toFixed(3)})"/><ellipse cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" rx="${(8 * k).toFixed(1)}" ry="${(6 * k).toFixed(1)}" fill="rgba(120,235,180,${Math.min(0.7, 0.2 * bb * gl).toFixed(3)})"/>`; }
  }
  return { ground: `<g style="mix-blend-mode:screen">${g}</g>`, over: o };
}

// ------------------------------------------------------------ the board in the far-corner view
function farBoardState(t: number): BoardState {
  const vis = t < 26.3 ? 0.1 : 0.1 + 0.9 * sstep((t - 26.3) / 0.6), pulse = t > T.exhale ? heart(t) * (0.4 + 0.6 * reactAmp(t)) : 0;
  return { vis, q: 0, dot: 0, o: 1, w: 1, num: 1, text: false, pulse: 0, pulse2: pulse, rim: 1 };
}

// ------------------------------------------------------------ a full far-corner frame (t in the pre-shift clock)
export function farFrame(t: number, { cam, E: e, vig = 0.4, bars = 0, extra = "", facts }: { cam: Cam; E: Grade; vig?: number; bars?: number; extra?: string; facts: FilmFacts }): string {
  const st = litStates(t), lt = lightsFor(cam, t), fl = flutterAt(t), bs = farBoardState(t);
  const world = worldSVG(cam, 1920, 1080, {
    E: e, lit: st, litDefault: { w: 0, b: 0, k: 0.42 }, blockLit: blockArrAt(t), blockK: lerp(0.5, 1, clamp((Math.min(...blockArrAt(t)) - 0.12) / 0.88)),
    screens: bs.vis, screenList: [BOARD], boardFace: boardFace(bs), gate: true, strip: (0.3 + 0.7 * clamp((t - 26.4) / 0.4)) * (1 - 0.5 * fl), extraBefore: recordPlate(cam, t, facts) + lt.ground, extraAfter: life(cam, t) + walkers(cam, t),
  });
  const peak = clamp((level(t) - 0.78) / 0.22) * lerp(1, 0.3, sstep((t - 29.5) / 0.8)), react = t > T.exhale ? 0.07 * Math.pow(Math.max(0, heart(t)), 2) * reactAmp(t) : 0;
  const expo = `<div style="position:absolute;inset:0;background:rgba(255,236,190,${(0.1 * peak + react).toFixed(3)});mix-blend-mode:screen"></div>`;
  return stage(1920, 1080, e, world + lightLayer(1920, 1080, lt.over) + expo + extra, { vig, bars });
}
