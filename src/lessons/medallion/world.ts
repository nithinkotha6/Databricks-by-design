import type { Footprint, Station } from "@/sim/iso";

/*
 * Lesson 01.04 geometry. One 36 × 12 lot; c runs east, r runs south, goods flow west to east:
 * source depot, bronze floor, silver floor, gold floor, the Views and the Power BI screen.
 * Each floor is 7 × 7 tiles. One belt row (BELT_R) runs through all three. A floor's day crates sit
 * in a grid on its south half (5 per row), its machines on the north half.
 */

export type FloorId = "bronze" | "silver" | "gold";
export const FLOOR_IDS: FloorId[] = ["bronze", "silver", "gold"];

export const FLOORS: Record<FloorId, Footprint> = {
  bronze: { c0: 3, c1: 10, r0: 2, r1: 9, h: 0 },
  silver: { c0: 12, c1: 19, r0: 2, r1: 9, h: 0 },
  gold: { c0: 21, c1: 28, r0: 2, r1: 9, h: 0 },
};
export const floorCenter = (id: FloorId): [number, number] => [(FLOORS[id].c0 + FLOORS[id].c1) / 2, (FLOORS[id].r0 + FLOORS[id].r1) / 2];

export const BELT_R = 4.3;
/** Belt segments: the bronze landing lane, the gaps, and the silver and gold lines. */
export const BELTS = [
  { id: "dock", c0: 3, c1: 10 },
  { id: "b1", c0: 10, c1: 12 },
  { id: "silver", c0: 12, c1: 19 },
  { id: "b2", c0: 19, c1: 21 },
  { id: "gold", c0: 21, c1: 28 },
  { id: "b3", c0: 28, c1: 29.6 },
] as const;
export type BeltId = (typeof BELTS)[number]["id"];

export const DEPOT: Footprint = { c0: 0.3, c1: 2.3, r0: 3.3, r1: 5.3, h: 1 };
export const VIEWS: Footprint = { c0: 29.6, c1: 31.8, r0: 2.6, r1: 6.2, h: 0.1 };
export const REPORT = { c: 33.6, r: 4.4 } as const;

/** Days of history: a day is one delivery, one crate on every floor. */
export const DAYS = 10;
export const CRATE = 0.8;

/** The ground corner of slot `i` on a floor (5 columns, rows 1.1 tiles apart), and its centre. */
export const slotCorner = (floor: FloorId, i: number): [number, number] => [FLOORS[floor].c0 + 0.55 + (i % 5) * 1.2, 5.4 + Math.floor(i / 5) * 1.1];
export const slotCenter = (floor: FloorId, i: number): [number, number] => {
  const [c, r] = slotCorner(floor, i);
  return [c + CRATE / 2, r + CRATE / 2];
};

/** The silver line: four machines north of the belt, each with the belt stop in front of it. */
export const MACHINES = [
  { id: "cast", label: "CAST", c: 13.45 },
  { id: "dedupe", label: "DEDUPE", c: 14.95 },
  { id: "conform", label: "CONFORM", c: 16.45 },
  { id: "join", label: "JOIN", c: 17.95 },
] as const;
export type RuleId = (typeof MACHINES)[number]["id"];
export const machineFoot = (c: number): Footprint => ({ c0: c - 0.55, c1: c + 0.55, r0: 2.4, r1: 3.6, h: 0.9 });
export const CAGE: Footprint = { c0: 12.9, c1: 14.5, r0: 0.4, r1: 1.7, h: 0.8 };

/** Gold: the aggregator, ten revenue bars, and the star schema (a fact stack with two dimensions). */
export const AGGREGATOR: Footprint = { c0: 21.8, c1: 23.4, r0: 2.4, r1: 3.6, h: 1 };
export const BAR = { c0: 21.7, pitch: 0.36, w: 0.28, r0: 6, r1: 6.6, max: 1.1 } as const;
export const barFoot = (day: number, h: number): Footprint => ({ c0: BAR.c0 + (day - 1) * BAR.pitch, c1: BAR.c0 + (day - 1) * BAR.pitch + BAR.w, r0: BAR.r0, r1: BAR.r1, h });
export const FACT: Footprint = { c0: 25.9, c1: 27.1, r0: 5.4, r1: 6.6, h: 1.1 };
export const DIM_CUSTOMER: Footprint = { c0: 25.9, c1: 26.7, r0: 7.1, r1: 7.9, h: 0.55 };
export const DIM_DATE: Footprint = { c0: 26.9, c1: 27.7, r0: 7.1, r1: 7.9, h: 0.55 };

/** Where the three readers wait (south of the lot), and the point in front of each floor where they read. */
export const WAIT = { cfo: [18, 11.5], sci: [16, 11.5], aud: [14, 11.5] } as const;
export const READ_AT = { cfo: [26.5, 10.2], sci: [17.5, 10.2], aud: [8.5, 10.2] } as const;

const CX = 487;
const CY = 438;
const station = (fc: number, fr: number, s: number): Station => ({ fc, fr, s, cx: CX, cy: CY });

export const STATIONS = {
  overview: station(17.5, 6.5, 0.6),
  bronze: station(6.5, 5.6, 1.1),
  silver: station(15.5, 5.6, 1.1),
  gold: station(27.5, 5.6, 0.92),
} satisfies Record<string, Station>;
