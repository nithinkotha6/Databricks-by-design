// The film frame: the whole film and its afterglow at any time t. Simplified assets on the real campus geometry.
// The business-outcome section: the answer is carried to the district and visibly received there, the district wakes after it
// arrives, the closing sign stays long enough to read, and everything from the realization on moves 3.6 s later with its own timing unchanged.
import { ARRIVE, BIRTH, COURT, FH, FW, PALLET, PUCK, SHIFT, camAt, clockAt, cont, hhmm, oldT, packetAt, packetFormChanges, sunT, visH } from "./camera";
import type { CamState } from "./camera";
import { BOARD, boardFace, ground } from "./decals";
import { FONT } from "./fonts";
import { COMPLETED_LINE, PRODUCT_NAME } from "../brand";
import { T, farFrame } from "./fx";
import { bump, clamp, easeOut, lerp, mix, sstep } from "./math";
import { hexGate, polyPrism, rectPoly } from "./transitions";
import type { BoardState, Cam, FilmFacts, Form, Grade, Mat, Sun } from "./types";
import { NINE, litAtTime } from "./visits";
import { BLD, BLOCKS, E, actor, bands, centerOf, ellipse, gradeAt, lerpE, litFaces, makeCam, planPoly, stage, worldSVG } from "./world";

export const FPS = 24;
/** The main film ends here; the afterglow runs from FILM_END to DURATION. */
export const FILM_END = 30 + SHIFT;
export const DURATION = 48 + SHIFT;
export const DEFAULT_FACTS: FilmFacts = { tracks: 15, lessons: 61, steps: 504 };

const lumOf = (h: string): number => {
  const a = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
};
const fade = (t: number, a: number, b: number, c: number, d: number): number => clamp((t - a) / (b - a)) * (1 - clamp((t - c) / (d - c)));
const f2 = (x: number): string => x.toFixed(2);
const LAVA: Mat = { top: "#FF7A61", base: "#FF3621", right: "#B8200F", edge: "#FFB1A3" };
const PAPER: Mat = { top: "#F9F5ED", base: "#E9E1D1", right: "#A39E92", edge: "#F5F2EA" };
const MAT_GOLD: Mat = { top: "#E3BD63", base: "#DBAB37", right: "#997826", edge: "#EFD9A5" };
const mixMat = (A: Mat, B: Mat, k: number): Mat => ({ top: mix(A.top, B.top, k), base: mix(A.base, B.base, k), right: mix(A.right, B.right, k), edge: mix(A.edge, B.edge, k) });

// ------------------------------------------------------------------ the big board's states
function boardState(t: number): BoardState {
  const st: BoardState = { vis: 0.12, q: 0, dot: 0, o: 0, w: 0, num: 0, text: true, pulse: t * 0.85, rim: 1 };
  if (t < 2.4) {
    st.vis = t < 0.4 ? 0.3 + 0.7 * sstep(t / 0.4) : t > 1.75 ? lerp(1, 0.12, sstep((t - 1.75) / 0.55)) : 1;
    const qa = 1 - sstep((t - 0.92) / 0.1);
    st.q = qa; st.dot = qa; st.o = sstep((t - 0.95) / 0.25); st.w = sstep((t - 1.1) / 0.3); st.num = sstep((t - 1.05) / 0.35);
  } else if (t >= 16.6 && t < 24.4) {
    st.vis = t >= 23.4 ? lerp(1, 0.1, sstep((t - 23.4) / 0.9)) : 0.12 + 0.88 * sstep((t - 16.6) / 0.5);
    st.q = 1 - sstep((t - 18.3) / 0.15); st.dot = t < 17.0 ? 1 : 0;
    st.o = sstep((t - 18.35) / 0.25); st.w = sstep((t - 18.6) / 0.7); st.num = sstep((t - 18.65) / 0.7);
    st.rim = 1 - 0.7 * sstep((t - 19.6) / 0.6);
  }
  return st;
}

// ------------------------------------------------------------------ the answer: the question token becomes the West bar
function answerLayer(cam: Cam, t: number): { under: string; over: string } {
  if (t < 16.95 || t > 20.4) return { under: "", over: "" };
  let under = "", over = "";
  const [pc, pr] = PALLET, tokEnd = [40.5, 16.4];
  // the pallet waits at the counter window, loaded with its cells (from 17.6 s; before that the packet layer draws it moving)
  const palA = t < 19.95 ? 1 : 1 - sstep((t - 19.95) / 0.35);
  if (t > 17.6) {
    const grow = easeOut((t - 18.4) / 0.75), colH = lerp(0.5, 2.0, grow), nCells = Math.max(1, Math.round(colH / 0.5)), rimOn = 1 - sstep((t - 18.9) / 0.5), fadeCol = 1 - sstep((t - 19.35) / 0.45);
    over += polyPrism(cam, rectPoly(pc, pr, 1.6, 1.6), 0.2, MAT_GOLD, { a: palA });
    if (t < 19.8) for (let i = 0; i < nCells; i++) {
      const hi = i === nCells - 1 ? colH - i * 0.5 : 0.46, gm = Math.min(1, (t - 18.4) / 0.8) * 0.85;
      over += polyPrism(cam, rectPoly(pc, pr, 0.9, 0.9), Math.max(0.05, Math.min(0.46, hi)), mixMat(PAPER, MAT_GOLD, Math.max(0, gm)), { z: 0.2 + i * 0.5, a: fadeCol, stroke: rimOn > 0.1 && t > 18.4 ? "#FF3621" : undefined });
    }
  }
  // the question token falls from the board, slides to the pallet, and opens
  if (t >= 17.0 && t < 18.75) {
    const fall = sstep((t - 17.0) / 0.22), slide = sstep((t - 17.25) / 0.72), arrived = t >= 17.97;
    let c = 42.8, r = lerp(12.45, 13.0, fall), z = lerp(0.82, 0.0, fall * fall);
    if (t >= 17.25) { c = lerp(42.8, tokEnd[0], slide); r = lerp(13.0, tokEnd[1], slide); z = 0; }
    const a = 1 - sstep((t - 18.45) / 0.3);
    for (const [lag, al] of [[0.12, 0.3], [0.06, 0.55]]) if (t >= 17.25 && t < 17.97) { const sl = sstep((t - lag - 17.25) / 0.72); over += polyPrism(cam, rectPoly(lerp(42.8, tokEnd[0], sl), lerp(13.0, tokEnd[1], sl), 0.5, 0.5), 0.46, LAVA, { a: al * a }); }
    under += `<g style="mix-blend-mode:multiply">${bands(cam, c, r, 2.4, "255,150,120", 0.05 * a, 4)}</g>`;
    const body = polyPrism(cam, rectPoly(c, r, 0.52, 0.52), 0.46, LAVA, { z, a });
    over += body;
    if (t >= 18.2 && t < 18.7) { const lid = sstep((t - 18.2) / 0.3); over += polyPrism(cam, rectPoly(c, r, 0.52, 0.52), 0.06, LAVA, { z: 0.46 + 0.8 * lid, a: a * (1 - sstep((t - 18.4) / 0.25)) }); over += `<g style="mix-blend-mode:screen">${bands(cam, c, r, 1.6, "255,120,90", 0.14 * lid * a, 5)}</g>`; }
    if (arrived && t < 18.45) { const k = (t - 17.97) / 0.45; over += ellipse(cam, tokEnd[0], tokEnd[1], lerp(0.6, 2.8, easeOut(k)), `fill="none" stroke="rgba(255,54,33,${(0.8 * (1 - k)).toFixed(2)})" stroke-width="${(3 * cam.s).toFixed(1)}"`); }
  }
  // the two rings at 19.25 s: one around the pallet, one around the board's floor. Data and answer are the same event.
  if (t >= 19.25 && t < 19.8) {
    const k = (t - 19.25) / 0.55;
    over += ellipse(cam, pc, pr, lerp(0.9, 3.4, easeOut(k)), `fill="none" stroke="rgba(255,54,33,${(0.8 * (1 - k)).toFixed(2)})" stroke-width="${(3 * cam.s).toFixed(1)}"`);
    over += ellipse(cam, 41.4, 13.4, lerp(1.0, 4.6, easeOut(k)), `fill="none" stroke="rgba(255,54,33,${(0.7 * (1 - k)).toFixed(2)})" stroke-width="${(3 * cam.s).toFixed(1)}"`);
  }
  // the answer's light on the Showroom floor
  const gl = sstep((t - 18.55) / 0.9) * (1 - sstep((t - 20.4) / 0.8));
  if (gl > 0.01) under += `<g style="mix-blend-mode:multiply">${bands(cam, 41.4, 13.2, 4.2, "120,170,200", 0.07 * gl, 6)}</g>`;
  return { under, over };
}

// ------------------------------------------------------------------ names that live in the world
interface Card {
  t0: number;
  t1: number;
  text: string;
  c: number;
  r: number;
  h: number;
  size: number;
  cyan?: boolean;
}
const CARDS: Card[] = [
  { t0: 6.55, t1: 7.55, text: "cloudFiles", c: 0.2, r: 7.4, h: 0, size: 64 },
  { t0: 7.3, t1: 8.2, text: "_checkpoint/", c: 2.2, r: 15.5, h: 0, size: 62 },
  { t0: 9.7, t1: 10.9, text: "_delta_log/\u20260012.json", c: 18.0, r: 37.1, h: 0, size: 56 },
  { t0: 11.7, t1: 12.7, text: "GRANT SELECT", c: 11.2, r: 38.6, h: 0, size: 62 },
  { t0: 13.5, t1: 14.5, text: "Photon", c: 13.4, r: 13.7, h: 0.27, size: 68, cyan: true },
  { t0: 15.7, t1: 16.8, text: "expect_or_fail", c: 28.2, r: 13.7, h: 1.52, size: 68 },
  { t0: 16.45, t1: 17.5, text: "gold.fact_shipments", c: 38.4, r: 18.6, h: 0, size: 46 },
];
function cards(cam: Cam, t: number, e: Grade): string {
  const light = lumOf(e.ground) > 0.4;
  let s = "";
  for (const k of CARDS) {
    const a = fade(t, k.t0, k.t0 + 0.28, k.t1 - 0.32, k.t1); if (a < 0.01) continue;
    const fill = k.cyan ? (light ? "#065F75" : "#E8FBFF") : light ? "#1B3139" : "#F3F1EC", halo = light ? "255,255,255" : "4,12,18";
    const txt = (dx: number, dy: number, f: string, o: number, extra = ""): string => `<text x="${dx}" y="${k.size * 0.82 + dy}" style="font-family:${FONT.mono}" font-weight="500" font-size="${k.size}" letter-spacing="${(k.size * 0.04).toFixed(1)}" fill="${f}" fill-opacity="${o}" ${extra}>${k.text}</text>`;
    s += `<g opacity="${f2(a)}">` + ground(cam, k.c, k.r - 0.7 + (1 - a) * 0.15, k.h + 0.01, txt(4, 5, "#000", 0.28) + txt(0, 0, fill, 1, `stroke="rgba(${halo},.55)" stroke-width="5" paint-order="stroke"`)) + "</g>";
  }
  return s;
}

// ------------------------------------------------------------------ the packet
function packetLayer(cam: Cam, t: number, cs: CamState): string {
  let s = "";
  const pk = packetAt(t), u = (cs.s < 0.7 ? 1.3 : 1) * (1 + 0.035 * Math.sin((2 * Math.PI * (t - BIRTH)) / 1.2));
  if (pk) {
    let prev: Form | null = null, cur: Form = pk.form, k = 1;
    for (const [tc, a, b, hw] of packetFormChanges()) if (Math.abs(t - tc) < hw) { prev = a; cur = b; k = sstep((t - (tc - hw)) / (2 * hw)); }
    const axis = (f: Form): "c" | "r" => (f === "cells" ? "c" : "r");
    if (pk.form === "sheet") {
      // the answer keeps the West bar's lava edge, so what travels is recognisably the answer; it is received in the courtyard and fades with the plate
      const sa = 1 - sstep((t - 23.9) / 0.5);
      s += actor(cam, "sheet", pk.c, pk.r, { u, a: sa }) + polyPrism(cam, rectPoly(pk.c, pk.r + 0.27, 0.9, 0.06), 0.07, LAVA, { z: 0.22, a: sa });
    }
    else { if (prev) s += actor(cam, prev, pk.c, pk.r, { a: 1 - k, u, axis: axis(prev) }); s += actor(cam, cur, pk.c, pk.r, { a: prev ? k : 1, u, axis: axis(cur) }); }
  }
  // the CFO puck
  const tq = cont(t), ot = oldT(t), pa = tq < 3.2 ? 1 - sstep((tq - 2.6) / 0.6) : t > 16.8 && ot < 24.0 ? sstep((t - 16.8) / 0.4) * (1 - sstep((ot - 22.6) / 0.8)) : 0;
  if (pa > 0.01) { const lean = t > 19.0 && t < 20.2 ? 0.1 * Math.sin(Math.PI * clamp((t - 19.0) / 1.2)) : 0; s += polyPrism(cam, rectPoly(PUCK[0] + lean * 0.5, PUCK[1] - lean, 0.5, 0.5), 0.8, PAPER, { a: pa }) + polyPrism(cam, rectPoly(PUCK[0] + lean * 0.5, PUCK[1] - lean, 0.3, 0.3), 0.04, { top: "#1B3139", base: "#1B3139", right: "#1B3139", edge: "#1B3139" }, { z: 0.8, a: pa }); }
  return s;
}

// ------------------------------------------------------------------ ground items, under the buildings
// the business district: the answer is received at 22.3 s, a ring crosses the four blocks nearest-first, and each wakes as it is crossed
const RING: [number, number][] = [[ARRIVE, 0.9], [22.45, 1.8], [22.72, 2.5], [22.95, 3.05], [23.15, 3.25], [23.5, 4.4]];
const ringR = (t: number): number => { for (let i = 0; i < RING.length - 1; i++) if (t <= RING[i + 1][0]) return lerp(RING[i][1], RING[i + 1][1], clamp((t - RING[i][0]) / (RING[i + 1][0] - RING[i][0]))); return RING[RING.length - 1][1]; };
const WAKE: Record<string, number> = { sup: 22.45, ops: 22.72, fin: 22.95, com: 23.15 };
const blockArr = (t: number): number[] => BLOCKS.map((b) => { const o = oldT(t); return o < 23.4 ? sstep((t - WAKE[b.id]) / 0.6) : lerp(1, 0.12, sstep((o - 23.4) / 1.0)); });
function arrivalLayers(cam: Cam, t: number): { under: string; over: string } {
  let under = "", over = "";
  const o = oldT(t), p = packetAt(t), sheet = p && p.form === "sheet" ? p : null;
  // the answer's light travels WITH the sheet, then spreads over the district once the answer is received
  if (t >= 19.9 && (t < 24.4 || o < 23.4)) {
    const a = sstep((t - 19.9) / 0.5) * (1 - sstep((o - 21.8) / 1.4)), lead = sheet ? sheet.c + 1.4 : 53.4, fr = t < ARRIVE ? Math.max(43.4, lead) : lerp(53.4, 58.5, sstep((t - ARRIVE) / 0.8));
    for (const [w, al] of [[0, 0.2], [0.9, 0.11], [1.8, 0.06]]) under += planPoly(cam, [[43.3, 11.4 - w], [fr, 8.2 - w], [fr, 12.4 + w], [43.3, 16 + w]], 0, `fill="rgba(110,175,205,${(al * a).toFixed(3)})"`);
  }
  if (sheet && t < 24.4) { const k = sstep((t - 19.9) / 0.4) * (1 - sstep((t - 23.9) / 0.5)); under += `<g style="mix-blend-mode:multiply">${bands(cam, sheet.c, sheet.r, 2.4, "120,170,200", 0.06 * k, 5)}</g>`; }
  // received: a lava ring, in the answer moment's grammar, expanding across the courtyard
  if (t >= ARRIVE && t < 23.6) {
    const a = 0.9 * (1 - sstep((t - ARRIVE) / 1.2)), R = ringR(t), sw = (4.5 * cam.s).toFixed(1), gl = bump((t - ARRIVE - 0.12) / 0.3);
    over += `<g style="mix-blend-mode:screen">${bands(cam, COURT[0], COURT[1], 2.6, "255,110,80", 0.1 * gl, 5)}</g>`;
    over += ellipse(cam, COURT[0], COURT[1], R, `fill="none" stroke="rgba(255,54,33,${a.toFixed(2)})" stroke-width="${sw}"`);
    over += ellipse(cam, COURT[0], COURT[1], R * 0.84, `fill="none" stroke="rgba(255,54,33,${(a * 0.4).toFixed(2)})" stroke-width="${(2.2 * cam.s).toFixed(1)}"`);
  }
  // each block wakes in the answer's cool light, with a brief flash on its faces (the ignition's grammar, cooler and slower)
  for (const b of BLOCKS) { const w = WAKE[b.id], p2 = t >= w ? bump((t - w - 0.04) / 0.2) : 0; if (p2 > 0.01) over += litFaces(cam, b.f, `rgba(205,232,248,${(0.34 * p2).toFixed(3)})`); }
  return { under, over };
}
// the closing sign: set in the light below the district. It belongs to the world (it is blurred with it and moves with the camera).
const PLATE_ANCHOR = [56.9, 13.2];
function plateHtml(t: number, cam: Cam): string {
  const na = fade(t, 22.7, 23.05, 24.1, 24.5); if (na < 0.01) return "";
  const [x, y] = cam.P(PLATE_ANCHOR[0], PLATE_ANCHOR[1], 0), fs = 34 * clamp(cam.s / 1.5, 0.75, 1);
  return `<div style="position:absolute;left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;transform:translate(-50%,0);opacity:${f2(na)};color:#1B3139;text-align:center;font:600 ${fs.toFixed(1)}px/1.25 ${FONT.barlow};letter-spacing:.16em;text-transform:uppercase;white-space:nowrap;text-shadow:0 1px 18px rgba(255,255,255,.9),0 0 3px rgba(255,255,255,.9)"><div style="width:${(fs * 1.65).toFixed(0)}px;height:2px;background:#1B3139;opacity:.7;margin:0 auto ${(fs * 0.32).toFixed(0)}px"></div>${PRODUCT_NAME}<br><span style="opacity:.7;font-size:${(fs - 5).toFixed(1)}px">${COMPLETED_LINE}</span></div>`;
}
const sunArc = (t: number): Sun | null => {
  if (t < 2.4) return { dc: -0.5, dr: 0.3, a: 0.16 };
  if (t < 3.6) return { dc: -0.5, dr: 0.3, a: 0.16 * (1 - sstep((t - 2.4) / 1.2)) };
  if (t < 15.6) return null;
  if (t < 17.0) return { dc: -0.5, dr: 0.2, a: 0.08 * sstep((t - 15.6) / 1.4) };
  if (t < 19.0) return { dc: -0.9, dr: 0.25, a: 0.2 };
  if (t < 21.4) return { dc: lerp(-0.9, -0.1, sstep((t - 19) / 2.4)), dr: 0.22, a: 0.16 };
  if (t < 22.8) return { dc: lerp(-0.1, 0.9, sstep((t - 21.4) / 1.4)), dr: 0.2, a: 0.16 };
  if (t < 23.8) return { dc: 0.9, dr: 0.2, a: 0.16 * (1 - sstep((t - 22.8) / 1.0)) };
  return null;
};
function groundLayer(cam: Cam, t: number): string {
  let s = "";
  // the Ledger Room: three lines are written on the page, one on each of bronze (9.6 s) and silver (10.05 s) and the last just before the seal;
  // the seal drops from 10.3 s and lands on 10.5 s, the instant the crate turns gold
  if (t >= 9.0 && t < 11.9) {
    const a = sstep((t - 9.05) / 0.45) * (1 - sstep((t - 11.2) / 0.7)), c = 24.5, r = 34.5;
    s += polyPrism(cam, rectPoly(c, r, 1.9, 1.3), 0.06, PAPER, { z: 0.02, a });
    const w = (t0: number, len: number): string => (clamp((t - t0) / 0.28) * len).toFixed(1), l1 = w(9.6, 116), l2 = w(10.05, 116), l3 = w(10.22, 86);
    const st = clamp((t - 10.3) / 0.2), sc = lerp(1.3, 1, sstep(st)), sa = sstep(st);
    s += `<g opacity="${a.toFixed(2)}">` + ground(cam, c - 0.95, r - 0.65, 0.09, `<circle cx="150" cy="30" r="14" fill="#1B3139"/><g stroke="#8EA4AD" stroke-width="1.6" opacity=".85"><line x1="14" y1="48" x2="${14 + +l1}" y2="48"/><line x1="14" y1="62" x2="${14 + +l2}" y2="62"/><line x1="14" y1="76" x2="${14 + +l3}" y2="76"/></g><g opacity="${sa.toFixed(2)}" transform="translate(95 100) rotate(-6) scale(${f2(sc)})"><rect x="-62" y="-15" width="124" height="30" fill="none" stroke="#22407A" stroke-width="3"/><text x="0" y="7" text-anchor="middle" style="font-family:${FONT.barlow}" font-weight="700" font-size="22" letter-spacing="2.5" fill="#22407A">COMMITTED</text></g>`) + "</g>";
    if (t >= 10.5 && t < 11.0) { const k = (t - 10.5) / 0.5; s += ellipse(cam, c, r, lerp(1.0, 3.0, easeOut(k)), `fill="none" stroke="rgba(219,171,55,${(0.75 * (1 - k)).toFixed(2)})" stroke-width="${(2.6 * cam.s).toFixed(1)}"`); }
  }
  // (the answer's light now travels with the sheet; see arrivalLayers)
  { const ot = t - SHIFT;
    if (ot >= 22.6 && ot < 24.4) {
      const k = sstep((ot - 22.6) / 0.8) * (1 - sstep((ot - 23.4) / 0.9));
      for (const b of BLD) { if (b.slab) continue; const [c, r] = centerOf(b.f); s += `<g style="mix-blend-mode:screen">${bands(cam, c, r, Math.max(b.f.c1 - b.f.c0, b.f.r1 - b.f.r0) * 0.5 + 2.6, "255,225,170", 0.05 * k, 5)}</g>`; }
    }
  }
  if (t >= 15.4 && t < 17.6) {
    const p = packetAt(Math.min(17.5, t)), cp = p ? p.c : 30, env = sstep((t - 15.4) / 0.4) * (1 - sstep((t - 17.0) / 0.6));
    for (let j = 0; j < 8; j++) { const cj = 29.2 + j * 1.9, h = 1.25 * Math.exp(-Math.pow((cj - (cp + 2.2)) / 2.0, 2)) * env; if (h > 0.04) s += polyPrism(cam, rectPoly(cj, 14.4, 1.3, 1.3), h, { top: "#8ba7b0", base: "#6a8e9a", right: "#4a636c", edge: "#bcccd2" }); }
  }
  return s;
}
const gateLayer = (cam: Cam, t: number): string => (t >= 10.65 && t < 13.2 ? hexGate(cam, 15.9, 35.2, (Math.PI / 2) * sstep((t - 10.9) / 0.9), 0.95 * sstep((t - 10.65) / 0.4) * (1 - sstep((t - 12.6) / 0.5))) : "");

// ------------------------------------------------------------------ the nine afterimages gather, after the words have gone
function gathering(cam: Cam, t: number): string {
  if (t < 23.45 || t > 24.45) return "";
  const p = clamp((t - 23.5) / 0.9), q = sstep(p), merge = clamp((p - 0.82) / 0.18), appear = sstep((t - 23.5) / 0.3);
  const drawn = NINE.map(([, c0, r0, form]) => { const c = lerp(c0, 22, q), r = lerp(r0, 20, q), lift = 0.6 + 3.4 * q, a = (1 - merge) * appear; return { c, r, lift, form, a, depth: cam.depth(c, r) }; }).sort((x, y) => x.depth - y.depth);
  let s = drawn.map((d) => (d.a > 0.01 ? actor(cam, d.form, d.c, d.r, { a: d.a * 0.55, lift: d.lift, u: 1.3, axis: "c" }) : "")).join("");
  if (merge > 0) {
    const lift = 4 + 5 * sstep((t - 24.0) / 0.4), fd = 1 - sstep((t - 24.1) / 0.3), [lx, ly] = cam.P(22, 20, lift), k = cam.s / 0.56, glow = sstep((t - 24.0) / 0.4);
    s += actor(cam, "cube", 22, 20, { a: merge * fd, lift, u: 1.5 });
    s += `<g opacity="${glow.toFixed(2)}"><circle cx="${lx}" cy="${ly}" r="${(30 * k).toFixed(0)}" fill="rgba(255,240,205,.08)"/><circle cx="${lx}" cy="${ly}" r="${(18 * k).toFixed(0)}" fill="rgba(255,240,205,.16)"/><circle cx="${lx}" cy="${ly}" r="${(9 * k).toFixed(1)}" fill="#FFF8E6"/></g>`;
  }
  return s;
}

// ------------------------------------------------------------------ type
const TEXT_POS = { left: 790, top: 664 };
// dusk: one slow, even darkening from 20.8 to 23.6 s instead of a one-second drop under the words (night is reached before the afterimages gather)
function gradeV2(t: number): Grade {
  if (t < 20.8 || t >= 24.4) return gradeAt(t);
  if (t >= 23.6) return E.night;
  const u = clamp((t - 20.8) / 2.8), k = lerp(u, sstep(u), 0.5), SPLIT = 0.62;
  return k < SPLIT ? lerpE(E.day, E.dusk, k / SPLIT) : lerpE(E.dusk, E.night, (k - SPLIT) / (1 - SPLIT));
}
// rewind: gold to blue to night as one continuous ease
function gradeV3(t: number): Grade {
  if (t < 2.2) return E.gold;
  if (t < 5.1) { const u = sstep((t - 2.2) / 2.9); return u < 0.5 ? lerpE(E.gold, E.blue, u / 0.5) : lerpE(E.blue, E.night, (u - 0.5) / 0.5); }
  return gradeV2(t);
}
function overlay(t: number, e: Grade): string {
  const lum = lumOf(e.ground), ks = clamp((lum - 0.47) / 0.06), ink = mix("#F3F1EC", "#1B3139", ks);
  const hl = `rgba(255,255,255,${Math.min(0.9, 1.6 * ks * 0.85).toFixed(2)})`, hd = `rgba(4,12,18,${Math.min(0.85, 1.6 * (1 - ks) * 0.8).toFixed(2)})`;
  const sh = (y: number, b: number): string => `0 ${y}px ${b}px ${hl},0 ${y}px ${b}px ${hd}`, sh0 = `0 0 3px ${hl},0 0 3px ${hd}`;
  let h = "";
  const ca = fade(t, 1.85, 2.15, 5.5, 6.0);
  if (ca > 0.01) { const c = clockAt(Math.min(t, 24)); h += `<div style="position:absolute;left:112px;top:600px;color:${ink};opacity:${f2(ca)};text-shadow:${sh(2, 26)}"><div style="font:600 22px ${FONT.mono};letter-spacing:.34em;opacity:.88;margin-bottom:2px">${c.day}</div><div style="font:500 108px/1 ${FONT.mono};letter-spacing:-.05em">${hhmm(c.min)}</div></div>`; }
  // (the closing sign is part of the world now; see plateHtml)
  // the realization: line one alone, line two after it, both gone before the afterimages rise (21.0 to 23.6 s, SHIFT s later).
  const ot = t - SHIFT;
  if (ot >= 21.5 && ot < 23.6) {
    const wipe = (p: number): string => `-webkit-mask-image:linear-gradient(105deg,#000 ${(p * 135 - 18).toFixed(1)}%,transparent ${(p * 135).toFixed(1)}%);mask-image:linear-gradient(105deg,#000 ${(p * 135 - 18).toFixed(1)}%,transparent ${(p * 135).toFixed(1)}%)`;
    const p1 = clamp((ot - 21.5) / 0.65), p2 = clamp((ot - 22.3) / 0.7), dim = sstep((ot - 22.3) / 0.4), ex = sstep((ot - 23.2) / 0.35), sc = 1 + 0.03 * ex, op = 1 - ex;
    const line = (txt: string, p: number, o: number, dy: number): string => `<div style="${wipe(p)};opacity:${f2(o)};color:${ink};transform:translateY(${dy.toFixed(1)}px);text-shadow:${sh(2, 30)},${sh0}">${txt}</div>`;
    h += `<div style="position:absolute;left:${TEXT_POS.left}px;top:${TEXT_POS.top}px;width:900px;font:600 60px/68px ${FONT.sans};letter-spacing:-.02em;transform-origin:0 0;transform:scale(${f2(sc)});opacity:${f2(op)}">${line("You saw the answer before.", p1, lerp(1, 0.55, dim), dim * 8)}<div style="height:8px"></div>${line("Now you understand<br>how it is created.", p2, 1, 0)}</div>`;
  }
  return h;
}

// ------------------------------------------------------------------ the frame
function frameState(t: number): { tc: number; cs: CamState; cam: Cam; e: Grade } {
  const tc = Math.min(t, 30 + SHIFT), after31 = t - (31 + SHIFT);
  const cs = t < 31 + SHIFT ? camAt(tc) : camAt(30 + SHIFT, { drift: after31, amp: sstep(after31 / 4) });
  const cam = makeCam({ fc: cs.fc, fr: cs.fr, s: cs.s, cx: FW / 2, cy: FH / 2, yaw: cs.yaw });
  const e = gradeV3(oldT(tc));
  return { tc, cs, cam, e };
}
const stripVal = (t: number): number => (t < 12.6 ? 0.25 : t < 13.4 ? lerp(0.25, 0.9, sstep((t - 12.6) / 0.8)) : t < 17 ? 0.9 : t < 23.4 ? 1 : lerp(1, 0.3, sstep((t - 23.4) / 0.8)));

/** The type and the clock only: they are screen-space and stay sharp when the world is motion-blurred. */
export function overlayAt(t: number): string {
  return overlay(t, gradeV3(oldT(Math.min(t, 30 + SHIFT))));
}
/** One 1920 x 1080 frame (SVG world + HTML overlays) at film time t seconds. */
export function animFrame(t: number, facts: FilmFacts = DEFAULT_FACTS, { withOverlay = true }: { withOverlay?: boolean } = {}): string {
  const { tc, cs, cam, e } = frameState(t);
  const lum = lumOf(e.ground), vig = 0.36 * (1 - 0.7 * clamp((lum - 0.25) / 0.5));
  const bars = visH(tc), ovOut = withOverlay ? overlay(t, e) : "", ot = oldT(t), tq = cont(ot);
  let html: string;
  if (t >= T.inhale + SHIFT) html = farFrame(t - SHIFT, { cam, E: e, vig: 0.34, bars, extra: ovOut, facts });
  else {
    const night = tq >= 3.6 && t < 16.4, pk = packetAt(t), bl = blockArr(t), litMap = litAtTime(tq), al = answerLayer(cam, t), bs = boardState(ot), ar = arrivalLayers(cam, t);
    let g = "";
    if (night) {
      for (const b of BLD) { const l = litMap[b.id]; if (l.w > 0.05 && !b.slab) { const [c, r] = centerOf(b.f); g += bands(cam, c, r, Math.max(b.f.c1 - b.f.c0, b.f.r1 - b.f.r0) * 0.5 + 2.6, "255,240,205", 0.03 * l.w, 5); } }
      if (pk) { const hb = 1 + 0.12 * Math.sin((2 * Math.PI * (t - BIRTH)) / 1.2); g += bands(cam, pk.c, pk.r, 4.2 * hb, "255,240,205", 0.055, 6); }
    }
    if (pk && t < 17.5) for (const b of BLD) if (!b.slab && pk.c > b.f.c0 && pk.c < b.f.c1 && pk.r > b.f.r0 && pk.r < b.f.r1) litMap[b.id] = { ...litMap[b.id], o: 0.3 };
    const act = packetLayer(cam, t, cs) + gateLayer(cam, t) + cards(cam, t, e) + al.over + ar.over + gathering(cam, t - SHIFT);
    const blm = bl.reduce((a, b) => a + b, 0) / bl.length, dayish = lum > 0.4;
    const world = worldSVG(cam, FW, FH, { E: e, lit: litMap, litDefault: litMap["07"], sun: sunArc(cont(sunT(t))), blockLit: bl, blockK: dayish ? 0.96 : lerp(0.5, 1, clamp((blm - 0.12) / 0.88)), screens: bs.vis, screenList: [BOARD], boardFace: boardFace(bs), gate: true, strip: stripVal(ot), extraBefore: `<g style="mix-blend-mode:screen">${g}</g>` + groundLayer(cam, t) + al.under + ar.under, extraAfter: act });
    html = stage(FW, FH, e, world + plateHtml(t, cam) + ovOut, { vig, bars });
  }
  const fi = 1 - clamp(t / 0.5), fo = clamp((t - (DURATION - 1.0)) / 1.0), blk = Math.max(fi, fo);
  return blk > 0.002 ? html.replace(/<\/div>$/, `<div style="position:absolute;inset:0;background:#000;opacity:${blk.toFixed(3)}"></div></div>`) : html;
}
