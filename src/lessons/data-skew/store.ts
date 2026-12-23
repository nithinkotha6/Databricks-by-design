import { createLessonStore } from "../store";
import type { HotKind, JobKind } from "../tuning-shop";
import type { Join, SmallSide } from "./model";

export type SparkPick = "duration" | "records" | "spill" | null;
export type Fix7 = "broadcast" | "splitNull";

/** Interactive state for lesson 11.04, one slice per step (Reset restores the step's defaults). */
interface SkewFields {
  // the hot key of the modelled shuffle (steps 1, 2, 3, 5, 6)
  kind: HotKind;
  // 2 · Mechanism and 3 · Break it and 8 · Trade-off: index into SHARE_STOPS
  shareIdx: number;
  // 4 · Inspect: the Spark UI row picked in the drawer
  pick: SparkPick;
  // 5 · AQE: skew join on or off; the job (a join, or an aggregation)
  aqe: boolean;
  job: JobKind;
  // 6 · Salting: on or off, and N (index into SALT_STOPS)
  saltOn: boolean;
  saltIdx: number;
  // 7 · Broadcast or split: the fix, the join type, the small side's size
  fix7: Fix7;
  join: Join;
  small: SmallSide;
  // 9 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useSkew, reset: resetSkewStep } = createLessonStore<SkewFields>({
  1: { kind: "null" },
  2: { kind: "null", shareIdx: 3 },
  3: { kind: "null", shareIdx: 3 },
  4: { pick: null },
  5: { kind: "null", aqe: true, job: "join" },
  6: { kind: "null", saltOn: true, saltIdx: 2 },
  7: { kind: "null", fix7: "broadcast", join: "left", small: "small" },
  8: { kind: "null", saltIdx: 2, job: "join", shareIdx: 3 },
  9: { placed: [], placedAt: {}, picked: null, hint: null },
});
