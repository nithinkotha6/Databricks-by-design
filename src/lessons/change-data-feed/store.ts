import { createLessonStore } from "../store";

export type ReadMode = "all" | "changes";
export type Cdf = "off" | "on";
export type Kind = "all" | "insert" | "update" | "delete";

/** Interactive state for lesson 08.04, one slice per step (Reset restores the step's defaults). */
interface CdfFields {
  // 1 · Setup: how gold catches up, and the share of silver's rows that change each night (index into RATES)
  reads: ReadMode;
  rate1: number;
  // 2 · Enable CDF
  cdf: Cdf;
  // 3 · Change rows: the commit on show and the row picked
  commit: number;
  row3: number | null;
  // 4 · Inspect: `table_changes(..., from)`, the change types shown, the row picked
  from4: number;
  kind4: Kind;
  row4: number | null;
  // 5 · Stream to gold: the starting version, the latest commit the stream has reached, the share changed
  start: number;
  latest: number;
  rate5: number;
  // 6 · Break it
  vacuumed: boolean;
  readFrom: number;
  // 7 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useCdf, reset: resetCdfStep } = createLessonStore<CdfFields>({
  1: { reads: "changes", rate1: 1 },
  2: { cdf: "on" },
  3: { commit: 12, row3: null },
  4: { from4: 12, kind4: "all", row4: null },
  5: { start: 12, latest: 15, rate5: 1 },
  6: { vacuumed: true, readFrom: 12 },
  7: { placed: [], placedAt: {}, picked: null, hint: null },
});
