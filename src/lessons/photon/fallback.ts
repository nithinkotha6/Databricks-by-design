import { breakdown, C_IN, C_OUT, ENTRY, type Breakdown, type Expr, type Where } from "./model";
import { plateAt, stationC } from "./world";

/*
 * Step 5's run: ONE column batch (8 values) crosses the Photon line's four stations. Each station holds it for its modelled time
 * (model.ts `breakdown`; 1 time unit = K ms of scene). At the first station Photon cannot run, the batch reaches the handoff plate,
 * waits out the modelled transition, and leaves as 8 single rows that the classic bots handle for the rest of the line.
 */

export const K = 70;
const PER_TILE = 110;
const LAG = 70;
export const BATCH = 8;

type Pt = [number, number];

export interface Path {
  at: number[];
  cs: number[];
}

export interface FallbackRun {
  b: Breakdown;
  /** The strip's path (up to the plate, or the whole line when everything is built in). */
  strip: Path;
  /** The 8 rows' paths, from the plate on (empty when everything is built in). */
  rows: Path[];
  /** The handoff plate: its belt position and when the batch is on it. */
  plate: { c: number; from: number; to: number } | null;
  /** Per station: when the batch is beside it (lights the workstation), and when its work ends. */
  windows: Array<[number, number]>;
  stageEnd: number[];
  /** When each value lands in the tray. */
  lands: Array<{ t: number; values: number }>;
  end: number;
}

const move = (from: number, to: number) => Math.round(Math.abs(to - from) * PER_TILE);
const toPath = (pts: Pt[], shiftT = 0, shiftC = 0): Path => ({ at: pts.map(([t]) => t + shiftT), cs: pts.map(([, c], k) => (k === 0 ? c : c + shiftC)) });

export function planFallback(expr: Expr, where: Where): FallbackRun {
  const b = breakdown(expr, where);
  const fb = b.transitionAt;
  let t = ENTRY;
  let c = C_IN;
  const strip: Pt[] = [[t, c]];
  const after: Pt[] = [];
  let split = false;
  let plate: FallbackRun["plate"] = null;
  const windows: Array<[number, number]> = [];
  const stageEnd: number[] = [];
  const push = (p: Pt) => (split ? after : strip).push(p);

  b.segs.forEach((seg, j) => {
    if (fb === j) {
      const pc = plateAt(j)[0];
      t += move(c, pc);
      strip.push([t, pc]);
      const from = t;
      t += Math.round(b.transition * K);
      strip.push([t, pc]);
      plate = { c: pc, from, to: t };
      split = true;
      after.push([t, pc]);
      c = pc;
    }
    const sc = stationC(j);
    t += move(c, sc);
    push([t, sc]);
    const arrive = t;
    t += Math.round(seg.time * K);
    push([t, sc]);
    windows[j] = [arrive - 100, t + 100];
    stageEnd[j] = t;
    c = sc;
  });
  t += move(c, C_OUT);
  push([t, C_OUT]);

  if (fb === null) {
    return { b, strip: toPath(strip), rows: [], plate, windows, stageEnd, lands: [{ t, values: BATCH }], end: t };
  }
  const rows = Array.from({ length: BATCH }, (_, i) => toPath(after, i * LAG, -i * 0.25));
  const lands = rows.map((p) => ({ t: p.at[p.at.length - 1], values: 1 }));
  return { b, strip: toPath(strip), rows, plate, windows, stageEnd, lands, end: lands[lands.length - 1].t };
}
