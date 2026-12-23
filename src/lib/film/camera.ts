// The film's camera, clocks and the carried answer (the v4 cut: v3 plus the approved business-outcome section, +3.6 s).
//  - 19.7 to 22.3 s: a slow follow with the sheet (1.75x, never wider), peak 22 px/frame (v3: 50)
//  - 22.3 to 23.6 s: a settled hold on the district (1.5x, breathing out to 1.38x), board and district in one frame
//  - 23.6 to 24.6 s: the release to the v3 gate framing; from there the v3 path resumes, 3.6 s later
//  - everything from the realization on is v3's, shifted by SHIFT = 3.6 s, internal timing unchanged
import { clamp, lerp, sstep } from "./math";
import { makeCam } from "./world";
import type { Form } from "./types";

export const FW = 1920, FH = 1080, LB = 803; // frame, and the 2.39:1 window
// the locked final framing (far corner): scale 0.60, with the campus placed 190 px left and 46 px low of centre
const FINAL_SPEC = { fc: 26, fr: 18, s: 0.6, dx: -190, dy: 46 };
const fg = makeCam({ fc: FINAL_SPEC.fc, fr: FINAL_SPEC.fr, s: FINAL_SPEC.s, cx: FW / 2 + FINAL_SPEC.dx, cy: FH / 2 + FINAL_SPEC.dy, yaw: 90 }).inv(FW / 2, FH / 2);
export const FINAL = { fc: fg[0], fr: fg[1], s: FINAL_SPEC.s, yaw: 90 };

export const SHIFT = 3.6;
// v4 film time -> the v3 time whose state a time-parametric thing should show. Before the business section: identity. During it (19.7 to 24.4 s) the world holds
// v3's 20.8 s state (full day), because the dusk now starts at 24.4 s. After: v3 time + SHIFT.
export const oldT = (t: number): number => (t < 19.7 ? t : t < 24.4 ? Math.min(t, 20.8) : t - SHIFT);
// the sun's shadows keep drifting slowly through the section, from v3's 19.7 s to its 20.8 s state, so the day does not freeze
export const sunT = (t: number): number => (t < 19.7 ? t : t < 24.4 ? 19.7 + ((t - 19.7) * 1.1) / 4.7 : t - SHIFT);

// real film time -> the v2-authored ("content") time that the unchanged v2 helpers were written in
const KNOTS: [number, number][] = [[0, 0], [2.0, 2.0], [5.3, 4.5], [9.0, 8.2], [11.2, 11.2], [99, 99]];
export function cont(t: number): number {
  let i = 0; while (i < KNOTS.length - 2 && t > KNOTS[i + 1][0]) i++;
  const [a0, b0] = KNOTS[i], [a1, b1] = KNOTS[i + 1];
  return b0 + ((t - a0) / (a1 - a0)) * (b1 - b0);
}
export const BIRTH = 5.3;

// [t, fc, fr, s, yaw, pace, label]
type Waypoint = [number, number, number, number, number, number, string];
const WP: Waypoint[] = [
  [0.0, 40.75, 11.55, 3.6, 0, 0, "Showroom board, macro, locked off"],
  [1.9, 40.75, 11.55, 3.6, 0, 0, "The rewind begins"],
  [4.25, 22.0, 17.0, 0.85, 0, 1.0, "Crane apex"],
  [5.3, 0.5, 6.4, 1.2, 0, 1.0, "Dive"],
  [6.3, -2.5, 5.2, 2.6, 0, 0.0, "Birth, macro"],
  [7.2, 3.8, 4.8, 1.6, 0, 0.8, "Receiving Docks"],
  [8.0, 5.5, 12.0, 1.3, 0, 1.2, "Conveyor Hall"],
  [8.5, 14.0, 22.0, 1.1, 0, 2.2, "Fastest second"],
  [9.0, 24.4, 33.0, 1.35, 0, 0.5, "Ledger Room"],
  [10.5, 24.6, 33.4, 2.3, 0, 0.0, "Push-in lands on the seal"],
  [11.05, 24.6, 33.4, 2.3, 0, 0.0, "Hold while the crate leaves"],
  [12.4, 17.5, 32.5, 1.6, 0, 0.5, "Security Office"],
  [13.4, 14.5, 24.5, 1.2, 0, 1.0, "North with the crate"],
  [14.5, 17.5, 20.0, 1.0, 0, 1.0, "Jib lift"],
  [15.5, 24.0, 15.5, 0.8, 0, 0.8, "Assembly Floor, from above"],
  [17.0, 37.0, 14.6, 1.6, 0, 0.8, "Counter, forward dolly lands"],
  [18.2, 40.5, 14.4, 2.8, 0, 0.0, "Pallet and board, one frame"],
  [19.7, 40.6, 14.0, 2.4, 0, 0.3, "Pedestal rise"],
  [21.2, 45.4, 12.9, 1.75, 0, 0.8, "Follows the sheet through the gate"],
  [22.3, 49.6, 12.2, 1.5, 0, 0.0, "Settles on the district"],
  [23.6, 49.9, 12.1, 1.38, 0, 0.0, "Hold, breathing out"],
  [24.6, 46.0, 12.4, 0.85, 0, 0.5, "East gate (the v3 framing)"],
  [25.6, 44.5, 12.8, 0.7, 0, 0.3, "Beyond the fence"],
  [26.6, 41.5, 13.6, 0.6, 0, 0.3, "Easing back"],
  [26.8, 40.8, 13.85, 0.58, 0, 0.0, "Still before the turn"],
  [28.15, FINAL.fc, FINAL.fr, FINAL.s, 90, 0.0, "Turn lands under the inhale"],
  [33.6, FINAL.fc, FINAL.fr, FINAL.s, 90, 0.0, "Hold"],
];

const hermite = (y0: number, y1: number, d0: number, d1: number, T: number, x: number): number => {
  const t = x / T, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * T * d0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * T * d1;
};
// The velocity of the camera at the 19.7 s waypoint is pinned to the v3 camera's, so that everything up to 19.7 s (the earlier acts) is exactly v3's camera.
// Hard-coded: these are the central differences (step 1e-4) of the v3 camera (film-v3-cam.mjs camAt) around t = 19.7 s, for fc, fr, ln(s) and yaw,
// computed once from the original film-v4-cam.mjs `PIN` and printed at full double precision. Index = the waypoint column (1 fc, 2 fr, 3 ln s, 4 yaw).
const PIN: Record<number, number> = { 1: 0.040777459773266855, 2: -0.1337036507287337, 3: -0.055740487064914745, 4: 0 };
function build(idx: number, log = false): (t: number) => number {
  const T = WP.map((w) => w[0]), Y = WP.map((w) => (log ? Math.log(w[idx] as number) : (w[idx] as number))), n = WP.length;
  const del: number[] = []; for (let i = 0; i < n - 1; i++) del.push((Y[i + 1] - Y[i]) / (T[i + 1] - T[i]));
  const d: number[] = [];
  for (let i = 0; i < n; i++) {
    let m: number;
    if (i === 0 || i === n - 1) m = 0;
    else if (del[i - 1] * del[i] <= 0) m = 0;
    else { const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m = (w1 + w2) / (w1 / del[i - 1] + w2 / del[i]); }
    m *= WP[i][5];
    const lim = 3 * Math.min(Math.abs(del[Math.max(0, i - 1)]), Math.abs(del[Math.min(n - 2, i)]));
    d.push(T[i] === 19.7 ? PIN[idx] : Math.sign(m) * Math.min(Math.abs(m), lim));
  }
  return (t) => { const tt = clamp(t, 0, 36); let i = 0; while (i < n - 2 && tt > T[i + 1]) i++; return hermite(Y[i], Y[i + 1], d[i], d[i + 1], T[i + 1] - T[i], tt - T[i]); };
}
const fcAt = build(1), frAt = build(2), lsAt = build(3, true), ywAt = build(4);
// the seal lands at 10.5 s: a 1.2% push that settles in a third of a second, so the commit has weight
const sealPunch = (t: number): number => (t < 10.5 ? 0 : 0.012 * Math.exp(-(t - 10.5) / 0.11) * (1 - Math.exp(-(t - 10.5) / 0.018)));
export interface CamState {
  fc: number;
  fr: number;
  s: number;
  yaw: number;
}
export function camAt(t: number, { drift = 0, amp = 1 }: { drift?: number; amp?: number } = {}): CamState {
  const base: CamState = { fc: fcAt(t), fr: frAt(t), s: Math.exp(lsAt(t)) * (1 + sealPunch(t)), yaw: ywAt(t) };
  if (drift) { const k = drift; base.s *= 1 + 0.01 * amp * Math.sin(k * 1.047); base.fc += 0.4 * amp * Math.sin(k * 0.37); base.fr += 0.25 * amp * Math.sin(k * 0.27 + 1); }
  return base;
}
export const visH = (t: number): number => lerp(LB, FH, sstep((t - (23.3 + SHIFT)) / 1.2));

// the clock of the rewind: one continuous ease from WED 08:14 to TUE 02:00, with a held beat at each end
export function clockAt(t: number): { day: string; min: number } {
  const m = t < 2.7 ? 1934 : t >= 5.2 ? 120 : lerp(1934, 120, sstep((t - 2.7) / 2.5));
  return { day: m >= 1440 ? "WED" : "TUE", min: m };
}
export const hhmm = (min: number): string => {
  const m = Math.round(min) % 1440;
  return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
};

// the packet. The pallet waits at the counter window from 17.6 s; the answer layer then takes over until the cart leaves at 19.9 s.
export const PALLET: [number, number] = [39.9, 16.6];
export const PUCK: [number, number] = [41.4, 13.7];
// to 11.2 s the times are v2's, moved 0.8 s later until the Ledger Room, whose beats are now bronze 9.6, silver 10.05, gold 10.5 (with the seal)
const PK: [number, number, number, Form][] = [
  [5.3, -2.5, 5.0, "cube"], [6.2, -2.5, 5.0, "cube"], [6.6, 0.4, 5.3, "parcel"], [7.2, 3.5, 5.6, "parcel"], [7.5, 4.0, 9.0, "tray"], [8.0, 5.0, 12.5, "tray"], [8.5, 11.0, 18.0, "tray"],
  [9.1, 24.5, 32.2, "tray"], [9.6, 24.5, 33.0, "bronze"], [10.05, 24.5, 33.0, "silver"], [10.5, 24.5, 33.0, "gold"], [10.9, 24.5, 33.0, "gold"], [11.3, 20.5, 35.6, "gold"], [11.8, 16.0, 35.2, "governed"],
  [12.3, 12.5, 32.0, "governed"], [12.9, 12.8, 22.0, "governed"], [13.4, 12.8, 16.0, "cells"], [14.3, 18.0, 16.0, "cells"], [15.3, 25.5, 16.0, "cells"], [15.9, 29.0, 13.0, "pallet"], [16.9, 33.0, 16.5, "pallet"],
  [17.6, PALLET[0], PALLET[1], "pallet"],
];
// the carried answer: one continuous, gently eased move along the route (arc length), so it never stops and starts at a waypoint.
// It leaves the Showroom at 19.9 s, crosses the fence gate (44, 14) at about 20.65 s, and is received in the courtyard at 22.3 s, where it stays.
const DEPART = 19.9;
export const ARRIVE = 22.3;
export const COURT: [number, number] = [52.0, 8.0];
const ROUTE: [number, number][] = [PUCK, [44.2, 14.0], [47.2, 11.0], COURT];
const SEG = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1])), TOTAL = SEG.reduce((a, b) => a + b, 0);
function cartAt(t: number): { c: number; r: number } {
  const x = clamp((t - DEPART) / (ARRIVE - DEPART)), p = lerp(x, sstep(x), 0.7) * TOTAL;
  let acc = 0;
  for (let i = 0; i < SEG.length; i++) { if (p <= acc + SEG[i] || i === SEG.length - 1) { const k = clamp((p - acc) / SEG[i]); return { c: lerp(ROUTE[i][0], ROUTE[i + 1][0], k), r: lerp(ROUTE[i][1], ROUTE[i + 1][1], k) }; } acc += SEG[i]; }
  return { c: COURT[0], r: COURT[1] };
}
export function packetAt(t: number): { c: number; r: number; form: Form } | null {
  if (t >= PK[0][0] && t <= PK[PK.length - 1][0]) {
    let i = 0; while (i < PK.length - 2 && t > PK[i + 1][0]) i++;
    const [t0, c0, r0, f0] = PK[i], [t1, c1, r1] = PK[i + 1], k = sstep((t - t0) / (t1 - t0));
    return { c: lerp(c0, c1, k), r: lerp(r0, r1, k), form: f0 };
  }
  if (t >= DEPART && t <= 24.5) return { ...cartAt(t), form: "sheet" };
  return null;
}
// [time, from, to, half-width of the cross-fade]; the Ledger changes are 0.45 s apart, so they cross-fade faster, and the gold change snaps on the seal
export const packetFormChanges = (): [number, Form, Form, number][] => {
  const out: [number, Form, Form, number][] = [];
  PK.forEach((p, i) => { if (i && p[3] !== PK[i - 1][3]) out.push([p[0], PK[i - 1][3], p[3], p[3] === "gold" ? 0.05 : p[0] > 9.2 && p[0] < 10.8 ? 0.12 : 0.2]); });
  return out;
};
