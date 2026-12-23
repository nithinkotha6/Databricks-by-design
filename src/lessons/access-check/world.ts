import type { Footprint, Station } from "@/sim/iso";
import { COMPUTE, LOT_GATES, LOTS, STATIONS, STOPS, type StopId } from "../security-office";

/*
 * Lesson 05.02 geometry, all on the shared Security Office campus (../security-office/world.ts): the gate zone (office, badge desk, three turnstile
 * gates, key-box) with the compute pad in its free east corner, and the managed storage lot of the yard to the south. Stations: `GATE` (steps 1-4),
 * `WIDE_RAISED` (step 5, Inspect drawer open), `LAKESIDE` (steps 6-7: the gate zone and the managed lot only; the kit's `gateYard` also frames the
 * external lots this lesson never visits), `WIDE` (steps 8-9).
 */

const CX = 487;
const CY = 438;

/** The kit's own fit (not exported there): the scale that keeps a footprint plus the height `up` of what rises above it inside the frame. */
function fit(f: Footprint, up: number, usableH: number, cy: number): Station {
  const left = (f.c0 - f.r1) * 32 - 24;
  const right = (f.c1 - f.r0) * 32 + 24;
  const top = (f.c0 + f.r0) * 16 - up;
  const bottom = (f.c1 + f.r1) * 16 + 30;
  const s = Math.floor(Math.min(1.05, 840 / (right - left), usableH / (bottom - top)) * 100) / 100;
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  return { fc: (x / 32 + y / 16) / 2, fr: (y / 16 - x / 32) / 2, s, cx: CX, cy };
}

export const GATE: Station = STATIONS.gate;
export const WIDE: Station = STATIONS.gateWide;
/** The wide view lifted a little, so the control panel (bottom right) clears the compute pad and what stands below it (step 8). */
export const WIDE_UP: Station = { ...STATIONS.gateWide, cy: STATIONS.gateWide.cy - 88 };
/** The office, the corridor and the compute pad only, raised into the top 60% for the Inspect drawer (step 5). */
export const WIDE_RAISED: Station = fit({ c0: 24, c1: 40.6, r0: 0, r1: 8.6, h: 0 }, 112, 350, 290);
export const LAKESIDE: Station = fit({ c0: 23, c1: 41, r0: 0, r1: 20, h: 0 }, 115, 600, CY);

/** The compute pad (the kit's free area east of the office), a little inset. */
export const PAD: Footprint = { c0: COMPUTE.c0 + 0.2, c1: COMPUTE.c1 - 0.2, r0: COMPUTE.r0 + 0.2, r1: COMPUTE.r1 - 0.2, h: 0 };
/** The serverless pad the dedicated compute hands row-filtered queries to (step 8): in the corridor between the office and the compute pad, north of the pass's way. */
export const SERVERLESS_PAD: Footprint = { c0: 29.6, c1: 34.0, r0: 0.9, r1: 2.7, h: 0 };

/** Where things stand on the compute pad: the notebook's user code on the west half, the executors on the east half. */
export const USER_AT = [36.3, 3.6] as const;
export const EXECUTORS: ReadonlyArray<readonly [number, number]> = [[39.0, 2.4], [39.0, 4.8]];
/** The row filter between user code and the engine (step 8), centred on the pad's middle. */
export const FILTER_AT = { c: 37.9, r0: 2.0, r1: 5.2 } as const;
export const SERVERLESS_FILTER = { c: 31.8, r0: 1.1, r1: 2.5 } as const;

/** The managed lot's crates (the kit's YardBase draws them): world centres. Gold is `contoso.gold.revenue`; silver and bronze are neighbours. */
const crateAt = (u: number, v: number): readonly [number, number] => [LOTS.managed.c0 + u + 0.45, LOTS.managed.r0 + v + 0.45];
export const GOLD_CRATES: ReadonlyArray<readonly [number, number]> = [crateAt(1.2, 3.8), crateAt(2.5, 3.8)];
export const SILVER_CRATES: ReadonlyArray<readonly [number, number]> = [crateAt(4.0, 1.2), crateAt(5.3, 1.2)];

/** The managed lot's fence gap, where the path check stands (step 7). */
export const LOT_GAP = LOT_GATES.managed;

const at = (id: StopId): readonly [number, number] => [STOPS[id][0], STOPS[id][1]];
export const STOP = { corner: at("corner"), yardGate: at("yardGate"), j1: at("j1") } as const;
