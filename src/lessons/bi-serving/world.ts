import { FACT_F, CASE_F, QUEUE_C, QUEUE_R0, QUEUE_R1, reportScreenAt, windowFront, arriveLane, serveLane, YARD_F, YARD_GATE, STOCKROOM_F, STOCK_WINDOW_AT, ANSWER_RACK_F, STATIONS, type LanePath } from "../service-counter";

/*
 * Lesson 12.04's stations and points, all on the shared Service Counter lot (../service-counter/world.ts: nothing is redrawn). Steps 1 to 5, 7 and 8 rest at the kit's `bi` station: the counter and its
 * queue lane at the top, three of the back room's windows to the east, the report screen, the raw fact table and the gold display case in the BI zone below. Step 6 rests at the
 * kit's `caches` station (answer rack, stockroom, storage yard). Plates are valid only at the resting station of their step.
 */

/** The BI view of the kit (counter + queue + the first back-room windows + the BI zone). */
export const BI_ST = STATIONS.bi;
export const CACHES_ST = STATIONS.caches;

export const SCREEN = reportScreenAt(0);
/** The windows drawn in the back room (three clusters at most in this lesson). */
export const WINDOWS = 3;

/** World points for plates and rings. */
export const AT = {
  screen: [SCREEN[0], SCREEN[1], 2.2],
  fact: [(FACT_F.c0 + FACT_F.c1) / 2, (FACT_F.r0 + FACT_F.r1) / 2, 1.8],
  mv: [(CASE_F.c0 + CASE_F.c1) / 2, (CASE_F.r0 + CASE_F.r1) / 2, 1.6],
  queue: [QUEUE_C, (QUEUE_R0 + QUEUE_R1) / 2, 0.8],
  counter: [19, 4.4, 2.2],
  window: [34.5, 5, 0.4],
} as const satisfies Record<string, readonly [number, number, number]>;

/** A visual's query token from the report screen to the queue's tail. */
export const arrive = (k = 0): LanePath => arriveLane(k);
/** A served token: the head of the queue to the front of window i. */
export const serve = (i = 0): LanePath => serveLane(i);
export { windowFront };

/** A crate of data from the fact table to the report screen (Import: the scheduled refresh copies it into Power BI). */
export const importLane = (): LanePath => [
  [(FACT_F.c0 + FACT_F.c1) / 2, FACT_F.r0 - 0.3, 1.8],
  [(FACT_F.c0 + FACT_F.c1) / 2, 20.9, 1.2],
  [SCREEN[0] - 0.4, 20.9, 0.4],
];

/** Data read for a query: from the source table (the raw fact table or the gold display case) up to the counter. */
export const scanLane = (source: "raw-fact" | "gold-mv"): LanePath => {
  const from: readonly [number, number] = source === "raw-fact" ? [(FACT_F.c0 + FACT_F.c1) / 2, FACT_F.r0 - 0.3] : [(CASE_F.c0 + CASE_F.c1) / 2, CASE_F.r0 - 0.3];
  return [[from[0], from[1], source === "raw-fact" ? 1.8 : 0.9], [from[0], 15, 0.6], [21, 15, 0.6], [21, 6.9, 0.6]];
};

/** Step 6 on the caches station. */
export const ASKER: readonly [number, number] = [0.8, 53.4];
const RACK_FRONT_C = (ANSWER_RACK_F.c0 + ANSWER_RACK_F.c1) / 2;
/** A query walks to the answer rack's front. */
export const toRack = (): LanePath => [[ASKER[0], ASKER[1], 0.5], [RACK_FRONT_C, ASKER[1], 0.5], [RACK_FRONT_C, ANSWER_RACK_F.r1 + 0.9, 0.5]];
/** A missed query walks on to the counter window beside the stockroom. */
export const toWindow = (): LanePath => [[RACK_FRONT_C, ANSWER_RACK_F.r1 + 0.9, 0.5], [RACK_FRONT_C, 54, 0.5], [STOCK_WINDOW_AT[0] - 0.4, 54, 0.5], [STOCK_WINDOW_AT[0] - 0.4, STOCK_WINDOW_AT[1] - 1.6, 0.5]];
export { YARD_F, YARD_GATE, STOCKROOM_F, STOCK_WINDOW_AT, ANSWER_RACK_F };
export const AT6 = {
  rack: [RACK_FRONT_C, (ANSWER_RACK_F.r0 + ANSWER_RACK_F.r1) / 2, 2.1],
  stock: [(STOCKROOM_F.c0 + STOCKROOM_F.c1) / 2, STOCKROOM_F.r0 + 0.5, 2.2],
  yard: [(YARD_F.c0 + YARD_F.c1) / 2, YARD_F.r0 + 1.2, 0.4],
  window: [STOCK_WINDOW_AT[0], STOCK_WINDOW_AT[1], 1.4],
} as const satisfies Record<string, readonly [number, number, number]>;
