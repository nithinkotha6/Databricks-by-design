import { createLessonStore } from "../store";
import type { CopyRun } from "./model";

/** Interactive state for lesson 07.01, one slice per step (Reset restores the step's defaults). */
interface IngestFields {
  // 1 · Setup: how many files land today
  count: number;
  // 2 · Break it: the history stop
  hist: number;
  // 3 · COPY INTO: the run (files in the lane before it, files already loaded, rows already in bronze, force) and the files delivered in this run
  copy: CopyRun & { known: number };
  // 4 · Auto Loader: the trigger, and the files-per-day stop
  mode: "always" | "once";
  stop4: number;
  // 5 · Lakeflow Connect: first run or a later one
  run: "first" | "next";
  // 6 · Predict: the questions locked in, and the files-per-day stop of the what-if
  locked: string[];
  stop6: number;
  // 7 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useIngest, reset: resetIngestStep } = createLessonStore<IngestFields>({
  1: { count: 6 },
  2: { hist: 2 },
  3: { copy: { known: 0, delivered: 4, loaded: 0, rows: 0, force: false } },
  4: { mode: "always", stop4: 3 },
  5: { run: "first" },
  6: { locked: [], stop6: 0 },
  7: { placed: [], placedAt: {}, picked: null, hint: null },
});
