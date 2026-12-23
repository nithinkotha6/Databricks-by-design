import { createLessonStore } from "../store";
import type { KeyChoice, QueryId } from "./model";

export type PartCol = "date" | "customer";
export type LayoutEvent = "none" | "append" | "changeKeys";

/** Interactive state for lesson 11.03, one slice per step (Reset restores the step's defaults). */
export interface LayoutFields {
  // 1 · Setup: the query fired at the three layouts
  q1: QueryId;
  // 2 · Hive-style partitioning
  q2: QueryId;
  // 3 · Break it: the partition column and the query
  col3: PartCol;
  q3: QueryId;
  // 4 · Z-ORDER: the query and the ZORDER BY columns
  q4: QueryId;
  z4: KeyChoice;
  // 5 · Trade-off: what happened to the table, and whether OPTIMIZE has run since
  ev5: LayoutEvent;
  ran5: boolean;
  busy5: boolean;
  // 6 · Liquid clustering: the table's keys, the keys the data is laid out by, what OPTIMIZE just did
  q6: QueryId;
  keys6: KeyChoice;
  data6: KeyChoice;
  busy6: boolean;
  last6: string;
  // 7 · CLUSTER BY AUTO: the query mix the table has seen, and whether the bot is re-sorting after a change
  mix7: number;
  busy7: boolean;
  // 8 · Predict: the workload on show
  wl8: number;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useLayout, reset: resetLayoutStep } = createLessonStore<LayoutFields>({
  1: { q1: "dayOne" },
  2: { q2: "dayOne" },
  3: { col3: "date", q3: "dayOne" },
  4: { q4: "customerOne", z4: "both" },
  5: { ev5: "none", ran5: false, busy5: false },
  6: { q6: "customerOne", keys6: "both", data6: "both", busy6: false, last6: "" },
  7: { mix7: 0, busy7: false },
  8: { wl8: 0 },
  9: { placed: [], picked: null, hint: null },
});
