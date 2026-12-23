import { createLessonStore } from "../store";
import type { MvKind, Out } from "./data";

export type Show = "all" | "raw" | "daily" | "join";

/** Interactive state for lesson 09.02, one slice per step (Reset restores the step's defaults). */
interface Fields {
  // 2 · Streaming tables: how many updates have run
  runs: 1 | 2;
  // 3 · Break it: 0 loaded, 1 corrected, 2 new orders arrived, 3 view refreshed
  stage: number;
  // 4 · Materialized views: does the refresh run?
  refresh: "on" | "skip";
  // 5 · Incremental refresh: the query shape (index into SHAPES) and the compute
  shape: number;
  serverless: boolean;
  // 6 · Predict: which request tags walk
  show: Show;
  // 7 · Trade-off: the update interval (index into EVERY_MIN), the output kind and the view's refresh
  every: number;
  out: Out;
  mvKind: MvKind;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useSt, reset: resetStStep } = createLessonStore<Fields>({
  2: { runs: 1 },
  3: { stage: 0 },
  4: { refresh: "on" },
  5: { shape: 0, serverless: true },
  6: { show: "all" },
  7: { every: 3, out: "mv", mvKind: "incremental" },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
