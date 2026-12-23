import type { BiMode, BiSource, SizeId } from "../service-counter";
import { createLessonStore } from "../store";

/** Interactive state for lesson 12.04, one slice per step (Reset restores the step's defaults). */
interface Fields {
  // 1 · Setup: visuals on the page
  visuals1: number;
  // 2 · DirectQuery vs Import
  mode2: BiMode;
  // 3 · Break it: the warehouse size and the page views a minute
  size3: SizeId;
  views3: number;
  // 4 · Inspect: the selected row of the query history
  row4: number | null;
  // 5 · Gold materialized view
  src5: BiSource;
  // 6 · Cluster and cache
  cluster6: boolean;
  cache6: boolean;
  // 7 · Trade-off: storage mode, warehouse, refresh schedule (index into EVERY_MIN)
  mode7: BiMode;
  ded7: boolean;
  every7: number;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useBi, reset: resetBiStep } = createLessonStore<Fields>({
  1: { visuals1: 30 },
  2: { mode2: "directquery" },
  3: { size3: "Medium", views3: 4 },
  4: { row4: null },
  5: { src5: "raw-fact" },
  6: { cluster6: false, cache6: false },
  7: { mode7: "directquery", ded7: false, every7: 1 },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
